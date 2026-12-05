// Persistent AI Conversation History Service
// Auto-saves active conversations & manages searchable multi-learner chat archives in LocalStorage

const SESSIONS_KEY_PREFIX = "chinese_ai_chat_sessions";
const ACTIVE_KEY_PREFIX = "chinese_ai_active_chats";
const MAX_SAVED_SESSIONS = 60;
const MAX_MESSAGES_PER_SESSION = 200;

function hasStorage() {
  return typeof localStorage !== "undefined";
}

function getLearnerSuffix(userName) {
  const clean = String(userName || "").trim();
  if (!clean || clean.toLowerCase() === "học viên") return "default";
  return encodeURIComponent(clean.toLowerCase());
}

function getSessionsKey(userName) {
  return `${SESSIONS_KEY_PREFIX}__${getLearnerSuffix(userName)}`;
}

function getActiveMapKey(userName) {
  return `${ACTIVE_KEY_PREFIX}__${getLearnerSuffix(userName)}`;
}

function readJson(key, fallback) {
  if (!hasStorage()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("Chat history storage write warning:", err);
  }
}

export function buildThreadKey(personaId, scenarioId = "") {
  return `${personaId || "teacher_wang"}:${scenarioId || "free"}`;
}

export function createChatSessionId() {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizeMessages(messages = []) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter(m => m && (m.zh || m.text) && m.role)
    .slice(-MAX_MESSAGES_PER_SESSION)
    .map(m => ({
      id: m.id || `msg-${Date.now()}`,
      role: m.role === "user" ? "user" : "assistant",
      zh: String(m.zh || m.text || ""),
      pinyin: String(m.pinyin || ""),
      vi: String(m.vi || ""),
      errorCorrection: m.errorCorrection || null,
      modelUsed: m.modelUsed || null,
      timestamp: m.timestamp || ""
    }));
}

function buildSessionTitle({ messages, persona, scenario }) {
  if (scenario?.title) return scenario.title;
  const firstUser = messages.find(m => m.role === "user" && (m.zh || "").trim());
  if (firstUser) {
    const clean = firstUser.zh.trim().replace(/\s+/g, " ");
    return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean;
  }
  const pName = persona?.name?.split(" ")[0] || "AI";
  return `Trò chuyện với ${pName}`;
}

export function listSavedSessions(userName = "Học Viên") {
  const list = readJson(getSessionsKey(userName), []);
  if (!Array.isArray(list)) return [];
  return list
    .filter(item => item && item.id && Array.isArray(item.messages) && item.messages.length > 0)
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function upsertArchiveSession(userName, record) {
  const existing = listSavedSessions(userName);
  const idx = existing.findIndex(s => s.id === record.id);
  const next = idx >= 0
    ? existing.map((s, i) => (i === idx ? { ...s, ...record, createdAt: s.createdAt || record.createdAt } : s))
    : [record, ...existing];
  const trimmed = next
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, MAX_SAVED_SESSIONS);
  writeJson(getSessionsKey(userName), trimmed);
  return trimmed;
}

function createRecord({ sessionId, persona, scenario, hskLevel, messages, savedManually = false }) {
  const cleanMessages = sanitizeMessages(messages);
  const now = Date.now();
  const lastMsg = cleanMessages[cleanMessages.length - 1] || {};
  const userTurns = cleanMessages.filter(m => m.role === "user").length;
  return {
    id: sessionId || createChatSessionId(),
    personaId: persona?.id || "teacher_wang",
    personaName: persona?.name || "王老师",
    personaAvatar: persona?.avatar || "👩‍🏫",
    scenarioId: scenario?.id || "",
    scenarioTitle: scenario?.title || "",
    hskLevel: hskLevel || "HSK 2",
    title: buildSessionTitle({ messages: cleanMessages, persona, scenario }),
    previewZh: lastMsg.zh || "",
    previewVi: lastMsg.vi || "",
    messageCount: cleanMessages.length,
    userTurnCount: userTurns,
    savedManually: Boolean(savedManually),
    createdAt: now,
    updatedAt: now,
    messages: cleanMessages
  };
}

export function loadActiveConversation(userName = "Học Viên", personaId, scenarioId = "") {
  const activeMap = readJson(getActiveMapKey(userName), {});
  const key = buildThreadKey(personaId, scenarioId);
  const entry = activeMap?.[key];
  if (!entry || !Array.isArray(entry.messages) || entry.messages.length === 0) {
    return null;
  }
  const cleanMessages = sanitizeMessages(entry.messages);
  if (cleanMessages.length === 0) return null;
  return {
    sessionId: entry.sessionId || createChatSessionId(),
    messages: cleanMessages,
    updatedAt: entry.updatedAt || Date.now()
  };
}

