// Server-side Bilingual Knowledge & Translation Service (/api/knowledge)
// Fetches concise Simplified Chinese + Vietnamese facts from Wikipedia and Google Translate
// with aggressive timeouts and in-memory LRU caching for snappy voice replies.

const REQUEST_TIMEOUT_MS = 2800;
const KNOWLEDGE_CACHE_MAX = 300;
const knowledgeCache = new Map();

const WIKI_HEADERS = {
  "User-Agent": "ChineseAITalk/2.0 (Educational Voice Tutor)",
  "Accept-Language": "zh-cn,zh;q=0.9,vi;q=0.8"
};

const TRANSLATE_HEADERS = {
  "User-Agent": "Mozilla/5.0",
  "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8"
};

function getCached(key) {
  if (!knowledgeCache.has(key)) return null;
  const value = knowledgeCache.get(key);
  knowledgeCache.delete(key);
  knowledgeCache.set(key, value);
  return value;
}

function setCached(key, value) {
  if (knowledgeCache.has(key)) {
    knowledgeCache.delete(key);
  } else if (knowledgeCache.size >= KNOWLEDGE_CACHE_MAX) {
    const oldestKey = knowledgeCache.keys().next().value;
    if (oldestKey !== undefined) knowledgeCache.delete(oldestKey);
  }
  knowledgeCache.set(key, value);
}

function hasHanzi(text) {
  return /[\u4e00-\u9fff]/.test(text || "");
}

function isCleanVietnamese(text) {
  const s = String(text || "").trim();
  return s.length >= 2 && !hasHanzi(s);
}

const VI_STOPWORDS = new Set([
  "la", "ai", "gi", "nao", "sao", "the", "vay", "nhi", "nhe", "nha", "a", "o", "dau", "tu",
  "cua", "va", "voi", "cho", "ve", "trong", "ngoai", "tren", "duoi", "co", "khong", "duoc",
  "lam", "bi", "di", "den", "ra", "vao", "may", "tôi", "toi", "minh", "ban", "may", "tao",
  "cau", "thay", "co", "em", "anh", "chi", "bao", "nhieu", "rong", "cao", "lon", "nho", "nhat",
  "hon", "nhu", "the", "noi", "ke", "nghe", "giai", "thich", "tim", "hieu", "biet", "dung",
  "trong", "tam", "ngu", "sai", "linh", "tinh", "hoi", "muon", "can", "phai", "bay", "gio",
  "hom", "nay", "mai", "qua", "lam", "het", "roi", "chua", "da", "se", "dang", "hay", "hoac",
  "giua", "cai", "nuoc", "thanh", "pho", "tieng", "trung"
]);

function normalizeLatinTokens(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !VI_STOPWORDS.has(t));
}

