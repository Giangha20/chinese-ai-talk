// Hybrid Google Firebase Authentication & Offline-First SHA-256 Account Service
// Uses Firebase Auth + Cloud Firestore when firebaseConfig is provided; falls back cleanly to local SHA-256 & iOS Offline guest mode

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { getFirebaseServices, isFirebaseConfigured } from "../config/firebaseConfig.js";
import { progressService } from "./progressService.js";

const USERS_STORAGE_KEY = "chinese_ai_auth_users";
const SESSION_STORAGE_KEY = "chinese_ai_auth_session";

export const SECURITY_QUESTIONS = [
  "Quê quán hoặc thành phố bạn đang sinh sống?",
  "Tên người thân hoặc thú cưng bạn yêu quý nhất?",
  "Món ăn yêu thích nhất của bạn là gì?",
  "Mã số bí mật cá nhân (4+ chữ số/ký tự tự chọn)?"
];

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function rotr(value, shift) {
  return (value >>> shift) | (value << (32 - shift));
}

export function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input || ""));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  const dv = new DataView(padded.buffer);
  dv.setUint32(paddedLen - 8, highBits, false);
  dv.setUint32(paddedLen - 4, lowBits, false);

  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = dv.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return H.map(v => v.toString(16).padStart(8, "0")).join("");
}

function createSalt() {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint8Array(8);
    crypto.getRandomValues(buf);
    return Array.from(buf, b => b.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-8);
}

function hashWithSalt(secret, existingSalt = "") {
  const salt = existingSalt || createSalt();
  return `${salt}$${sha256Hex(`${salt}:${secret}`)}`;
}

function verifyHash(secret, storedHash) {
  if (!storedHash || !storedHash.includes("$")) return false;
  const [salt, digest] = storedHash.split("$");
  return sha256Hex(`${salt}:${secret}`) === digest;
}

function getLocalStorageSafe() {
  return typeof localStorage !== "undefined" ? localStorage : null;
}

function getSessionStorageSafe() {
  return typeof sessionStorage !== "undefined" ? sessionStorage : null;
}

