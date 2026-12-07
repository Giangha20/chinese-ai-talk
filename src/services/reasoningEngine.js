// Deep Multi-Turn Memory, Chinese Grammar Coach & Intelligent Reasoning Engine
// Powers contextual continuity, practical life/study advice, social Chinese coaching & smart open reflection.

import { hasTermSafe } from "./emotionEngine.js";

function hasCustomLearnerName(cleanLearner) {
  return Boolean(cleanLearner && cleanLearner.toLowerCase() !== "học viên");
}

/**
 * Scan the entire conversation history to build structured semantic memory of the user.
 */
export function extractDeepUserMemory(history = [], currentRaw = "", userName = "Học Viên") {
  const memory = {
    name: hasCustomLearnerName((userName || "").trim()) ? userName.trim() : "",
    age: "",
    city: "",
    job: "",
    relationship: "",
    likes: [],
    dislikes: [],
    goals: [],
    latestEvent: "",
    recentTopics: [],
    askedQuestions: []
  };

  const userTexts = [
    ...(history || []).filter((m) => m && m.role === "user" && (m.zh || m.text)).map((m) => String(m.zh || m.text)),
    currentRaw
  ].filter(Boolean);

  for (const txt of userTexts) {
    const low = txt.toLowerCase();

    const nameMatch =
      txt.match(/(?:mình|tôi|em)\s+tên\s+(?:là\s+)?([A-ZÀ-Ỹa-zà-ỹ][\wÀ-ỹ]{1,18})/i) ||
      txt.match(/(?:我叫|我的名字是)([\u4e00-\u9fffA-Za-z]{1,12})/);
    if (nameMatch?.[1] && !/^(gì|ai|什么|谁|gì\s*thế)$/i.test(nameMatch[1])) {
      memory.name = nameMatch[1].trim();
    }

    const ageMatch = txt.match(/(?:năm nay\s+)?(\d{1,2})\s*(?:tuổi|t\b|岁)/i);
    if (ageMatch?.[1]) {
      const n = Number(ageMatch[1]);
      if (n >= 5 && n <= 100) memory.age = String(n);
    }

    const cityMatch = txt.match(
      /(?:sống ở|đang ở|ở tại|tại thành phố|tại|quê ở|住在|在)\s*(Hà Nội|Hồ Chí Minh|TP\.?\s*HCM|Sài Gòn|Đà Nẵng|Hải Phòng|Cần Thơ|Huế|Nha Trang|Đà Lạt|Bắc Ninh|Vũng Tàu|Quảng Ninh|Nghệ An|Thanh Hóa|Việt Nam|Trung Quốc|Đài Loan|Nhật Bản|Hàn Quốc|北京|上海|广州|深圳|成都|河内|胡志明市|越南)/i
    );
    if (cityMatch?.[1]) {
      memory.city = cityMatch[1].trim();
    }

    const jobMatch =
      txt.match(
        /(?:làm\s+(?:nghề\s+)?|là\s+|đang\s+làm\s+)(kỹ sư[^,.?!]*?|lập trình viên[^,.?!]*?|dev\b[^,.?!]*?|sinh viên[^,.?!]*?|học sinh[^,.?!]*?|giáo viên[^,.?!]*?|bác sĩ[^,.?!]*?|y tá|nhân viên[^,.?!]*?|thiết kế[^,.?!]*?|kinh doanh[^,.?!]*?|bán hàng[^,.?!]*?|kế toán|chủ quán|công nhân|bộ đội|freelancer|tự do)(?=\s+(?:ở|tại|từ)|[,.?!]|$)/i
      ) || txt.match(/(?:我是|我做|我在做)(老师|医生|学生|工程师|程序员|设计师|职员|老板|护士)/);
    if (jobMatch?.[1]) {
      memory.job = jobMatch[1].trim();
    }

    const likeMatch = txt.match(/(?:mình|tôi|em)\s+(?:rất\s+)?(?:thích|mê|nghiền)\s+([^,.?!;]{2,28})/i) ||
      txt.match(/(?:我很喜欢|我喜欢)([\u4e00-\u9fffA-Za-z0-9]{1,12})/);
    if (likeMatch?.[1] && !/^(bạn|cậu|nói chuyện|hỏi)/i.test(likeMatch[1])) {
      const val = likeMatch[1].trim();
      if (!memory.likes.includes(val)) memory.likes.push(val);
    }

    const dislikeMatch = txt.match(/(?:mình|tôi|em)\s+(?:rất\s+)?(?:ghét|sợ|ngán|dị ứng)\s+([^,.?!;]{2,28})/i);
    if (dislikeMatch?.[1]) {
      const val = dislikeMatch[1].trim();
      if (!memory.dislikes.includes(val)) memory.dislikes.push(val);
    }

    const goalMatch = txt.match(/(?:mình|tôi|em)\s+(?:đang\s+tính|muốn|sắp|định)\s+([^,.?!;]{4,40})/i);
    if (goalMatch?.[1]) {
      const val = goalMatch[1].trim();
      if (!memory.goals.includes(val)) memory.goals.push(val);
    }

    if (/(chia tay|thất tình|cãi nhau với người yêu|ly hôn)/i.test(low)) memory.relationship = "conflict";
    else if (/(có người yêu|đang yêu|vợ|chồng)/i.test(low)) memory.relationship = "taken";
    else if (/(độc thân|chưa có người yêu|ế)/i.test(low)) memory.relationship = "single";

    if (/(kẹt xe|tắc đường|mua xe|phỏng vấn|thi cử|cãi nhau|sếp mắng|rớt môn|thăng chức|tăng lương|đậu rồi|vào viện|tăng ca)/i.test(low)) {
      memory.latestEvent = txt.trim();
    }
  }

  // Remember recent AI questions so we never ask the exact same follow-up twice
  const lastAiMsgs = (history || []).filter((m) => m && m.role === "assistant").slice(-4);
  for (const m of lastAiMsgs) {
    const vi = String(m.vi || "");
    const qMatch = vi.match(/[^.!?]*\?/g);
    if (qMatch) memory.askedQuestions.push(...qMatch.map((s) => s.trim().toLowerCase()));
  }

  return memory;
}

