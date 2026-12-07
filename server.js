// CHINESE AI TALK - Production HTTP, Neural TTS & AI Server
// Streams Microsoft Neural Voices (Edge TTS) + Google TTS Fallback + Static dist serving

import http from "node:http";
import { finished } from "node:stream/promises";
import { speechBoundaries } from "./server/speechBoundaries.js";
import { serveKnowledge } from "./server/knowledgeService.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, "dist");
const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webm": "audio/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav"
};

// Available Neural Voices Mapping (100% live Microsoft Edge Neural voices + prosody calibration)
const NEURAL_VOICES = {
  "male_young": { voice: "zh-CN-YunxiNeural", pitch: "+2Hz" },       // Nam trẻ trung, năng động (Tiểu Minh)
  "male_mature": { voice: "zh-CN-YunjianNeural", pitch: "-4Hz" },    // Nam trầm ấm, trưởng thành (Quản lý Trương)
  "male_beijing": { voice: "zh-CN-YunyangNeural", pitch: "+0Hz" },   // Nam chuẩn Bắc Kinh, phát thanh viên (Đồng nghiệp Trần)
  "male_slow": { voice: "zh-CN-YunyangNeural", pitch: "-3Hz" },      // Nam hướng dẫn rõ ràng, ấm áp (A Huy)
  "male_native": { voice: "zh-CN-YunjianNeural", pitch: "+2Hz" },    // Nam bản xứ đời thường (Đại Sơn)
  "male_taiwan": { voice: "zh-CN-YunxiNeural", pitch: "-3Hz" },      // Nam nhẹ nhàng, thân mật (A Triết)
  "female_teacher": { voice: "zh-CN-XiaoxiaoNeural", pitch: "+0Hz" },// Nữ chuẩn Bắc Kinh (Cô giáo Vương)
  "female_cute": { voice: "zh-CN-XiaoyiNeural", pitch: "+3Hz" },     // Nữ trẻ trung dễ thương (Tiểu Mỹ)
  "female_gentle": { voice: "zh-TW-HsiaoYuNeural", pitch: "+0Hz" },  // Nữ dịu dàng, chu đáo (Tiểu Lý)
  "female_expressive": { voice: "zh-TW-HsiaoChenNeural", pitch: "-2Hz" }, // Nữ truyền cảm, thanh lịch (Giám đốc Lâm)
  "female_native": { voice: "zh-CN-liaoning-XiaobeiNeural", pitch: "-2Hz" }, // Nữ bản xứ gần gũi (Bác Trương)
  "female_taiwan": { voice: "zh-CN-shaanxi-XiaoniNeural", pitch: "+0Hz" }   // Nữ sáng rõ, dễ mến (Tiểu Ni)
};

// Global In-Memory TTS Cache (Shared across all requests, 1ms latency on cache hits)
const ttsMemoryCache = new Map();

// Active Connection Pool for Neural Voices (Reuses active WebSocket connections)
const ttsPool = new Map();

function getOrCreateTts(voiceName) {
  if (!ttsPool.has(voiceName)) {
    const tts = new MsEdgeTTS();
    const ready = tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, {
      wordBoundaryEnabled: true,
      sentenceBoundaryEnabled: true
    }).then(() => tts).catch(err => {
      ttsPool.delete(voiceName);
      throw err;
    });
    ttsPool.set(voiceName, ready);
  }
  return ttsPool.get(voiceName);
}

function sendRecording(res, recording, timed, voiceName, cacheStatus) {
  const { audio, boundaries, playbackRate } = recording;
  const body = timed ? Buffer.from(JSON.stringify({
    audio: audio.toString("base64"), boundaries, playbackRate
  })) : audio;
  res.writeHead(200, {
    "Content-Type": timed ? "application/json" : "audio/mpeg",
    "Content-Length": body.length,
    "Cache-Control": "private, max-age=86400",
    "X-Voice-Used": voiceName,
    "X-Cache": cacheStatus
  });
  res.end(body);
}

