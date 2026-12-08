import { serveKnowledge } from "../server/knowledgeService.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  const host = req.headers?.host || "chinese-ai-talk.vercel.app";
  const url = new URL(req.url || "/api/knowledge", `https://${host}`);
  await serveKnowledge(url, res);
}