/**
 * Summarize extracted memory concisely for Gemini 3.8 Flash / OpenAI system context.
 */
export function buildMemorySystemContext(memory) {
  if (!memory) return "";
  const lines = [];
  if (memory.name) lines.push(`- Tên: ${memory.name}`);
  if (memory.age) lines.push(`- Tuổi: ${memory.age}`);
  if (memory.job) lines.push(`- Nghề nghiệp / việc hiện tại: ${memory.job}`);
  if (memory.city) lines.push(`- Nơi ở: ${memory.city}`);
  if (memory.likes?.length) lines.push(`- Sở thích đã kể: ${memory.likes.slice(-3).join(", ")}`);
  if (memory.dislikes?.length) lines.push(`- Điều không thích / sợ: ${memory.dislikes.slice(-2).join(", ")}`);
  if (memory.goals?.length) lines.push(`- Dự định / mục tiêu: ${memory.goals.slice(-2).join(", ")}`);
  if (memory.latestEvent) lines.push(`- Sự kiện gần nhất: ${memory.latestEvent}`);
  if (lines.length === 0) return "";
  return `[KÝ ỨC NGƯỜI HỌC TRONG PHIÊN]\n${lines.join("\n")}\nHãy tận dụng tự nhiên thông tin trên nếu phù hợp ngữ cảnh để tạo cảm giác AI thực sự nhớ và quan tâm người nói.`;
}

/**
 * Expanded 14-pattern Chinese grammar & Vietnamese-interference coach (cumulative multi-error pass).
 */