export function saveConversationTurn({
  userName = "Học Viên",
  sessionId,
  persona,
  scenario = null,
  hskLevel = "HSK 2",
  messages = []
}) {
  const cleanMessages = sanitizeMessages(messages);
  if (cleanMessages.length === 0) return null;

  const sid = sessionId || createChatSessionId();
  const now = Date.now();
  const threadKey = buildThreadKey(persona?.id, scenario?.id);

  // Persist active thread so switching tabs or closing app never loses the conversation
  const activeMap = readJson(getActiveMapKey(userName), {});
  const nextActiveMap = activeMap && typeof activeMap === "object" ? { ...activeMap } : {};
  nextActiveMap[threadKey] = {
    sessionId: sid,
    messages: cleanMessages,
    updatedAt: now
  };
  writeJson(getActiveMapKey(userName), nextActiveMap);

  // Archive automatically once the learner has sent at least 1 message
  const hasUserTurn = cleanMessages.some(m => m.role === "user");
  if (hasUserTurn) {
    const existing = listSavedSessions(userName).find(s => s.id === sid);
    const record = createRecord({
      sessionId: sid,
      persona,
      scenario,
      hskLevel,
      messages: cleanMessages,
      savedManually: Boolean(existing?.savedManually)
    });
    upsertArchiveSession(userName, record);
  }

  return sid;
}

export function saveConversationSnapshot({
  userName = "Học Viên",
  sessionId,
  persona,
  scenario = null,
  hskLevel = "HSK 2",
  messages = []
}) {
  const cleanMessages = sanitizeMessages(messages);
  if (cleanMessages.length === 0) {
    return { session: null, sessions: listSavedSessions(userName) };
  }
  const sid = sessionId || createChatSessionId();
  const record = createRecord({
    sessionId: sid,
    persona,
    scenario,
    hskLevel,
    messages: cleanMessages,
    savedManually: true
  });
  const sessions = upsertArchiveSession(userName, record);
  saveConversationTurn({ userName, sessionId: sid, persona, scenario, hskLevel, messages: cleanMessages });
  return { session: record, sessions };
}

export function startFreshActiveThread(userName = "Học Viên", personaId, scenarioId = "") {
  const activeMap = readJson(getActiveMapKey(userName), {});
  const threadKey = buildThreadKey(personaId, scenarioId);
  if (activeMap && typeof activeMap === "object" && threadKey in activeMap) {
    const nextMap = { ...activeMap };
    delete nextMap[threadKey];
    writeJson(getActiveMapKey(userName), nextMap);
  }
}

export function activateSavedSession(userName = "Học Viên", session) {
  if (!session || !Array.isArray(session.messages)) return null;
  const threadKey = buildThreadKey(session.personaId, session.scenarioId);
  const activeMap = readJson(getActiveMapKey(userName), {});
  const nextActiveMap = activeMap && typeof activeMap === "object" ? { ...activeMap } : {};
  const cleanMessages = sanitizeMessages(session.messages);
  nextActiveMap[threadKey] = {
    sessionId: session.id,
    messages: cleanMessages,
    updatedAt: Date.now()
  };
  writeJson(getActiveMapKey(userName), nextActiveMap);
  return nextActiveMap[threadKey];
}

export function deleteSavedSession(userName = "Học Viên", sessionId) {
  const remaining = listSavedSessions(userName).filter(s => s.id !== sessionId);
  writeJson(getSessionsKey(userName), remaining);

  const activeMap = readJson(getActiveMapKey(userName), {});
  if (activeMap && typeof activeMap === "object") {
    let changed = false;
    const nextMap = { ...activeMap };
    for (const [k, v] of Object.entries(nextMap)) {
      if (v?.sessionId === sessionId) {
        delete nextMap[k];
        changed = true;
      }
    }
    if (changed) writeJson(getActiveMapKey(userName), nextMap);
  }

  return remaining;
}

export function clearLearnerChatHistory(userName = "Học Viên") {
  if (!hasStorage()) return;
  localStorage.removeItem(getSessionsKey(userName));
  localStorage.removeItem(getActiveMapKey(userName));
}

export function formatConversationTranscript(session, userName = "Học Viên") {
  if (!session) return "";
  const speakerUser = userName && userName.toLowerCase() !== "học viên" ? userName : "Người học";
  const dateStr = new Date(session.updatedAt || session.createdAt || Date.now()).toLocaleString("vi-VN");
  const lines = [
    `CHINESE AI TALK – Lịch Sử Hội Thoại`,
    `Tiêu đề: ${session.title}`,
    `Nhân vật AI: ${session.personaName} | Trình độ: ${session.hskLevel} | Cập nhật: ${dateStr}`,
    `==================================================`,
    ""
  ];

  for (const m of session.messages || []) {
    const who = m.role === "user" ? speakerUser : (session.personaName || "AI");
    lines.push(`[${m.timestamp || "--:--"}] ${who}: ${m.zh}`);
    if (m.pinyin) lines.push(`Pinyin: ${m.pinyin}`);
    if (m.vi) lines.push(`Nghĩa: ${m.vi}`);
    lines.push("");
  }
  return lines.join("\n");
}
