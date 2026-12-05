// CHINESE AI TALK – 智能中文口语
// Main Application Entry & State Coordinator

import React, { useState, useEffect } from "react";
import { 
  Home, Mic, Award, BookOpen, MessageSquare, 
  Settings as SettingsIcon, Sun, Moon, Layers, LogOut
} from "lucide-react";

// Views & Components
import AuthView from "./components/auth/AuthView.jsx";
import DashboardView from "./components/dashboard/DashboardView.jsx";
import VoiceChatRoom from "./components/chat/VoiceChatRoom.jsx";
import PronunciationAssessmentView from "./components/assessment/PronunciationAssessmentView.jsx";
import DedicatedPracticeView from "./components/practice/DedicatedPracticeView.jsx";
import PersonasScenariosView from "./components/chat/PersonasScenariosView.jsx";
import SmartDictionaryModal from "./components/dictionary/SmartDictionaryModal.jsx";
import SettingsView from "./components/settings/SettingsView.jsx";

// Data & Services
import { AI_PERSONAS, AI_VOICE_PROFILES, getVoiceForPersona } from "./data/scenariosData.js";
import { DEFAULT_GEMINI_MODEL } from "./services/aiService.js";
import { getCurrentUser, logoutUser, subscribeFirebaseAuth } from "./services/authService.js";
import { activateSavedSession } from "./services/chatHistoryService.js";
import { progressService } from "./services/progressService.js";

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [activeTab, setActiveTab] = useState("home"); // home | chat | assessment | practice | scenarios | dictionary | settings
  const [currentPersona, setCurrentPersona] = useState(AI_PERSONAS[0]);
  const [scenario, setScenario] = useState(null);
  const [chatRestoreNonce, setChatRestoreNonce] = useState(0);
  const [assessmentTargetSentence, setAssessmentTargetSentence] = useState("你好，我想学习中文。");
  const [lookupWord, setLookupWord] = useState(null);
  const [isDictionaryModalOpen, setIsDictionaryModalOpen] = useState(false);

  // Settings State with LocalStorage persistence
  const [settings, setSettings] = useState(() => {
    const authUser = getCurrentUser();
    const defaults = {
      userName: authUser?.displayName || "Học Viên",
      showPinyin: true,
      showVietnamese: true,
      fontSize: "medium",
      speechRate: 1.0,
      volume: 100,
      hskLevel: "HSK 2",
      voiceId: AI_VOICE_PROFILES[0].id,
      apiKey: "",
      apiProvider: "gemini",
      geminiModel: DEFAULT_GEMINI_MODEL,
      errorCorrectionMode: "detailed",
      theme: "dark"
    };
    try {
      const saved = localStorage.getItem("chinese_ai_settings");
      const merged = saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
      if (authUser?.displayName) {
        merged.userName = authUser.displayName;
      }
      return merged;
    } catch {
      return defaults;
    }
  });

  const [currentVoice, setCurrentVoice] = useState(() => {
    const found = AI_VOICE_PROFILES.find(v => v.id === settings?.voiceId);
    return found || getVoiceForPersona(AI_PERSONAS[0]);
  });
  const [themeMode, setThemeMode] = useState(settings?.theme || "dark");

  // Keep Firebase Auth state synced if enabled
  useEffect(() => {
    return subscribeFirebaseAuth((fbUser) => {
      if (fbUser) setCurrentUser(fbUser);
    });
  }, []);

  // Keep progressService synchronized with active learner name
  useEffect(() => {
    progressService.setLearner(settings?.userName || "Học Viên");
  }, [settings?.userName]);

  // Sync theme with body class and mobile browser status bar color
  useEffect(() => {
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMode === "light") {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#ffffff");
    } else {
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
      if (themeColorMeta) themeColorMeta.setAttribute("content", "#0d0e17");
    }
  }, [themeMode]);

  // Save settings update & keep per-learner profile synchronized
  const handleUpdateSettings = (newSettings) => {
    const normalized = {
      ...newSettings,
      userName: (newSettings?.userName || "").trim() || "Học Viên"
    };
    progressService.setLearner(normalized.userName);
    if (normalized.userName.toLowerCase() !== "học viên") {
      progressService.saveLearnerProfile({
        userName: normalized.userName,
        hskLevel: normalized.hskLevel,
        voiceId: normalized.voiceId || currentVoice.id
      });
    }
    setSettings(normalized);
    localStorage.setItem("chinese_ai_settings", JSON.stringify(normalized));
  };

  const handleSelectVoiceProfile = (voice) => {
    setCurrentVoice(voice);
    handleUpdateSettings({ ...settings, voiceId: voice.id });
  };

  const handleToggleTheme = (mode) => {
    setThemeMode(mode);
    handleUpdateSettings({ ...settings, theme: mode });
  };

  // Quick word lookup from any text
  const handleWordLookup = (token) => {
    setLookupWord(token);
    setIsDictionaryModalOpen(true);
  };

  // Launch assessment with sentence
  const handleLaunchAssessment = (sentence) => {
    setAssessmentTargetSentence(sentence);
    setActiveTab("assessment");
  };

  // Start scenario from library
  const handleStartScenario = (scenario) => {
    setScenario(scenario);
    if (scenario.personaId) {
      const p = AI_PERSONAS.find(x => x.id === scenario.personaId);
      if (p) {
        setCurrentPersona(p);
        setCurrentVoice(getVoiceForPersona(p));
      }
    }
    setActiveTab("chat");
  };

  const handleSelectPersona = (persona) => {
    setScenario(null);
    setCurrentPersona(persona);
    setCurrentVoice(getVoiceForPersona(persona));
    setActiveTab("chat");
  };

  const handleAuthenticated = (user) => {
    if (!user) return;
    setCurrentUser(user);
    handleUpdateSettings({
      ...settings,
      userName: user.displayName || user.username || "Học Viên"
    });
    setActiveTab("home");
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setActiveTab("home");
  };

  const handleResumeChatSession = (savedSession) => {
    if (!savedSession) return;
    activateSavedSession(settings?.userName || "Học Viên", savedSession);
    const matchedPersona = AI_PERSONAS.find(x => x.id === savedSession.personaId) || currentPersona;
    const matchedScenario = savedSession.scenarioId
      ? { id: savedSession.scenarioId, title: savedSession.scenarioTitle || "" }
      : null;
    setScenario(matchedScenario);
    setCurrentPersona(matchedPersona);
    setChatRestoreNonce(n => n + 1);
    setActiveTab("chat");
  };

  if (!currentUser) {
    return (
      <AuthView
        onAuthenticated={handleAuthenticated}
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className={`h-[100dvh] flex flex-col overflow-hidden transition-colors duration-300 ${
      themeMode === "light" ? "bg-slate-50 text-slate-900" : "bg-[#09090d] text-slate-100"
    }`}>
      {/* Fixed Opaque Top Navigation Bar (Safe-area aware for iPhone notch / Dynamic Island) */}
      <header
        className={`shrink-0 relative z-40 border-b px-3 sm:px-4 pb-2.5 sm:pb-3 flex items-center justify-between gap-2 ${
          themeMode === "light"
            ? "bg-white border-slate-200 shadow-sm"
            : "bg-[#0d0e17] border-white/10 shadow-lg shadow-black/40"
        }`}
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 0.6rem)" }}
      >
        <div className="flex items-center min-w-0">
          <button 
            onClick={() => setActiveTab("home")}
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 active:scale-95 transition-transform"
          >
            <img 
              src="/app-icon.webp?v=2" 
              alt="Chinese AI Talk Robot" 
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl shadow-lg shadow-purple-500/30 object-cover border border-purple-500/30 shrink-0"
            />
            <div className="text-left min-w-0">
              <div className="font-extrabold text-[13px] sm:text-base tracking-tight flex items-center gap-1.5">
                <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent whitespace-nowrap">
                  CHINESE AI TALK
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 hidden md:inline whitespace-nowrap">
                  智能中文口语
                </span>
              </div>
              <div className="hidden sm:block text-[10px] text-slate-400 truncate">
                Giáo Viên Tiếng Trung Cá Nhân AI 24/7
              </div>
            </div>
          </button>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1.5 text-xs font-semibold">
          {[
            { id: "home", label: "Trang Chủ", icon: Home },
            { id: "chat", label: "Hội Thoại AI", icon: Mic },
            { id: "assessment", label: "Chấm Điểm Phát Âm", icon: Award },
            { id: "practice", label: "Luyện Âm & Thanh Điệu", icon: Layers },
            { id: "scenarios", label: "Chủ Đề & Nhân Vật", icon: MessageSquare },
            { id: "dictionary", label: "Từ Điển", icon: BookOpen },
            { id: "settings", label: "Cài Đặt", icon: SettingsIcon }
          ].map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                  isActive 
                    ? "bg-purple-600 text-white shadow-md shadow-purple-600/30" 
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Header Right Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Quick Settings Button */}
          <button
            onClick={() => setActiveTab("settings")}
            className={`p-1.5 sm:p-2 rounded-xl glass-pill hover:bg-white/10 transition-colors ${
              activeTab === "settings" ? "bg-purple-600 text-white" : "text-slate-300 hover:text-white"
            }`}
            title="Cài đặt hệ thống"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>

          {/* Theme Quick Toggle */}
          <button
            onClick={() => handleToggleTheme(themeMode === "dark" ? "light" : "dark")}
            className="p-1.5 sm:p-2 rounded-xl glass-pill hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            title={themeMode === "dark" ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
          >
            {themeMode === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-purple-400" />
            )}
          </button>

          {/* Active Learner Badge (click opens Settings to rename or switch user) */}
          <button
            onClick={() => setActiveTab("settings")}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-full glass-pill hover:bg-white/10 text-[11px] sm:text-xs font-semibold text-purple-300 border border-purple-500/20 max-w-[78px] sm:max-w-[140px]"
            title="Đổi tên người học trong Cài Đặt"
          >
            <span className="truncate">{settings?.userName || "Học Viên"}</span>
          </button>

          {/* Current Persona Badge (quick click opens chat) */}
          <button
            onClick={() => setActiveTab("chat")}
            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-full glass-pill hover:bg-white/10 text-xs font-semibold"
          >
            <span className="text-base">{currentPersona.avatar}</span>
            <span className="hidden sm:inline text-slate-200">{currentPersona.name.split(" ")[0]}</span>
          </button>

          {/* Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            className="p-1.5 sm:p-2 rounded-xl glass-pill hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 transition-colors"
            title="Đăng xuất tài khoản"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Independent Scrollable Main Content Area (strictly bounded below fixed header) */}
      <main
        className={`flex-1 min-h-0 overflow-x-hidden ${
          activeTab === "chat" ? "overflow-hidden" : "overflow-y-auto overscroll-y-contain"
        }`}
        style={{
          paddingBottom: activeTab === "chat" ? undefined : "calc(5.75rem + env(safe-area-inset-bottom, 0px))"
        }}
      >
        {activeTab === "home" && (
          <DashboardView
            userName={settings?.userName || "Học Viên"}
            hskLevel={settings?.hskLevel || "HSK 2"}
            onSelectHskLevel={(lvl) => handleUpdateSettings({ ...settings, hskLevel: lvl })}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === "chat" && (
          <VoiceChatRoom
            key={`${currentPersona.id}:${scenario?.id ?? ""}:${settings?.userName || "Học Viên"}:${chatRestoreNonce}`}
            scenario={scenario}
            userName={settings?.userName || "Học Viên"}
            currentPersona={currentPersona}
            allPersonas={AI_PERSONAS}
            onSelectPersona={handleSelectPersona}
            hskLevel={settings?.hskLevel || "HSK 2"}
            onSelectHskLevel={(lvl) => handleUpdateSettings({ ...settings, hskLevel: lvl })}
            settings={settings}
            onOpenPronunciationDrill={handleLaunchAssessment}
            onResumeSavedSession={handleResumeChatSession}
            onWordLookup={handleWordLookup}
          />
        )}

        {activeTab === "assessment" && (
          <PronunciationAssessmentView
            initialSentence={assessmentTargetSentence}
            onWordLookup={handleWordLookup}
          />
        )}

        {activeTab === "practice" && (
          <DedicatedPracticeView
            onSelectForAssessment={handleLaunchAssessment}
          />
        )}

        {activeTab === "scenarios" && (
          <PersonasScenariosView
            currentPersona={currentPersona}
            onSelectPersona={handleSelectPersona}
            onStartScenario={handleStartScenario}
            currentHskLevel={settings?.hskLevel || "HSK 2"}
            onSelectHskLevel={(lvl) => handleUpdateSettings({ ...settings, hskLevel: lvl })}
          />
        )}

        {activeTab === "dictionary" && (
          <SmartDictionaryModal
            isStandaloneView={true}
            selectedWord={lookupWord}
          />
        )}

        {activeTab === "settings" && (
          <SettingsView
            currentUser={currentUser}
            onLogout={handleLogout}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            currentVoice={currentVoice}
            allVoices={AI_VOICE_PROFILES}
            onSelectVoice={handleSelectVoiceProfile}
            themeMode={themeMode}
            onToggleTheme={handleToggleTheme}
          />
        )}
      </main>

      {/* Mobile & Tablet Bottom Navigation Bar (Dock) */}
      <div
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t px-2 pt-2 flex items-center justify-around shadow-2xl backdrop-blur-md ${
          themeMode === "light" ? "bg-white/95 border-slate-200" : "bg-[#0d0e17]/95 border-white/10"
        }`}
        style={{ paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {[
          { id: "home", label: "Trang Chủ", icon: Home },
          { id: "scenarios", label: "Chủ Đề", icon: MessageSquare },
          { id: "chat", label: "AI", icon: Mic, isCenter: true },
          { id: "assessment", label: "Chấm Điểm", icon: Award },
          { id: "practice", label: "Luyện Âm", icon: Layers }
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          if (item.isCenter) {
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="relative -top-4 flex flex-col items-center group active:scale-90 transition-transform"
              >
                <div className={`p-4 rounded-full shadow-2xl transition-all ${
                  isActive
                    ? "bg-gradient-to-tr from-purple-600 to-blue-500 text-white mic-active-ring scale-110"
                    : "bg-purple-600 text-white shadow-purple-600/40"
                }`}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-bold mt-1 text-purple-300">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center py-1 px-2.5 rounded-xl transition-all active:scale-95 ${
                isActive ? "text-purple-400 font-bold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Global Interactive Dictionary Modal on Word Click */}
      <SmartDictionaryModal
        isOpen={isDictionaryModalOpen}
        selectedWord={lookupWord}
        onClose={() => setIsDictionaryModalOpen(false)}
      />
    </div>
  );
}