export function analyzeChineseGrammar(userInput) {
  const text = String(userInput || "").trim();
  if (!text || !/[\u4e00-\u9fff]/.test(text)) {
    return { hasError: false };
  }

  let fixed = text;
  const explanations = [];
  let pronunciationTip = "";

  if (fixed.includes("也我") || fixed.includes("也你") || fixed.includes("也他")) {
    fixed = fixed.replace(/也我/g, "我也").replace(/也你/g, "你也").replace(/也他/g, "他也");
    explanations.push("Phó từ '也' (cũng) phải đứng sau chủ ngữ ('我也', không nói '也我').");
    pronunciationTip ||= "Chữ '也' (yě) thanh 3; trước thanh 3 khác biến điệu thành thanh 2.";
  }

  const mwFixes = [
    { wrong: "一个书", right: "一本书", word: "书 (sách)", mw: "本 (běn)", tip: "'一' trước thanh 3 đọc thành thanh 4: yì běn shū." },
    { wrong: "一个狗", right: "一只狗", word: "狗 (chó)", mw: "只 (zhī)", tip: "一只 yì zhī gǒu." },
    { wrong: "一个猫", right: "一只猫", word: "猫 (mèo)", mw: "只 (zhī)", tip: "一只 yì zhī māo." },
    { wrong: "一个车", right: "一辆车", word: "车 (xe)", mw: "辆 (liàng)", tip: "一辆 yí liàng chē." },
    { wrong: "一个衣服", right: "一件衣服", word: "衣服 (áo quần)", mw: "件 (jiàn)", tip: "一件 yí jiàn yīfu." }
  ];
  for (const m of mwFixes) {
    if (fixed.includes(m.wrong)) {
      fixed = fixed.replaceAll(m.wrong, m.right);
      explanations.push(`Lượng từ chuẩn của ${m.word} là '${m.mw}' ('${m.right}').`);
      pronunciationTip ||= m.tip;
    }
  }

  const redundantMaRe = /(什么|谁|哪|哪儿|哪里|几岁|多少|几点|怎么|为什么)([^。？！?!]{0,12})吗([？?]*)(?=[。？！?!]|$)/g;
  if (redundantMaRe.test(fixed)) {
    fixed = fixed.replace(redundantMaRe, "$1$2$3");
    explanations.push("Câu đã có từ để hỏi (什么/谁/哪儿/几/多少/为什么) thì KHÔNG thêm '吗' ở cuối.");
    pronunciationTip ||= "Lên nhẹ ngữ điệu ở từ để hỏi chính và hạ nhẹ cuối câu.";
  }

  const erRe = /二(个|个人|本|本书|只|辆|件|杯|瓶|点|岁)/g;
  const erMatch = fixed.match(erRe);
  if (erMatch) {
    fixed = fixed.replace(erRe, "两$1");
    explanations.push("Trước lượng từ hoặc giờ giấc tiếng Trung dùng '两' (liǎng) thay vì '二' (èr).");
    pronunciationTip ||= "两 (liǎng) đọc đầy đặn thanh 3 uốn lưỡi nhẹ.";
  }

  const placeRe = /(学中文|学习中文|工作|上班|吃饭|看书)(在(?:学校|家|公司|餐厅|图书馆|医院|北京|上海|越南|河内))/g;
  if (placeRe.test(fixed)) {
    fixed = fixed.replace(placeRe, "$2$1");
    explanations.push("Trạng ngữ nơi chốn ('在 + địa điểm') phải đặt TRƯỚC động từ.");
    pronunciationTip ||= "Nhấn nhẹ chữ '在' (zài - thanh 4) rồi nối vào động từ.";
  }

  const shiHenRe = /^(我|你|他|她)是很(开心|忙|高兴|好|累)/;
  if (shiHenRe.test(fixed)) {
    fixed = fixed.replace(shiHenRe, "$1很$2");
    explanations.push("Câu tính từ dùng 'chủ ngữ + 很 + tính từ' (không thêm '是').");
    pronunciationTip ||= "Đọc nhẹ 很 (hěn) như từ nối.";
  }

  if (/昨天.{0,3}不(去|来|看|吃|买|做|学|说)/.test(fixed)) {
    fixed = fixed.replace(/不(去|来|看|吃|买|做|学|说)/, "没$1");
    explanations.push("Phủ định việc đã qua (昨天) dùng '没 / 没有' thay vì '不'.");
    pronunciationTip ||= "没 (méi) đọc thanh 2 dứt khoát.";
  }

  const yidianRe = /一点儿(累|冷|热|忙|贵|饿|难|紧张)/g;
  if (yidianRe.test(fixed)) {
    fixed = fixed.replace(yidianRe, "有点儿$1");
    explanations.push("Trước tính từ bất tiện/không mong muốn dùng '有点儿 + tính từ', không dùng '一点儿'.");
    pronunciationTip ||= "有点儿 (yǒudiǎnr) uốn nhẹ âm 'r' ở cuối.";
  }

  if (fixed.includes("虽然") && fixed.includes("所以")) {
    fixed = fixed.replace("所以", "但是");
    explanations.push("Cặp liên từ chuẩn là '虽然……但是/可是……', không ghép '虽然' với '所以'.");
    pronunciationTip ||= "Ngắt nhịp nhẹ trước 但是 (dànshì).";
  }

  const gxqMatch = fixed.match(/(?:我|你)?(?:很)?感兴趣([^，。！？?!]{1,10})/);
  if (gxqMatch && !fixed.includes("对")) {
    const obj = gxqMatch[1].trim();
    fixed = `我对${obj}很感兴趣`;
    explanations.push("Cấu trúc chuẩn là '对 + [đối tượng] + 感兴趣'.");
    pronunciationTip ||= "对 (duì) thanh 4 rõ.";
  }

  if (fixed === text || explanations.length === 0) {
    return { hasError: false };
  }

  return {
    hasError: true,
    corrected: fixed,
    explanation: explanations.join(" "),
    pronunciationTip
  };
}