function isWikiTopicRelevant(rawTopic, candidateTitle, candidateExtract) {
  if (hasHanzi(rawTopic)) return true;
  const queryTokens = normalizeLatinTokens(rawTopic);
  if (queryTokens.length === 0) return false;

  const haystack = normalizeLatinTokens(`${candidateTitle} ${candidateExtract}`).join(" ");
  const rawHaystackNorm = `${candidateTitle} ${candidateExtract}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

  return queryTokens.some((tok) => rawHaystackNorm.includes(tok) || haystack.includes(tok));
}

function cleanSpokenExtract(text, isZh) {
  if (!text) return "";
  let cleaned = String(text)
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\s+/g, isZh ? "" : " ")
    .trim();

  if (isZh) {
    cleaned = cleaned.replace(/^[，。、；：]+/, "");
    const parts = cleaned.split(/(?<=[。！？])/).filter((s) => s.trim().length > 2);
    let out = "";
    for (const part of parts) {
      if ((out + part).length <= 62) {
        out += part;
      } else {
        break;
      }
      if (parts.indexOf(part) >= 1) break;
    }
    if (!out && parts[0]) {
      out = parts[0].slice(0, 58).replace(/[，、；：][^，、；：]*$/, "") + "。";
    }
    return out || cleaned.slice(0, 58) + (cleaned.length > 58 ? "。" : "");
  }

  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 4);
  let viOut = "";
  for (const s of sentences.slice(0, 2)) {
    if ((viOut + " " + s).trim().length <= 175) {
      viOut = (viOut + " " + s).trim();
    } else {
      break;
    }
  }
  return viOut || cleaned.slice(0, 170);
}

function stripQuestionWrappers(raw) {
  let q = String(raw || "").trim();
  const leadingPatterns = [
    /^(?:cho\s+(?:mình|tôi|em)\s+hỏi|xin\s+hỏi|bạn\s+(?:có\s+)?biết|hãy\s+(?:kể|nói|giải\s+thích)\s+về|kể\s+cho\s+mình\s+nghe\s+về|nói\s+về|tìm\s+hiểu\s+về|thông\s+tin\s+về|ai\s+là|cái\s+gì\s+là|thế\s+nào\s+là)\s+/i,
    /^(?:请问|你知道|你认识|告诉我|介绍一下|讲一讲|什么是|谁是)\s*/
  ];
  const trailingPatterns = [
    /\s+(?:là\s+ai|là\s+gì|là\s+nơi\s+nào|ở\s+đâu|nằm\s+ở\s+đâu|như\s+thế\s+nào|ra\s+sao|có\s+gì\s+nổi\s+tiếng|tiếng\s+trung\s+là\s+gì)\s*[?!.]*$/i,
    /\s*(?:是谁|是什么|怎么样|在哪里|在哪儿|有什么著名的)\s*[？?!。]*$/
  ];

  for (const re of leadingPatterns) q = q.replace(re, "");
  for (const re of trailingPatterns) q = q.replace(re, "");
  return q.replace(/[?!？！。.]+$/g, "").replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
}

async function fetchJson(url, customHeaders = WIKI_HEADERS, timeoutMs = REQUEST_TIMEOUT_MS) {
  const res = await fetch(url, {
    headers: customHeaders,
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function translateText(text, targetLang = "zh-CN") {
  const clean = String(text || "").trim();
  if (!clean) return "";
  const sourceLang = hasHanzi(clean) && targetLang === "vi" ? "zh-CN" : "auto";
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(clean)}`;
  const data = await fetchJson(url, TRANSLATE_HEADERS, 3200);
  if (!Array.isArray(data?.[0])) return "";
  return data[0].map((seg) => seg?.[0] || "").join("").trim();
}

