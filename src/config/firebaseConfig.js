// Google Firebase Authentication & Cloud Firestore Configuration
// Cách lấy cấu hình: xem file FIREBASE_SETUP_GUIDE.md ở thư mục gốc dự án.
// Có thể điền trực tiếp vào FIREBASE_STATIC_CONFIG bên dưới HOẶC đặt biến môi trường VITE_FIREBASE_* trên Vercel / GitHub Secrets.

import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const FIREBASE_STATIC_CONFIG = {
  apiKey: "AIzaSyDsbqdhfKayy2UEVKv5rdwgvNCZs7w3_Ts",
  authDomain: "ai-talk-911af.firebaseapp.com",
  projectId: "ai-talk-911af",
  storageBucket: "ai-talk-911af.firebasestorage.app",
  messagingSenderId: "862834163876",
  appId: "1:862834163876:web:cf28efaa358b4056efe631"
};

function readEnv(key) {
  try {
    return typeof import.meta !== "undefined" && import.meta.env ? String(import.meta.env[key] || "").trim() : "";
  } catch {
    return "";
  }
}

export function getFirebaseConfig() {
  return {
    apiKey: readEnv("VITE_FIREBASE_API_KEY") || FIREBASE_STATIC_CONFIG.apiKey,
    authDomain: readEnv("VITE_FIREBASE_AUTH_DOMAIN") || FIREBASE_STATIC_CONFIG.authDomain,
    projectId: readEnv("VITE_FIREBASE_PROJECT_ID") || FIREBASE_STATIC_CONFIG.projectId,
    storageBucket: readEnv("VITE_FIREBASE_STORAGE_BUCKET") || FIREBASE_STATIC_CONFIG.storageBucket,
    messagingSenderId: readEnv("VITE_FIREBASE_MESSAGING_SENDER_ID") || FIREBASE_STATIC_CONFIG.messagingSenderId,
    appId: readEnv("VITE_FIREBASE_APP_ID") || FIREBASE_STATIC_CONFIG.appId
  };
}

export function isFirebaseConfigured() {
  const cfg = getFirebaseConfig();
  const valid = (v) => Boolean(v && !v.startsWith("YOUR_") && !v.includes("xxx"));
  return valid(cfg.apiKey) && valid(cfg.authDomain) && valid(cfg.projectId) && valid(cfg.appId);
}

let cachedServices = null;

export function getFirebaseServices() {
  if (!isFirebaseConfigured()) return null;
  if (cachedServices) return cachedServices;

  const cfg = getFirebaseConfig();
  const app = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
  const auth = getAuth(app);
  const db = getFirestore(app);
  cachedServices = { app, auth, db };
  return cachedServices;
}