/**
 * Handle conversational continuation cues ("kể tiếp đi", "tại sao vậy", "ví dụ đi", "thật không") using last AI message.
 */
export function tryConversationDepthExtension({ lower, history = [], nameSuffixZh, nameSuffixVi }) {
  const lastAi = [...(history || [])].reverse().find((m) => m && m.role === "assistant" && (m.zh || m.vi));
  if (!lastAi) return null;

  const isAskExample = /^(cho ví dụ|ví dụ đi|nói ví dụ|lấy ví dụ|比如|举个例子)/i.test(lower);
  if (isAskExample) {
    return {
      zh: `好呀${nameSuffixZh}！就拿你现在想练的表达来造句：你可以直接说“我觉得今天过得挺充实的，不过还是有点小期待”。这样一说既地道又有画面感！你试试照着这个句型改一个属于你自己的句子？`,
      vi: `Được ngay nè${nameSuffixVi}! Ví dụ thực tế dễ dùng nhất cho mạch vừa rồi bạn có thể nói: "Wǒ juéde jīntiān guò de tǐng chōngshí de, búguò háishì yǒudiǎn xiǎo qīdài" (Hôm nay mình thấy khá trọn vẹn, nhưng vẫn hơi mong chờ một chút). Bạn thử đổi 1-2 chữ thành câu của riêng bạn xem?`
    };
  }

  const isContinueCue =
    /^(?:rồi sao nữa|kể tiếp đi|thật không|thật vậy à|sao lại thế|giải thích thêm|nói rõ hơn|chi tiết hơn|还有吗|真的吗|后来呢|展开说说)[?？!！]*$/i.test(
      lower
    );
  if (isContinueCue) {
    const snippetVi = String(lastAi.vi || "").split(/[.!?]/)[0]?.slice(0, 70) || "chuyện vừa rồi";
    return {
      zh: `哈哈，说到刚才那个点${nameSuffixZh}，其实还有个很实用的小细节：很多中国人聊天时都会先用“其实吧……”或者“说白了……”来引出真心话，听着就像老朋友一样亲切！你平时跟熟人聊天会喜欢用哪种开场白？`,
      vi: `Nói tiếp về "${snippetVi}" lúc nãy nha${nameSuffixVi}: thực ra khi người bản xứ trò chuyện sâu, họ hay mở đầu bằng cụm "其实吧…" (thật ra thì...) hoặc "说实话…" (nói thật lòng...) để câu chuyện tự nhiên và chân thành hơn hẳn luôn. Bình thường khi tâm sự bạn hay mở lời kiểu gì?`
    };
  }

  return null;
}

/**
 * Teach social, emotional, and high-IQ Chinese phrases that users ask in real life.
 */