async function fetchZhSummary(title) {
  const data = await fetchJson(
    `https://zh.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
  );
  if (!data?.extract || data.type === "disambiguation") return null;
  const zh = cleanSpokenExtract(data.extract, true);
  return zh.length >= 6 ? { title: data.title || title, zh } : null;
}

async function fetchWikiTopic(rawQuery) {
  const topic = stripQuestionWrappers(rawQuery);
  if (!topic || topic.length < 2) return null;

  if (hasHanzi(topic)) {
    let zhTitle = topic;
    let summary = await fetchZhSummary(zhTitle).catch(() => null);
    if (!summary) {
      const search = await fetchJson(
        `https://zh.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          topic
        )}&format=json&srlimit=1&origin=*`
      ).catch(() => null);
      zhTitle = search?.query?.search?.[0]?.title;
      if (zhTitle) summary = await fetchZhSummary(zhTitle).catch(() => null);
    }
    if (!summary) return null;

    const viBundle = await translateText(`${summary.title}\n${summary.zh}`, "vi").catch(() => "");
    const [rawViTitle = "", ...restLines] = viBundle.split(/\r?\n/);
    const viBody = cleanSpokenExtract(restLines.join(" ").trim() || viBundle, false);
    if (!isCleanVietnamese(viBody)) return null;

    const cleanViTitle = isCleanVietnamese(rawViTitle) ? rawViTitle.trim() : "";
    return {
      status: "ok",
      source: "wiki",
      title: cleanViTitle || viBody.split(/[,.]/)[0].trim(),
      zh: summary.zh,
      vi: viBody
    };
  }

  // Non-Hanzi query: resolve Vietnamese Wikipedia entry + langlink to zh + brief extract
  const search = await fetchJson(
    `https://vi.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      topic
    )}&format=json&srlimit=2&origin=*`
  ).catch(() => null);
  const topTitle = search?.query?.search?.[0]?.title;
  if (!topTitle) return null;

  const pageInfo = await fetchJson(
    `https://vi.wikipedia.org/w/api.php?action=query&prop=langlinks|extracts&exintro=1&explaintext=1&exsentences=2&lllang=zh&titles=${encodeURIComponent(
      topTitle
    )}&format=json&origin=*`
  ).catch(() => null);

  const pages = pageInfo?.query?.pages || {};
  const page = Object.values(pages)[0];
  if (!page || page.missing !== undefined) return null;

  const viExtract = cleanSpokenExtract(page.extract || "", false);
  const zhLinkTitle = page.langlinks?.[0]?.["*"];
  const viTitle = isCleanVietnamese(page.title) ? page.title : topTitle;

  // Reject random irrelevant Wikipedia search matches (e.g. conversational noise -> "Xổ số" / "Lâm Xung")
  if (!isWikiTopicRelevant(topic, viTitle, viExtract)) {
    return null;
  }

  let zhText = "";
  if (zhLinkTitle) {
    const zhSummary = await fetchZhSummary(zhLinkTitle).catch(() => null);
    if (zhSummary) {
      zhText = zhSummary.zh;
    }
  }

  if (!zhText && viExtract) {
    zhText = cleanSpokenExtract(await translateText(viExtract, "zh-CN").catch(() => ""), true);
  }
  if (!zhText || !hasHanzi(zhText)) return null;

  let viFinal = viExtract;
  if (!isCleanVietnamese(viFinal)) {
    viFinal = cleanSpokenExtract(await translateText(zhText, "vi").catch(() => ""), false);
  }
  if (!isCleanVietnamese(viFinal)) return null;

  return {
    status: "ok",
    source: "wiki",
    title: isCleanVietnamese(viTitle) ? viTitle : viFinal.split(/[,.]/)[0].trim(),
    zh: zhText,
    vi: viFinal
  };
}

function sendJson(res, statusCode, payload) {
  if (res.destroyed || res.headersSent) return;
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=300"
  });
  res.end(JSON.stringify(payload));
}

export async function serveKnowledge(url, res) {
  const type = url.searchParams.get("type") || "wiki";
  const rawQuery = (url.searchParams.get("q") || "").trim();
  const targetLang = url.searchParams.get("tl") || "";

  if (!rawQuery || rawQuery.length > 260) {
    sendJson(res, 400, { status: "error", error: "Invalid query" });
    return;
  }

  const cacheKey = `${type}:${targetLang}:${rawQuery.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) {
    sendJson(res, 200, cached);
    return;
  }

  try {
    if (type === "translate") {
      const cleanPhrase = rawQuery.replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
      const inputIsZh = hasHanzi(cleanPhrase);
      const tl = targetLang || (inputIsZh ? "vi" : "zh-CN");
      const translated = await translateText(cleanPhrase, tl);
      if (!translated) {
        sendJson(res, 200, { status: "empty" });
        return;
      }
      const result = {
        status: "ok",
        source: "translate",
        zh: inputIsZh && tl === "vi" ? cleanPhrase : translated,
        vi: inputIsZh && tl === "vi" ? translated : cleanPhrase
      };
      setCached(cacheKey, result);
      sendJson(res, 200, result);
      return;
    }

    const wikiResult = await fetchWikiTopic(rawQuery);
    if (!wikiResult) {
      sendJson(res, 200, { status: "empty" });
      return;
    }
    setCached(cacheKey, wikiResult);
    sendJson(res, 200, wikiResult);
  } catch (err) {
    sendJson(res, 200, { status: "empty", reason: err.message });
  }
}
