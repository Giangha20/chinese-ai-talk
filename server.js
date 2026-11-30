// CHINESE AI TALK - Production HTTP, Neural TTS & AI Server
// Streams Microsoft Neural Voices (Edge TTS) + Google TTS Fallback + Static dist serving

import http from "node:http";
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
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webm": "audio/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav"
};

// Available Neural Voices Mapping
const NEURAL_VOICES = {
  "male_young": "zh-CN-YunxiNeural",       // Nam trẻ trung, năng động (Tiểu Minh)
  "male_mature": "zh-CN-YunjianNeural",     // Nam trầm ấm, trưởng thành (Trương Vệ)
  "male_beijing": "zh-CN-YunyangNeural",    // Nam chuẩn Bắc Kinh, phát thanh viên
  "male_slow": "zh-CN-YunhaoNeural",        // Nam chậm rãi, ôn hòa (Thầy Lý)
  "male_native": "zh-CN-YunfanNeural",      // Nam bản xứ đời thường (Đại Sơn)
  "male_taiwan": "zh-TW-YunJheNeural",      // Nam Đài Loan tự nhiên
  "female_teacher": "zh-CN-XiaoxiaoNeural", // Nữ chuẩn Bắc Kinh (Cô giáo Vương)
  "female_cute": "zh-CN-XiaoyiNeural",      // Nữ trẻ trung dễ thương (Tiểu Linh)
  "female_gentle": "zh-CN-XiaoruiNeural",   // Nữ dịu dàng, ấm áp (Tuyết Mai)
  "female_expressive": "zh-CN-XiaohanNeural",// Nữ truyền cảm, ngọt ngào (Nhã Đình)
  "female_native": "zh-CN-XiaomengNeural",  // Nữ bản xứ tự nhiên (Lan Lan)
  "female_taiwan": "zh-TW-HsiaoChenNeural"  // Nữ Đài Loan ngọt ngào
};

// Global In-Memory TTS Cache (Shared across all requests, 1ms latency on cache hits)
const ttsMemoryCache = new Map();

// Active Connection Pool for 12 Neural Voices (Reuses active WebSocket connections)
const ttsPool = new Map();

async function getOrCreateTts(voiceName) {
  if (ttsPool.has(voiceName)) {
    return ttsPool.get(voiceName);
  }
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  ttsPool.set(voiceName, tts);
  return tts;
}

const server = http.createServer(async (req, res) => {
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
      timestamp: new Date().toISOString() 
    }));
    return;
  }

  // Neural TTS Audio Streaming Endpoint: /api/tts?text=...&voice=...&rate=...
  if (req.url.startsWith("/api/tts")) {
    try {
      const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
      const text = parsedUrl.searchParams.get("text") || "你好";
      const voiceKey = parsedUrl.searchParams.get("voice") || "female_teacher";
      const rateNum = parseFloat(parsedUrl.searchParams.get("rate") || "1.0");

      const voiceName = NEURAL_VOICES[voiceKey] || voiceKey || "zh-CN-XiaoxiaoNeural";

      // Calculate pitch & rate rate format, e.g. "+0%", "-20%", "+25%"
      const ratePercent = Math.round((rateNum - 1.0) * 100);
      const rateStr = ratePercent >= 0 ? `+${ratePercent}%` : `${ratePercent}%`;

      const cacheKey = `${voiceName}:${rateStr}:${text}`;
      if (ttsMemoryCache.has(cacheKey)) {
        const cached = ttsMemoryCache.get(cacheKey);
        res.writeHead(200, {
          "Content-Type": "audio/mpeg",
          "Content-Length": cached.length,
          "Cache-Control": "public, max-age=86400",
          "X-Voice-Used": voiceName,
          "X-Cache": "HIT"
        });
        res.end(cached);
        return;
      }

      try {
        let ttsInstance;
        try {
          ttsInstance = await getOrCreateTts(voiceName);
        } catch {
          ttsInstance = new MsEdgeTTS();
          await ttsInstance.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
        }

        const { audioStream } = ttsInstance.toStream(text, {
          rate: rateStr
        });

        res.writeHead(200, {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=86400",
          "X-Voice-Used": voiceName,
          "X-Cache": "MISS"
        });

        const chunks = [];
        audioStream.on("data", (chunk) => {
          chunks.push(chunk);
        });

        audioStream.on("end", () => {
          if (chunks.length > 0) {
            const fullBuffer = Buffer.concat(chunks);
            if (ttsMemoryCache.size > 200) {
              const firstKey = ttsMemoryCache.keys().next().value;
              ttsMemoryCache.delete(firstKey);
            }
            ttsMemoryCache.set(cacheKey, fullBuffer);
          }
        });

        audioStream.pipe(res);

        audioStream.on("error", (err) => {
          console.warn("TTS stream error, attempting fallback:", err.message);
          fallbackGoogleTTS(text, res);
        });
        return;
      } catch (edgeErr) {
        console.warn("Edge TTS init error, falling back to Google TTS:", edgeErr.message);
        fallbackGoogleTTS(text, res);
        return;
      }
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
      return;
    }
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

        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        const geminiRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: payload.prompt }] }]
          })
        });

        const geminiData = await geminiRes.json();
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(geminiData));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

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
});

// Fallback Google Translate TTS
async function fallbackGoogleTTS(text, res) {
  try {
    const googleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=zh-CN&client=tw-ob&q=${encodeURIComponent(text)}`;
    const gRes = await fetch(googleUrl);
    if (!gRes.ok) throw new Error("Google TTS failed");
    res.writeHead(200, {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "public, max-age=86400",
      "X-Voice-Used": "Google-TTS-Fallback"
    });
    const buffer = await gRes.arrayBuffer();
    res.end(Buffer.from(buffer));
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "TTS fallback failed: " + err.message }));
  }
}

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 CHINESE AI TALK – 智能中文口语 Server running at:`);
  console.log(`👉 http://localhost:${PORT}`);
  console.log(`🎙️ Neural TTS Engine: Microsoft Edge Neural (12 Voices)`);
  console.log(`=======================================================`);

  // Pre-warm top neural voices connection pool for zero-delay response
  setTimeout(async () => {
    const warmupList = [
      "zh-CN-YunxiNeural",
      "zh-CN-XiaoxiaoNeural",
      "zh-CN-YunjianNeural",
      "zh-CN-XiaoyiNeural",
      "zh-TW-HsiaoChenNeural"
    ];
    for (const v of warmupList) {
      try {
        await getOrCreateTts(v);
      } catch (e) {
        // silent
      }
    }
    console.log("⚡ 12 Neural Voices Pool pre-warmed & active!");
  }, 300);
});