export function trySocialChineseCoaching({ lower, nameSuffixZh, nameSuffixVi }) {
  const asksHow = /(tiếng trung|tiếng hoa|trung quốc).*(nói sao|nói thế nào|là gì|gọi là|viết sao)|cách\s+(thả thính|tỏ tình|dỗ|từ chối|xin lỗi|khen|mặc cả|chúc|an ủi).*(tiếng trung)/i.test(
    lower
  );
  if (!asksHow) return null;

  const socialCards = [
    {
      keys: ["dỗ", "dỗ người yêu", "dỗ dành", "làm hòa"],
      zhPhrase: "别生气啦，都是我的错，今晚请你吃好吃的好不好？",
      pinyin: "Bié shēngqì la, dōu shì wǒ de cuò, jīnwǎn qǐng nǐ chī hǎochī de hǎo bu hǎo?",
      viMeaning: "Đừng giận nữa mà, lỗi tại anh/em hết, tối nay khao bạn đi ăn món ngon chịu không?",
      tip: "Nhớ đọc giọng nhẹ nhàng kéo dài âm 'la' ở đầu câu, hiệu quả làm dịu không khí cực cao!"
    },
    {
      keys: ["thả thính", "tỏ tình", "cưa cẩm", "thích người ta"],
      zhPhrase: "认识你以后，我每天最期待的事就是和你聊天。",
      pinyin: "Rènshi nǐ yǐhòu, wǒ měitiān zuì qīdài de shì jiùshì hé nǐ liáotiān.",
      viMeaning: "Từ lúc quen cậu, điều mỗi ngày tớ mong chờ nhất chính là được nhắn tin với cậu.",
      tip: "Ngọt ngào tinh tế không bị sến; còn muốn nói trực tiếp hơn thì dùng cụm 'wǒ hǎoxiàng yǒudiǎn xǐhuan nǐ le' (Hình như mình thích bạn mất rồi)."
    },
    {
      keys: ["từ chối", "từ chối khéo"],
      zhPhrase: "真不好意思，这几天我这边实在抽不开身，下次我请你！",
      pinyin: "Zhēn bù hǎoyìsi, zhè jǐ tiān wǒ zhèbiān shízài chōubukāishēn, xià cì wǒ qǐng nǐ!",
      viMeaning: "Ngại quá đi mất, mấy hôm nay mình kẹt lịch thật sự không xoay kịp, hẹn lần sau mình mời lại nhé!",
      tip: "Giữ thể diện (miànzi) cho cả hai bên: xin lỗi nhẹ + lý do 'chōubukāishēn' + hẹn bù 'xià cì'."
    },
    {
      keys: ["an ủi", "động viên"],
      zhPhrase: "没关系，慢慢来，不管怎么样我都在这儿支持你。",
      pinyin: "Méi guānxi, mànmàn lái, bùguǎn zěnmeyàng wǒ dōu zài zhèr zhīchí nǐ.",
      viMeaning: "Không sao đâu, cứ từ từ thôi, dù thế nào mình vẫn luôn ở đây ủng hộ bạn.",
      tip: "Cụm 'mànmàn lái' (từ từ thôi) tạo cảm giác rất ấm áp và an tâm."
    },
    {
      keys: ["khen", "nịnh", "khen đẹp", "khen giỏi"],
      zhPhrase: "你今天很有气质 / 你这眼光绝了！",
      pinyin: "Nǐ jīntiān hěn yǒu qìzhì / Nǐ zhè yǎnguāng jué le!",
      viMeaning: "Hôm nay bạn có khí chất quá / Gu của bạn đỉnh thật sự!",
      tip: "Khen 'hěn yǒu qìzhì' (có khí chất) hay 'hěn yǒu pǐnwèi' (có gu) sang trọng và tinh tế hơn hẳn 'hǎokàn' thông thường."
    },
    {
      keys: ["mặc cả", "trả giá", "bớt đi"],
      zhPhrase: "老板，我是常客啦，便宜一点儿呗，算个整数行不行？",
      pinyin: "Lǎobǎn, wǒ shì chángkè la, piányi yìdiǎnr bei, suàn gè zhěngshù xíng bu xíng?",
      viMeaning: "Ông/bà chủ ơi, khách quen mà, bớt chút đi nha, làm tròn giá luôn được không ạ?",
      tip: "Trợ từ 'bei' ở cuối nghe cực kỳ bản xứ và thân thiện khi trả giá!"
    },
    {
      keys: ["xin nghỉ", "xin nghỉ phép"],
      zhPhrase: "不好意思经理，我今天家里有点急事，想跟您请一天假。",
      pinyin: "Bù hǎoyìsi jīnglǐ, wǒ jīntiān jiālǐ yǒudiǎn jíshì, xiǎng gēn nín qǐng yì tiān jià.",
      viMeaning: "Xin lỗi sếp, hôm nay nhà em có chút việc gấp, em xin phép nghỉ một ngày ạ.",
      tip: "Cụm lịch sự chuẩn công sở Trung Quốc là 'gēn nín qǐng yì tiān jià'."
    }
  ];

  for (const card of socialCards) {
    if (card.keys.some((k) => lower.includes(k))) {
      return {
        zh: `这句在生活里超常用${nameSuffixZh}！地道说法是：“${card.zhPhrase}”。你试着带入语气跟我念一遍？`,
        vi: `Câu này dùng ngoài đời cực chuẩn bản xứ luôn${nameSuffixVi}: "${card.pinyin}" — nghĩa là "${card.viMeaning}". Mẹo tinh tế: ${card.tip}`
      };
    }
  }
  return null;
}

/**
 * Practical Decision Advisor & Everyday Reasoning ("có nên...", "nên ... hay ...", "làm sao để ...").
 */
