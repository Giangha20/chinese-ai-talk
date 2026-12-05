// Real Learning Analytics, Consecutive Streak & Progress Service
// Persisted in LocalStorage with real dates, timestamps, session logging & accurate chart calculations
import { doc, setDoc } from "firebase/firestore";
import { getFirebaseServices } from "../config/firebaseConfig.js";

const STORAGE_KEY = "chinese_ai_real_progress";
const PROFILES_KEY = "chinese_ai_learner_profiles";
const AUTH_SESSION_KEY = "chinese_ai_auth_session";

function hasStorage() {
  return typeof localStorage !== "undefined";
}

function getActiveAuthSession() {
  try {
    const raw =
      (typeof sessionStorage !== "undefined" && sessionStorage.getItem(AUTH_SESSION_KEY)) ||
      (hasStorage() && localStorage.getItem(AUTH_SESSION_KEY));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function emitProgressUpdated() {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    try {
      window.dispatchEvent(new CustomEvent("chinese_ai_progress_updated"));
    } catch {
      // ignore event dispatch errors in restricted contexts
    }
  }
}

function getStorageKeyForLearner(name) {
  const clean = (name || "").trim();
  if (!clean || clean.toLowerCase() === "học viên") return STORAGE_KEY;
  return `${STORAGE_KEY}__${encodeURIComponent(clean.toLowerCase())}`;
}

export function getTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getYesterdayString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateString(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Calculate genuine consecutive-day study streak from real sessions
 * Rule: Streak only increments when user studies on a consecutive day.
 */
export function calculateRealStreak(sessions) {
  if (!sessions || sessions.length === 0) return 0;

  // Filter out any mock sessions if legacy data existed
  const validSessions = sessions.filter(s => s && s.date && !s.id?.startsWith("session-past-"));
  if (validSessions.length === 0) return 0;

  // Extract unique sorted study dates in descending order (newest first)
  const uniqueDates = Array.from(new Set(validSessions.map(s => s.date))).sort().reverse();
  if (uniqueDates.length === 0) return 0;

  const today = getTodayString();
  const yesterday = getYesterdayString();
  const latestDate = uniqueDates[0];

  // If latest study date is neither today nor yesterday, the streak is broken (0)
  if (latestDate !== today && latestDate !== yesterday) {
    return 0;
  }

  // Count consecutive days backwards
  let streak = 1;
  const cursorDate = new Date(latestDate);

  for (let i = 1; i < uniqueDates.length; i++) {
    cursorDate.setDate(cursorDate.getDate() - 1);
    const expectedPrevDate = formatDateString(cursorDate);
    if (uniqueDates[i] === expectedPrevDate) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

class ProgressService {
  constructor() {
    let initialName = "Học Viên";
    try {
      if (hasStorage()) {
        const savedSettings = localStorage.getItem("chinese_ai_settings");
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings);
          if (parsed?.userName) initialName = parsed.userName;
        }
      }
    } catch {
      // fallback default
    }
    this.activeLearnerName = initialName;
    this.storageKey = getStorageKeyForLearner(initialName);
    this.data = this.loadData();
    this.syncStreak();
  }

  getSavedLearners() {
    if (!hasStorage()) return [];
    try {
      const raw = localStorage.getItem(PROFILES_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  saveLearnerProfile({ userName, hskLevel, voiceId }) {
    if (!hasStorage()) return [];
    const clean = (userName || "").trim();
    if (!clean) return this.getSavedLearners();

    const list = this.getSavedLearners();
    const norm = clean.toLowerCase();
    const existingIdx = list.findIndex(p => (p.userName || "").trim().toLowerCase() === norm);
    const entry = {
      userName: clean,
      hskLevel: hskLevel || "HSK 2",
      voiceId: voiceId || "female_teacher",
      updatedAt: Date.now()
    };

    const next = existingIdx >= 0
      ? list.map((item, i) => (i === existingIdx ? { ...item, ...entry } : item))
      : [...list, entry];

    localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
    return next;
  }

  setLearner(name) {
    const clean = (name || "").trim() || "Học Viên";
    const nextKey = getStorageKeyForLearner(clean);
    if (nextKey === this.storageKey) {
      this.activeLearnerName = clean;
      return this.data;
    }

    // If migrating from initial default "Học Viên" to the very first named profile, carry over existing sessions cleanly
    if (hasStorage() && this.storageKey === STORAGE_KEY && nextKey !== STORAGE_KEY && this.getSavedLearners().length <= 1) {
      const targetExisting = localStorage.getItem(nextKey);
      const defaultRaw = localStorage.getItem(STORAGE_KEY);
      if (!targetExisting && defaultRaw) {
        localStorage.setItem(nextKey, defaultRaw);
      }
    }

    this.activeLearnerName = clean;
    this.storageKey = nextKey;
    this.data = this.loadData();
    this.syncStreak();
    return this.data;
  }

  clearCurrentLearnerProgress() {
    const fresh = {
      streak: 0,
      lastStudyDate: null,
      sessions: []
    };
    this.saveData(fresh, { syncCloud: true, forceCloud: true });
    return fresh;
  }

  loadData() {
    try {
      if (!hasStorage()) {
        return { streak: 0, lastStudyDate: null, sessions: [] };
      }
      const raw = localStorage.getItem(this.storageKey || STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Clean out legacy fake mock sessions
        const realSessions = (parsed.sessions || []).filter(s => s && s.date && !s.id?.startsWith("session-past-"));
        const realStreak = calculateRealStreak(realSessions);
        return {
          streak: realStreak,
          lastStudyDate: realSessions.length > 0 ? realSessions[realSessions.length - 1].date : null,
          sessions: realSessions
        };
      }
    } catch (e) {
      console.warn("Error reading progress data:", e);
    }

    // Default clean state for fresh learners: 0 fake data
    const fresh = {
      streak: 0,
      lastStudyDate: null,
      sessions: []
    };
    this.saveData(fresh, { syncCloud: false });
    return fresh;
  }

  syncToCloud(data) {
    try {
      const session = getActiveAuthSession();
      if (!session || session.provider !== "firebase" || session.isOfflineMode || !session.userId) {
        return;
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return;
      }
      const fb = getFirebaseServices();
      if (!fb?.db) return;

      const sessions = (data?.sessions || []).filter(s => s && s.date && !s.id?.startsWith("session-past-"));
      setDoc(
        doc(fb.db, "users", session.userId),
        {
          progress: {
            streak: calculateRealStreak(sessions),
            lastStudyDate: data?.lastStudyDate || null,
            sessions: sessions.slice(-100),
            updatedAt: new Date().toISOString()
          }
        },
        { merge: true }
      ).catch(() => {
        // Silent background fallback if offline or Firestore rules not yet published
      });
    } catch {
      // Ignore silent cloud progress sync errors
    }
  }

  mergeCloudProgress(cloudProgress) {
    const localSessions = (this.data?.sessions || []).filter(s => s && s.date && !s.id?.startsWith("session-past-"));
    const cloudSessions = Array.isArray(cloudProgress?.sessions)
      ? cloudProgress.sessions.filter(s => s && s.date && !s.id?.startsWith("session-past-"))
      : [];

    if (cloudSessions.length === 0) {
      if (localSessions.length > 0) {
        this.syncToCloud(this.data);
      }
      return this.data;
    }

    const mergedById = new Map();
    [...cloudSessions, ...localSessions].forEach((sess) => {
      if (sess?.id) mergedById.set(sess.id, sess);
    });

    const mergedSessions = Array.from(mergedById.values()).sort(
      (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
    );
    const mergedData = {
      streak: calculateRealStreak(mergedSessions),
      lastStudyDate: mergedSessions.length > 0 ? mergedSessions[mergedSessions.length - 1].date : null,
      sessions: mergedSessions
    };

    const hasLocalOnlySessions = mergedSessions.length > cloudSessions.length;
    const changed = mergedSessions.length !== localSessions.length || mergedData.streak !== this.data?.streak;

    if (changed) {
      this.saveData(mergedData, { syncCloud: hasLocalOnlySessions });
    } else if (hasLocalOnlySessions) {
      this.syncToCloud(mergedData);
    }

    return mergedData;
  }

  saveData(data, options = {}) {
    try {
      if (hasStorage()) {
        localStorage.setItem(this.storageKey || STORAGE_KEY, JSON.stringify(data));
      }
      this.data = data;
      emitProgressUpdated();
      const shouldSyncCloud = options.syncCloud !== false && ((data?.sessions?.length || 0) > 0 || options.forceCloud === true);
      if (shouldSyncCloud) {
        this.syncToCloud(data);
      }
    } catch (e) {
      console.warn("Error saving progress data:", e);
    }
  }

  syncStreak() {
    const realStreak = calculateRealStreak(this.data.sessions || []);
    if (this.data.streak !== realStreak) {
      this.data.streak = realStreak;
      this.saveData(this.data, { syncCloud: false });
    }
  }

  /**
   * Record a real study event (Chat conversation turn or Pronunciation test)
   * Only advances streak if user studies on a new consecutive day!
   */
  recordSession({ minutes = 3, score = 88, type = "voice", summary = "" }) {
    const now = new Date();
    const today = getTodayString();

    const newSession = {
      id: `sess-${Date.now()}`,
      timestamp: now.getTime(),
      date: today,
      time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      minutes: Math.max(1, minutes),
      score: Math.min(100, Math.max(50, Math.round(score))),
      type,
      summary: summary || (type === "voice" ? "Hội thoại tiếng Trung với AI" : "Chấm điểm phát âm")
    };

    const updatedSessions = [...(this.data.sessions || []), newSession];
    const newStreak = calculateRealStreak(updatedSessions);

    const updatedData = {
      streak: newStreak,
      lastStudyDate: today,
      sessions: updatedSessions
    };

    this.saveData(updatedData);
    return updatedData;
  }

  /**
   * Get high-level summary metrics
   */
  getStats() {
    const sessions = this.data.sessions || [];
    const totalMinutes = sessions.reduce((acc, s) => acc + (s.minutes || 0), 0);
    const avgScore = sessions.length > 0 
      ? Math.round(sessions.reduce((acc, s) => acc + (s.score || 85), 0) / sessions.length)
      : 0;

    return {
      streak: calculateRealStreak(sessions),
      totalMinutes,
      avgScore,
      totalSessions: sessions.length
    };
  }

  /**
   * Get chart data for Day, Week, Month calculated 100% from real sessions & hours
   */
  getChartData(period = "week") {
    const sessions = this.data.sessions || [];
    const now = new Date();
    const today = getTodayString();

    if (period === "day") {
      // Group today's sessions strictly by time-of-day buckets
      const todaySessions = sessions.filter(s => s.date === today);
      const buckets = [
        { label: "Sáng (6-12h)", hours: [6, 7, 8, 9, 10, 11] },
        { label: "Trưa (12-14h)", hours: [12, 13] },
        { label: "Chiều (14-18h)", hours: [14, 15, 16, 17] },
        { label: "Tối (18-24h)", hours: [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5] }
      ];

      return buckets.map(b => {
        const matches = todaySessions.filter(s => {
          const hour = new Date(s.timestamp).getHours();
          return b.hours.includes(hour);
        });
        const mins = matches.reduce((acc, s) => acc + s.minutes, 0);
        const score = matches.length > 0 
          ? Math.round(matches.reduce((acc, s) => acc + s.score, 0) / matches.length)
          : 0;
        return {
          label: b.label.split(" ")[0],
          fullLabel: b.label,
          mins,
          score
        };
      });
    }

    if (period === "week") {
      // Last 7 calendar days ending today
      const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
      const result = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dateStr = formatDateString(d);
        const dayLabel = i === 0 ? "Hôm nay" : dayNames[d.getDay()];

        const matches = sessions.filter(s => s.date === dateStr);
        const mins = matches.reduce((acc, s) => acc + s.minutes, 0);
        const score = matches.length > 0 
          ? Math.round(matches.reduce((acc, s) => acc + s.score, 0) / matches.length)
          : 0;

        result.push({
          label: dayLabel,
          date: dateStr,
          mins,
          score
        });
      }
      return result;
    }

    if (period === "month") {
      // 4 weeks of the current month
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const currentMonthSessions = sessions.filter(s => {
        const d = new Date(s.timestamp);
        return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
      });

      const weeks = [
        { label: "Tuần 1", start: 1, end: 7 },
        { label: "Tuần 2", start: 8, end: 14 },
        { label: "Tuần 3", start: 15, end: 21 },
        { label: "Tuần 4", start: 22, end: 31 }
      ];

      return weeks.map(w => {
        const matches = currentMonthSessions.filter(s => {
          const day = new Date(s.timestamp).getDate();
          return day >= w.start && day <= w.end;
        });
        const mins = matches.reduce((acc, s) => acc + s.minutes, 0);
        const score = matches.length > 0 
          ? Math.round(matches.reduce((acc, s) => acc + s.score, 0) / matches.length)
          : 0;

        return {
          label: w.label,
          mins,
          score
        };
      });
    }

    return [];
  }

  /**
   * Get recent activity sessions
   */
  getRecentSessions(limit = 4) {
    const sessions = [...(this.data.sessions || [])];
    sessions.reverse();
    return sessions.slice(0, limit);
  }
}

export const progressService = new ProgressService();