function loadUsersRaw() {
  const ls = getLocalStorageSafe();
  if (!ls) return [];
  try {
    const raw = ls.getItem(USERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsersRaw(users) {
  const ls = getLocalStorageSafe();
  if (!ls) return;
  ls.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

function sanitizePublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email || (String(user.username || "").includes("@") ? user.username : ""),
    provider: user.provider || "local",
    isOfflineMode: Boolean(user.isOfflineMode),
    securityQuestion: user.securityQuestion || SECURITY_QUESTIONS[0],
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function persistSession(user, remember = true) {
  const ls = getLocalStorageSafe();
  const ss = getSessionStorageSafe();
  const payload = JSON.stringify({
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email || "",
    provider: user.provider || "local",
    isOfflineMode: Boolean(user.isOfflineMode),
    signedInAt: Date.now()
  });

  if (ss) {
    ss.setItem(SESSION_STORAGE_KEY, payload);
  }
  if (ls) {
    if (remember) ls.setItem(SESSION_STORAGE_KEY, payload);
    else ls.removeItem(SESSION_STORAGE_KEY);
  }
}

function normalizeUsername(username) {
  return String(username || "").trim().toLowerCase();
}

function validatePassword(password, confirmPassword) {
  if (!password || password.length < 6) {
    throw new Error("Mật khẩu phải có ít nhất 6 ký tự.");
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new Error("Mật khẩu xác nhận không khớp.");
  }
}

function mapFirebaseError(err) {
  const code = err?.code || "";
  switch (code) {
    case "auth/email-already-in-use":
      return "Email này đã được đăng ký trên Firebase. Vui lòng đăng nhập.";
    case "auth/invalid-email":
      return "Địa chỉ Email không đúng định dạng.";
    case "auth/weak-password":
      return "Mật khẩu Firebase cần tối thiểu 6 ký tự.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Sai Email hoặc mật khẩu.";
    case "auth/too-many-requests":
      return "Thao tác quá nhanh nhiều lần. Vui lòng đợi vài phút rồi thử lại.";
    case "auth/network-request-failed":
      return "Lỗi kết nối mạng đến Google Firebase. Vui lòng kiểm tra Wi-Fi/4G.";
    case "auth/requires-recent-login":
      return "Vui lòng đăng xuất và đăng nhập lại rồi thử đổi mật khẩu.";
    case "auth/configuration-not-found":
    case "auth/operation-not-allowed":
      return "Firebase Console chưa bật Authentication -> Email/Password cho dự án này. Hãy vào console.firebase.google.com -> Build -> Authentication -> Get started -> bật Email/Password.";
    default:
      return err?.message || "Lỗi xác thực Firebase.";
  }
}

/**
 * Only returns true when running inside the compiled Capacitor iOS/Android native IPA/APK bundle.
 * Returns false on Web browsers (Vercel / localhost).
 */
export function isNativeIosApp() {
  if (typeof window === "undefined") return false;
  const proto = window.location?.protocol || "";
  return proto === "capacitor:" || proto === "ionic:" || proto === "file:" || Boolean(window.Capacitor?.isNativePlatform?.());
}

export function isFirebaseEnabled() {
  return isFirebaseConfigured();
}

function syncUserProgressOnAuth(displayName, cloudProgress = null) {
  progressService.setLearner(displayName || "Học Viên");
  if (cloudProgress) {
    progressService.mergeCloudProgress(cloudProgress);
  } else if ((progressService.data?.sessions?.length || 0) > 0) {
    progressService.syncToCloud(progressService.data);
  }
}

export function enterOfflineGuestMode() {
  const guest = {
    id: "offline-guest",
    username: "offline",
    displayName: "Học Offline",
    provider: "offline",
    isOfflineMode: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  persistSession(guest, true);
  progressService.setLearner(guest.displayName);
  return sanitizePublicUser(guest);
}

export function listAccountSummaries() {
  return loadUsersRaw().map(u => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName
  }));
}

export function getCurrentUser() {
  const ss = getSessionStorageSafe();
  const ls = getLocalStorageSafe();
  const raw = ss?.getItem(SESSION_STORAGE_KEY) || ls?.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;

  try {
    const session = JSON.parse(raw);
    if (session?.isOfflineMode && isNativeIosApp()) {
      return sanitizePublicUser({
        id: "offline-guest",
        username: "offline",
        displayName: session.displayName || "Học Offline",
        provider: "offline",
        isOfflineMode: true
      });
    }
    if (session?.provider === "firebase" && session?.userId) {
      return sanitizePublicUser({
        id: session.userId,
        username: session.username || session.email,
        email: session.email || session.username,
        displayName: session.displayName || "Học Viên",
        provider: "firebase"
      });
    }
    const users = loadUsersRaw();
    const matched = users.find(
      u => u.id === session.userId || u.username === normalizeUsername(session.username)
    );
    return sanitizePublicUser(matched);
  } catch {
    return null;
  }
}

export function subscribeFirebaseAuth(callback) {
  const fb = getFirebaseServices();
  if (!fb) return () => {};
  return onAuthStateChanged(fb.auth, async (fbUser) => {
    if (!fbUser) return;
    let displayName = fbUser.displayName || "";
    let cloudProgress = null;
    try {
      const snap = await getDoc(doc(fb.db, "users", fbUser.uid));
      if (snap.exists()) {
        if (snap.data()?.displayName) {
          displayName = snap.data().displayName;
        }
        cloudProgress = snap.data()?.progress || null;
      }
    } catch {
      // Ignore Firestore offline read warn
    }
    const resolvedName = displayName || fbUser.email?.split("@")[0] || "Học Viên";
    const publicUser = sanitizePublicUser({
      id: fbUser.uid,
      username: fbUser.email,
      email: fbUser.email,
      displayName: resolvedName,
      provider: "firebase"
    });
    persistSession(publicUser, true);
    syncUserProgressOnAuth(resolvedName, cloudProgress);
    callback?.(publicUser);
  });
}

export async function registerUser({
  displayName,
  username,
  password,
  confirmPassword,
  securityQuestion = SECURITY_QUESTIONS[0],
  securityAnswer = "",
  remember = true
}) {
  const cleanDisplay = String(displayName || "").trim();
  const cleanUser = normalizeUsername(username);
  const cleanAnswer = String(securityAnswer || "").trim().toLowerCase();

  if (cleanDisplay.length < 2) {
    throw new Error("Vui lòng nhập tên hiển thị ít nhất 2 ký tự.");
  }
  validatePassword(password, confirmPassword);

  const fb = getFirebaseServices();
  if (fb) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanUser)) {
      throw new Error("Vui lòng nhập Email hợp lệ (VD: ten@gmail.com) để lưu tài khoản lên Google Firebase.");
    }
    try {
      await setPersistence(fb.auth, remember ? browserLocalPersistence : browserSessionPersistence);
      const cred = await createUserWithEmailAndPassword(fb.auth, cleanUser, password);
      await updateProfile(cred.user, { displayName: cleanDisplay });
      const nowIso = new Date().toISOString();
      try {
        await setDoc(doc(fb.db, "users", cred.user.uid), {
          uid: cred.user.uid,
          email: cleanUser,
          displayName: cleanDisplay,
          hskLevel: "HSK 2",
          provider: "firebase",
          createdAt: nowIso,
          updatedAt: nowIso
        });
      } catch (fsErr) {
        console.warn("Firestore profile save skipped:", fsErr?.message || fsErr);
      }

      const publicUser = sanitizePublicUser({
        id: cred.user.uid,
        username: cleanUser,
        email: cleanUser,
        displayName: cleanDisplay,
        provider: "firebase",
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      persistSession(publicUser, remember);
      return publicUser;
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }

  // Local SHA-256 fallback when Firebase config hasn't been attached yet
  if (!/^[a-z0-9._@-]{3,50}$/.test(cleanUser)) {
    throw new Error("Tên đăng nhập / Email phải dài 3–50 ký tự (chữ không dấu, số, @, ., _, -).");
  }
  if (cleanAnswer.length < 2) {
    throw new Error("Vui lòng nhập từ khóa bảo mật (tối thiểu 2 ký tự) để dùng khi quên mật khẩu.");
  }

  const users = loadUsersRaw();
  if (users.some(u => u.username === cleanUser)) {
    throw new Error("Tài khoản / Email này đã được đăng ký. Vui lòng đăng nhập.");
  }

  const now = Date.now();
  const newUser = {
    id: `usr-${now}-${Math.random().toString(36).slice(2, 6)}`,
    username: cleanUser,
    displayName: cleanDisplay,
    provider: "local",
    passwordHash: hashWithSalt(password),
    securityQuestion: String(securityQuestion || SECURITY_QUESTIONS[0]).trim(),
    securityAnswerHash: hashWithSalt(cleanAnswer),
    createdAt: now,
    updatedAt: now
  };

  saveUsersRaw([newUser, ...users]);
  persistSession(newUser, remember);
  return sanitizePublicUser(newUser);
}

export async function loginUser({ username, password, remember = true }) {
  const cleanUser = normalizeUsername(username);
  if (!cleanUser || !password) {
    throw new Error("Vui lòng nhập đầy đủ Email / tài khoản và mật khẩu.");
  }

  const fb = getFirebaseServices();
  if (fb) {
    try {
      await setPersistence(fb.auth, remember ? browserLocalPersistence : browserSessionPersistence);
      const cred = await signInWithEmailAndPassword(fb.auth, cleanUser, password);
      let displayName = cred.user.displayName || cleanUser.split("@")[0];
      let cloudProgress = null;
      try {
        const snap = await getDoc(doc(fb.db, "users", cred.user.uid));
        if (snap.exists()) {
          if (snap.data()?.displayName) {
            displayName = snap.data().displayName;
          }
          cloudProgress = snap.data()?.progress || null;
        }
        await setDoc(
          doc(fb.db, "users", cred.user.uid),
          { lastLoginAt: new Date().toISOString() },
          { merge: true }
        );
      } catch {
        // Ignore offline Firestore read/write warnings
      }
      const publicUser = sanitizePublicUser({
        id: cred.user.uid,
        username: cred.user.email || cleanUser,
        email: cred.user.email || cleanUser,
        displayName,
        provider: "firebase"
      });
      persistSession(publicUser, remember);
      syncUserProgressOnAuth(displayName, cloudProgress);
      return publicUser;
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }

  const users = loadUsersRaw();
  const matched = users.find(u => u.username === cleanUser);
  if (!matched || !verifyHash(password, matched.passwordHash)) {
    throw new Error("Sai tên đăng nhập hoặc mật khẩu.");
  }

  persistSession(matched, remember);
  return sanitizePublicUser(matched);
}

export async function logoutUser() {
  const ss = getSessionStorageSafe();
  const ls = getLocalStorageSafe();
  if (ss) ss.removeItem(SESSION_STORAGE_KEY);
  if (ls) ls.removeItem(SESSION_STORAGE_KEY);
  const fb = getFirebaseServices();
  if (fb) {
    try {
      await signOut(fb.auth);
    } catch {
      // Ignore Firebase signOut offline error
    }
  }
}

export async function sendFirebasePasswordReset(email) {
  const cleanEmail = normalizeUsername(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Vui lòng nhập đúng Email đã đăng ký (VD: ten@gmail.com).");
  }
  const fb = getFirebaseServices();
  if (!fb) {
    throw new Error("Chưa cấu hình Firebase.");
  }
  try {
    await sendPasswordResetEmail(fb.auth, cleanEmail);
    return { sent: true, email: cleanEmail };
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export function getAccountRecoveryQuestion(username) {
  const cleanUser = normalizeUsername(username);
  if (!cleanUser) {
    throw new Error("Vui lòng nhập tên đăng nhập hoặc email cần khôi phục.");
  }
  const matched = loadUsersRaw().find(u => u.username === cleanUser);
  if (!matched) {
    throw new Error("Không tìm thấy tài khoản này trên thiết bị.");
  }
  return {
    username: matched.username,
    displayName: matched.displayName,
    securityQuestion: matched.securityQuestion || SECURITY_QUESTIONS[0]
  };
}

export function resetPasswordWithRecovery({
  username,
  securityAnswer,
  newPassword,
  confirmPassword,
  autoLogin = true,
  remember = true
}) {
  const cleanUser = normalizeUsername(username);
  const cleanAnswer = String(securityAnswer || "").trim().toLowerCase();
  if (!cleanUser || !cleanAnswer) {
    throw new Error("Vui lòng nhập tài khoản và câu trả lời bảo mật.");
  }

  const users = loadUsersRaw();
  const idx = users.findIndex(u => u.username === cleanUser);
  if (idx < 0) {
    throw new Error("Không tìm thấy tài khoản cần khôi phục.");
  }

  if (!verifyHash(cleanAnswer, users[idx].securityAnswerHash)) {
    throw new Error("Câu trả lời bảo mật không chính xác.");
  }

  validatePassword(newPassword, confirmPassword);
  const updatedUser = {
    ...users[idx],
    passwordHash: hashWithSalt(newPassword),
    updatedAt: Date.now()
  };
  const nextUsers = users.map((u, i) => (i === idx ? updatedUser : u));
  saveUsersRaw(nextUsers);

  if (autoLogin) {
    persistSession(updatedUser, remember);
  }
  return sanitizePublicUser(updatedUser);
}

export async function changePassword({ currentPassword, newPassword, confirmPassword }) {
  const current = getCurrentUser();
  if (!current || current.isOfflineMode) {
    throw new Error("Vui lòng đăng nhập tài khoản để đổi mật khẩu.");
  }
  if (!currentPassword) {
    throw new Error("Vui lòng nhập mật khẩu hiện tại.");
  }

  validatePassword(newPassword, confirmPassword);
  if (currentPassword === newPassword) {
    throw new Error("Mật khẩu mới phải khác mật khẩu hiện tại.");
  }

  const fb = getFirebaseServices();
  if (fb && fb.auth.currentUser && current.provider === "firebase") {
    try {
      const cred = EmailAuthProvider.credential(fb.auth.currentUser.email, currentPassword);
      await reauthenticateWithCredential(fb.auth.currentUser, cred);
      await updatePassword(fb.auth.currentUser, newPassword);
      return current;
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }

  const users = loadUsersRaw();
  const idx = users.findIndex(u => u.id === current.id);
  if (idx < 0 || !verifyHash(currentPassword, users[idx].passwordHash)) {
    throw new Error("Mật khẩu hiện tại không đúng.");
  }

  const updatedUser = {
    ...users[idx],
    passwordHash: hashWithSalt(newPassword),
    updatedAt: Date.now()
  };
  const nextUsers = users.map((u, i) => (i === idx ? updatedUser : u));
  saveUsersRaw(nextUsers);
  return sanitizePublicUser(updatedUser);
}