export function tryIntelligentDecisionAdvisor({ raw, lower, emotionState, nameSuffixZh, nameSuffixVi }) {
  const isAdviceAsk =
    /(có nên|nên .* hay|nên làm gì|làm sao để|làm thế nào để|cách để|giúp mình chọn|theo bạn thì|cho mình lời khuyên|怎么办|应该.*还是)/i.test(
      lower
    );
  if (!isAdviceAsk) return null;

  // Sleep vs stay up / work late
  if (hasTermSafe(lower, ["ngủ", "thức khuya", "thức đêm", "làm nốt", "đêm rồi", "熬夜", "睡觉"])) {
    return {
      zh: `说实话${nameSuffixZh}，熬夜硬撑往往效率会打对折，不如现在直接去睡个好觉，明天早上头脑清醒30分钟就能搞定现在拖两小时的活！如果实在今晚非交不可，就先定个25分钟倒计时只做最核心部分，好吗？`,
      vi: `Nói thật nhé${nameSuffixVi}, càng thức khuya cố làm thì đầu càng đơ và hiệu suất tụt một nửa luôn. Trừ khi deadline sáng sớm mai không dời nổi (thì khoanh đúng phần cốt lõi nhất làm gọn 25 phút rồi ngủ), còn không thì đi ngủ ngay hôm nay để sáng mai đầu óc tỉnh táo giải quyết trong 30 phút ngon ơ hơn nhiều!`
    };
  }

  // Should text back / contact ex or crush
  if (hasTermSafe(lower, ["nhắn tin trước", "nhắn cho người ta", "nhắn lại", "người yêu cũ", "crush", "làm hòa", "发消息"])) {
    const isEx = lower.includes("người yêu cũ");
    return isEx
      ? {
          zh: `先等等再按发送好吗${nameSuffixZh}？发消息给前任之前问自己两个问题：你是真的觉得彼此的问题解决了，还是只是今晚太孤单？如果只是情绪上头，先写进备忘录留到明天早上再看一遍，往往能救回好多后悔！`,
          vi: `Từ từ đã bấm gửi nhé${nameSuffixVi}! Trước khi nhắn cho người yêu cũ, thử hỏi mình 1 câu thật lòng: là vấn đề giữa hai người thực sự giải quyết được, hay chỉ vì tối nay đang cô đơn/nhớ thói quen? Nếu đang dao động cảm xúc, cứ gõ hết vào Ghi chú để sáng mai đọc lại rồi hãy quyết định — 80% sáng hôm sau bạn sẽ thấy mình sáng suốt hơn hẳn!`
        }
      : {
          zh: `我觉得与其在脑海里反复猜，不如大方发一条轻松自然的小消息试探一下态度${nameSuffixZh}！比如分享一个有趣的小见闻或者顺口问句日常。真正合适的人不会被一句真诚问候吓跑的。你打算怎么开场呀？`,
          vi: `Thay vì ngồi đoán già đoán non tốn năng lượng, mình nghĩ bạn hoàn toàn có thể chủ động mở lời nhẹ nhàng tự nhiên một lần${nameSuffixVi}! Gửi một câu ngắn gọn, không nặng nề áp lực — nếu họ có thiện chí họ sẽ bắt nhịp ngay, còn nếu lạnh nhạt bạn cũng có câu trả lời rõ ràng khỏi lấn cấn. Bạn định nhắn gì chưa?`
        };
  }

  // Quit job / switch career
  if (hasTermSafe(lower, ["nghỉ việc", "chuyển việc", "nhảy việc", "bỏ việc", "đổi ngành", "换工作", "辞职"])) {
    return {
      zh: `换工作大事别在情绪最上头那天直接裸辞哦${nameSuffixZh}！聪明的做法是先评估三点：钱包储备够不够撑3到6个月、新赛道机会明不明朗、现在消耗你的是岗位本身还是暂时的某个项目。一边悄悄更新简历骑驴找马，心里最有底气！现在工作主要卡在哪一关？`,
      vi: `Chuyện đổi việc đừng bao giờ quyết lúc đang nóng máu mệt nhất nhé${nameSuffixVi}! Cách khôn ngoan nhất là soi 3 điểm: tài chính dự phòng có đủ 3–6 tháng không, thị trường bên ngoài đang có cơ hội tốt chưa, và cái làm bạn ngộp là bản chất công việc hay chỉ do đợt sếp/dự án hiện tại. Vừa rải CV âm thầm thăm dò vừa giữ thế chủ động sẽ an toàn hơn hẳn. Hiện tại chỗ làm đang làm bạn nản nhất ở điểm nào?`
    };
  }

  // Overcoming procrastination / focus / study habit
  if (hasTermSafe(lower, ["hết lười", "tập trung", "trì hoãn", "không có động lực", "học vào", "học nhanh", "拖延", "专注"])) {
    return {
      zh: `对付拖延最好的心理战术叫“5分钟欺骗法”${nameSuffixZh}！别想着“我要学两小时”，只告诉自己“我就看5分钟，不行就关掉”。一旦开始动起来，大脑的阻力瞬间少80%！你今天最想攻克却一直拖着没开始的是哪件事？`,
      vi: `Chiêu trị trì hoãn cực nhạy về mặt tâm lý là "quy tắc 5 phút"${nameSuffixVi}: đừng nghĩ "phải học/làm 2 tiếng", chỉ tự hẹn với mình "làm đúng 5 phút rồi nghỉ cũng được". Khó nhất là giây phút bắt đầu; qua 5 phút đầu là não tự vào guồng! Việc nào hôm nay bạn cứ lần lữa mãi chưa đụng vào thế?`
    };
  }

  // Generic A vs B "nên A hay B" decision helper
  const shouldChoice = raw.match(/(?:có\s+)?nên\s+(.{2,30}?)\s+hay(?:\s+là)?\s+(.{2,30}?)(?:\s+(?:hơn|không|nhỉ|ta|ạ))?[?？]*$/i);
  if (shouldChoice?.[1] && shouldChoice?.[2]) {
    const optA = shouldChoice[1].trim();
    const optB = shouldChoice[2].trim();
    return {
      zh: `面对“${optA}”还是“${optB}”这种二选一${nameSuffixZh}，教你好用的判断法：问自己哪一个选项能让你一个月后的自己更少后悔、而且退路更好控制？${
        emotionState?.isNegative ? "心情累的时候优先选让自己压力小一点的那个。" : "如果想成长快一点，往往稍有挑战的那个收获更大。"
      }你直觉上现在其实已经更偏向哪边了？`,
      vi: `Đứng giữa "${optA}" và "${optB}"${nameSuffixVi}, mẹo ra quyết định cực chuẩn là đặt câu hỏi ngược: "Sau 1 tháng nhìn lại, chọn bên nào khiến mình ít hối tiếc hơn và nếu sai thì sửa dễ hơn?" ${
        emotionState?.isNegative
          ? "Lúc tâm trạng đang mệt, cứ ưu tiên phương án giữ sức cho mình trước."
          : "Thường trực giác ban đầu của bạn đã có câu trả lời nghiêng về một phía rồi — hiện tại tim bạn đang nghiêng bên nào hơn?"
      }`
    };
  }

  return null;
}