async function serveSpeech(url, res) {
  const text = url.searchParams.get("text") || "你好";
  const voiceKey = url.searchParams.get("voice") || "female_teacher";
  const mapped = NEURAL_VOICES[voiceKey];
  const voiceName = mapped?.voice || voiceKey;
  const pitch = url.searchParams.get("pitch") || mapped?.pitch || "+0Hz";
  const rateNum = Number(url.searchParams.get("rate") || 1);
  const rate = Number.isFinite(rateNum) ? Math.max(0.5, Math.min(2, rateNum)) : 1;
  const percent = Math.round((rate - 1) * 100);
  const timed = url.searchParams.get("timings") === "1";
  const cacheKey = JSON.stringify([voiceName, percent, pitch, text]);
  const cached = ttsMemoryCache.get(cacheKey);
  if (cached) return sendRecording(res, cached, timed, voiceName, "HIT");

  try {
    const tts = await getOrCreateTts(voiceName);
    const ssmlText = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const { audioStream, metadataStream } = tts.toStream(ssmlText, {
      rate: `${percent >= 0 ? "+" : ""}${percent}%`,
      pitch
    });
    const events = [];
    // msedge-tts emits one JSON envelope per data event and closes metadata with the audio.
    metadataStream?.on("data", chunk => {
      try {
        events.push(...JSON.parse(chunk.toString()).Metadata);
      } catch {
        // A missing cue can be skipped while still playing the recording.
      }
    });
    const chunks = [];
    audioStream.on("data", chunk => {
      chunks.push(chunk);
      if (!timed && !res.headersSent && !res.destroyed) {
        res.writeHead(200, { "Content-Type": "audio/mpeg", "X-Voice-Used": voiceName, "X-Cache": "MISS" });
      }
    });
    if (!timed) audioStream.pipe(res, { end: false });
    await finished(audioStream, { cleanup: true });
    if (!chunks.length) throw new Error("Empty TTS recording");
    const recording = { audio: Buffer.concat(chunks), boundaries: speechBoundaries(text, events), playbackRate: 1 };
    if (ttsMemoryCache.size >= 200) ttsMemoryCache.delete(ttsMemoryCache.keys().next().value);
    ttsMemoryCache.set(cacheKey, recording);
    if (res.destroyed) return;
    if (timed) sendRecording(res, recording, true, voiceName, "MISS");
    else res.end();
  } catch (error) {
    ttsPool.delete(voiceName);
    if (res.destroyed) return;
    if (res.headersSent) {
      res.destroy();
      return;
    }
    console.warn("Edge TTS unavailable:", error.message);
    const fallback = await fetch(
      `https://translate.google.com/translate_tts?ie=UTF-8&tl=zh-CN&client=tw-ob&q=${encodeURIComponent(text)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!fallback.ok) throw new Error("Google TTS unavailable");
    const audio = Buffer.from(await fallback.arrayBuffer());
    if (!res.destroyed) sendRecording(res, { audio, boundaries: [], playbackRate: rate }, timed, "Google-TTS-Fallback", "MISS");
  }
}

export async function handleApiRequest(req, res, next) {
  if (!req.url.startsWith("/api/")) return next();
  // Enable CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check endpoint
  if (req.url === "/api/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ 
      status: "ok", 
      app: "CHINESE AI TALK – 智能中文口语", 
      neuralVoices: Object.keys(NEURAL_VOICES).length,
      hasServerAi: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString() 
    }));
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === "/api/tts") {
    try {
      await serveSpeech(url, res);
    } catch (err) {
      if (!res.destroyed && !res.headersSent) {
        res.writeHead(502, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    }
    return;
  }

  // Live Bilingual Knowledge & Translation Endpoint (/api/knowledge)
  if (url.pathname === "/api/knowledge" && req.method === "GET") {
    try {
      await serveKnowledge(url, res);
    } catch (err) {
      if (!res.destroyed && !res.headersSent) {
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ status: "empty", reason: err.message }));
      }
    }
    return;
  }

  // Secure Server-side AI Chat Proxy
  if (req.url === "/api/chat" && req.method === "POST") {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", async () => {
      try {
        const payload = JSON.parse(body);
        const apiKey = payload.apiKey || process.env.GEMINI_API_KEY;

        if (!apiKey) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({
            status: "fallback",
            message: "No server API key found, fallback to client pedagogical engine."
          }));
          return;
        }

        const requestedModel = payload.model || "gemini-3.8-flash";
        const modelsToTry = Array.from(new Set([requestedModel, "gemini-3.8-flash", "gemini-3.6-flash", "gemini-2.5-flash"]));
        let geminiData = null;
        for (const model of modelsToTry) {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
          const reqBody = {
            contents: Array.isArray(payload.contents) && payload.contents.length > 0
              ? payload.contents
              : [{ role: "user", parts: [{ text: payload.prompt }] }]
          };
          if (payload.systemInstruction) {
            reqBody.systemInstruction = typeof payload.systemInstruction === "string"
              ? { parts: [{ text: payload.systemInstruction }] }
              : payload.systemInstruction;
          }
          if (payload.generationConfig) {
            reqBody.generationConfig = payload.generationConfig;
          } else if (String(model).startsWith("gemini-3")) {
            reqBody.generationConfig = { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } };
          }
          const geminiRes = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(reqBody)
          });
          if (geminiRes.ok) {
            geminiData = await geminiRes.json();
            break;
          }
          geminiData = await geminiRes.json().catch(() => ({ error: geminiRes.statusText }));
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(geminiData));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Unknown API endpoint" }));
}

function serveStatic(req, res) {
  // Static File Serving
  let reqPath = req.url.split("?")[0];
  if (reqPath === "/") reqPath = "/index.html";

  let filePath = path.join(DIST_DIR, reqPath);

  // Check if file exists, otherwise serve index.html (SPA routing)
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      filePath = path.join(DIST_DIR, "index.html");
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end("Internal Server Error");
      } else {
        res.writeHead(200, { "Content-Type": contentType });
        res.end(content);
      }
    });
  });
}

function warmVoices() {
  // Pre-warm all 12 neural voices connection pool for zero-delay response
  setTimeout(async () => {
    await Promise.allSettled(
      Object.values(NEURAL_VOICES).map(v => getOrCreateTts(v))
    );
  }, 300);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  http.createServer((req, res) => {
    handleApiRequest(req, res, () => serveStatic(req, res));
  }).listen(PORT, () => {
    console.log(`CHINESE AI TALK listening at http://localhost:${PORT}`);
    warmVoices();
  });
}