/**
 * Extract clean core topic phrase from user message to ground offline open-domain reflection
 * (eliminates blind canned replies when no domain or online lookup applies).
 */
function extractCoreTopicClause(raw) {
  let clean = String(raw || "")
    .replace(
      /^(?:hôm nay tự nhiên|tự nhiên hôm nay|nói thật là|thật ra thì|thực ra|bạn ơi|này bạn|nghe bảo|cảm giác|hiện tại|mình thấy|tôi thấy|em thấy)\s+/i,
      ""
    )
    .replace(/[?!？！.]+$/g, "")
    .trim();
  if (clean.length > 52) {
    clean = `${clean.slice(0, 50).replace(/\s+\S*$/, "")}…`;
  }
  return clean;
}

/**
 * Pick an open follow-up question that doesn't clash with recently asked questions.
 */
function pickFreshFollowUp(memory, candidates = []) {
  const asked = (memory?.askedQuestions || []).join(" ");
  for (const item of candidates) {
    const keyWord = item.vi.split(" ").slice(-4, -1).join(" ").toLowerCase();
    if (!asked.includes(keyWord)) return item;
  }
  return candidates[0];
}

/**
 * Intelligent Context-Anchored Reflection when no narrow template matches (both offline & fallback).
 * Mirrors user's exact topic, emotion, memory & history continuity.
 */
export function buildSmartOpenReflection({
  raw,
  lower,
  emotionState,
  memory,
  history = [],
  nameSuffixZh,
  nameSuffixVi
}) {
  const cleanClause = extractCoreTopicClause(raw);
  const isHanziMsg = /[\u4e00-\u9fff]/.test(raw);
  const viTopicLabel = /[\u4e00-\u9fff]/.test(cleanClause)
    ? "điều bạn vừa nói bằng tiếng Trung"
    : `"${cleanClause}"`;
  const hasPrevContext = Boolean(memory?.latestEvent) && (history || []).length >= 2;
  const hour = new Date().getHours();

  // If user is continuing after a negative previous turn cleanly
  if (emotionState?.trajectory === "improving" && emotionState.prevUserCount > 0) {
    return {
      zh: `听你这么一说，感觉你整个人松快了好多呀${nameSuffixZh}！心态能慢慢稳住真的很棒。关于你刚刚提到的点，咱们接下来往哪方面顺着聊比较好？`,
      vi: `Nghe giọng điệu này thấy tinh thần bạn ổn hơn hẳn lúc nãy rồi đó${nameSuffixVi}! Tự cân bằng lại được như vậy quá bản lĩnh luôn. Quay lại điều bạn vừa nhắc (${viTopicLabel}), bạn tính sắp xếp bước tiếp theo thế nào?`
    };
  }

  // Mild negative undertones (intensity 1)
  if (emotionState?.isNegative) {
    return {
      zh: `虽然你只说了短短几句，但我能感觉到这件事让你心里挺在意的${nameSuffixZh}。不用急着下结论，你最希望这件事最后怎么发展或怎么解决呢？`,
      vi: `Nghe bạn nhắc tới ${viTopicLabel} là biết chuyện này làm bạn để tâm không ít rồi${nameSuffixVi}. Không cần vội gượng ép đâu — điều bạn mong muốn nhất ở chuyện này lúc này là gì?`
    };
  }

  // Questions ("tại sao", "làm sao", philosophical/opinion questions)
  const isQuestion = raw.includes("?") || raw.includes("？") || /(tại sao|vì sao|làm sao|thế nào|nghĩ sao|quan điểm|什么|怎么|为什么)/i.test(lower);
  if (isQuestion) {
    if (lower.includes("tại sao") || lower.includes("vì sao") || lower.includes("为什么")) {
      return {
        zh: `你这个问题点得很准呀${nameSuffixZh}！很多看起来突然发生的事，背后其实都是习惯、沟通方式或者环境慢慢累积起来的结果。如果是你亲自遇到类似的情况，你觉得最关键的原因会是什么？`,
        vi: `Bạn hỏi đúng điểm cốt lõi luôn đấy${nameSuffixVi}! Về chuyện ${viTopicLabel}, phần lớn những việc tưởng chừng bỗng nhiên xảy ra đều là kết quả tích tụ từ thói quen, cách giao tiếp hoặc hoàn cảnh trước đó. Theo góc nhìn của riêng bạn thì nguyên nhân lớn nhất nằm ở đâu?`
      };
    }
    return {
      zh: `这个问题很有思考价值哦${nameSuffixZh}！其实很多事并没有唯一死板的答案，重点在于当下哪条路最贴合你的真实感受和节奏。换作你自己的想法，你目前更认可哪种说法？`,
      vi: `Câu hỏi về ${viTopicLabel} đáng suy ngẫm ghê${nameSuffixVi}! Thực ra không có một đáp án khuôn mẫu cho mọi hoàn cảnh, quan trọng là hướng nào hợp nhất với nhịp sống và ưu tiên của bạn lúc này. Riêng bạn đang nghiêng về cách nhìn nào hơn?`
    };
  }

  // Rich reflection for Chinese statements (practice praise + natural reply anchored to phrase)
  if (isHanziMsg) {
    const phrasePreview = raw.replace(/[。！？?!]+$/g, "").slice(0, 18);
    return {
      zh: `哇，“${phrasePreview}”这句中文用得很地道呢${nameSuffixZh}！语序和表达意思都很清楚。能不能用中文再补充一句，跟我说说为什么会这么觉得呀？`,
      vi: `Ồ, câu tiếng Trung bạn vừa nói diễn đạt tự nhiên quá luôn${nameSuffixVi}! Ý tứ rõ ràng mạch lạc lắm. Bạn thử nói thêm một câu giải thích rõ hơn ý này xem nào?`
    };
  }

  // Reflective statement mirroring user's exact topic + cross-turn memory hook
  const memoryHookVi = hasPrevContext && memory.job
    ? ` (nhất là với công việc ${memory.job} của bạn nữa)`
    : hour >= 22
    ? " vào lúc tối muộn thế này"
    : "";

  const follow = pickFreshFollowUp(memory, [
    { zh: "在这件事里你最看重哪个细节呀？", vi: "Trong chuyện này điều gì khiến bạn để ý nhất?" },
    { zh: "你是最近刚遇到这事还是琢磨很久啦？", vi: "Chuyện này mới xảy ra gần đây hay bạn suy nghĩ về nó lâu rồi?" },
    { zh: "接下来你打算怎么处理或者推进呀？", vi: "Tiếp theo bạn định xử lý hay làm gì với việc này?" }
  ]);

  return {
    zh: `哦，听你提到这件事还挺有画面感的${nameSuffixZh}！很多时候真正影响我们心情的，正是日常里这些看起来不大却特别真实的小细节。${follow.zh}`,
    vi: `Nghe bạn chia sẻ ${viTopicLabel}${memoryHookVi} thấy rất đời thực luôn${nameSuffixVi}! Đôi khi chính những chi tiết nhỏ vậy lại ảnh hưởng lớn đến suy nghĩ cả ngày của mình. ${follow.vi}`
  };
}
