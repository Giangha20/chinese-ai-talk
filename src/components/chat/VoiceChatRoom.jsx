// Voice & Text AI Conversation Room Component
// Unified Text Input & Glowing Voice Orb, 12 Neural Voices, 100% accurate Pinyin, Mobile-dock safe

import React, { useState, useEffect, useRef } from "react";
import { 
  Mic, Square, Pause, RefreshCw, Send, 
  Sparkles, AlertCircle, Volume2, ChevronDown, 
  CheckCircle2, User, Gauge, History, Save,
  Trash2, Download, Copy, Check, Search
} from "lucide-react";
import AiOrb from "../audio/AiOrb.jsx";
import TripleLineSubtitle from "./TripleLineSubtitle.jsx";
import { speechService } from "../../services/speechService.js";
import { sendChatMessage, DEFAULT_GEMINI_MODEL } from "../../services/aiService.js";
import { convertToPinyin } from "../../services/pinyinService.js";
import { progressService } from "../../services/progressService.js";
import {
  createChatSessionId,
  loadActiveConversation,
  saveConversationTurn,
  saveConversationSnapshot,
  startFreshActiveThread,
  activateSavedSession,
  listSavedSessions,
  deleteSavedSession,
  clearLearnerChatHistory,
  formatConversationTranscript
} from "../../services/chatHistoryService.js";

let chatIdSeq = 0;
function nextChatId(prefix) {
  chatIdSeq += 1;
  return `${prefix}-${chatIdSeq}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function buildGreetingMessage(persona, learner, scenario = null) {
  if (!persona) return null;
  if (scenario?.openingPrompt?.zh) {
    return {
      id: nextChatId("init"),
      role: "assistant",
      zh: scenario.openingPrompt.zh,
      pinyin: scenario.openingPrompt.pinyin || convertToPinyin(scenario.openingPrompt.zh),
      vi: scenario.openingPrompt.vi || "",
      timestamp: nowTimeLabel()
    };
  }
  const base = persona.greetings;
  const clean = (learner || "").trim();
  const hasCustom = clean && clean.toLowerCase() !== "học viên";
  const zh = hasCustom ? `${clean}你好！${base.zh}` : base.zh;
  const vi = hasCustom ? `Chào ${clean}! ${base.vi}` : base.vi;
  return {
    id: nextChatId("init"),
    role: "assistant",
    zh,
    pinyin: convertToPinyin(zh),
    vi,
    timestamp: nowTimeLabel()
  };
}

export default function VoiceChatRoom({
  scenario: _scenario = null,
  userName = "Học Viên",
  currentPersona,
  allPersonas,
  onSelectPersona,
  currentVoice,
  allVoices,
  onSelectVoice,
  hskLevel,
  onSelectHskLevel,
  settings,
  onOpenPronunciationDrill,
  onOpenSettings,
  onResumeSavedSession,
  onWordLookup
}) {
  const [orbState, setOrbState] = useState("idle"); // "idle" | "listening" | "thinking" | "speaking"
  const [sessionId, setSessionId] = useState(() => {
    const restored = loadActiveConversation(userName, currentPersona?.id, _scenario?.id || "");
    return restored?.sessionId || createChatSessionId();
  });
  const [messages, setMessages] = useState(() => {
    const restored = loadActiveConversation(userName, currentPersona?.id, _scenario?.id || "");
    if (restored?.messages?.length) return restored.messages;
    const initMsg = buildGreetingMessage(currentPersona, userName, _scenario);
    return initMsg ? [initMsg] : [];
  });
  const [savedSessions, setSavedSessions] = useState(() => listSavedSessions(userName));
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [saveFeedback, setSaveFeedback] = useState("");
  const [copiedSessionId, setCopiedSessionId] = useState("");
  const [currentInterim, setCurrentInterim] = useState("");
  const [highlightCue, setHighlightCue] = useState(null);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [inputText, setInputText] = useState("");
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showPersonaModal, setShowPersonaModal] = useState(false);
  const [showHskMenu, setShowHskMenu] = useState(false);
  const [lastErrorCorrection, setLastErrorCorrection] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const [voiceGenderFilter, setVoiceGenderFilter] = useState("all");
  const [isContinuousMode, setIsContinuousMode] = useState(true);
  const [currentPlayingMsgId, setCurrentPlayingMsgId] = useState(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [micNotice, setMicNotice] = useState("");

  const isContinuousActiveRef = useRef(false);
  const continuousTimerRef = useRef(null);
  const chatScrollRef = useRef(null);
  const prefetchedGreetingRef = useRef("");
  const textInputRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (continuousTimerRef.current) clearTimeout(continuousTimerRef.current);
      speechService.stopSpeaking();
      speechService.stopListening();
    };
  }, []);

  // Detect mobile width
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Warm /api/tts HTTP & server cache non-blockingly for instant greeting playback
  useEffect(() => {
    const first = messages[0];
    if (!first || first.role !== "assistant" || !first.zh) return;
    const key = `${first.zh}|${currentVoice?.neuralVoiceId || currentVoice?.id || ""}|${speechRate}`;
    if (prefetchedGreetingRef.current === key) return;
    prefetchedGreetingRef.current = key;
    speechService.prefetch({
      text: first.zh,
      voiceProfile: currentVoice,
      rate: speechRate
    });
  }, [messages, currentVoice, speechRate]);

  // Auto-scroll on new message
  useEffect(() => {
    requestAnimationFrame(() => {
      if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
      }
    });
  }, [messages, currentInterim, lastErrorCorrection]);

  // Start Continuous Voice Listening (Microphone)
  const startContinuousListening = () => {
    if (continuousTimerRef.current) clearTimeout(continuousTimerRef.current);
    speechService.stopSpeaking();
    setOrbState("listening");
    setCurrentInterim("");

    speechService.startListening({
      lang: "zh-CN",
      onResult: ({ interim, final }) => {
        setCurrentInterim(interim || final);
        if (final) {
          handleUserSubmitted(final, true);
        }
      },
      onError: (err) => {
        console.warn("STT Continuous Error:", err);
        setOrbState("idle");
        const msg = String(err?.message || err?.error || "");
        if (msg.includes("không hỗ trợ") || msg.includes("not-allowed") || msg.includes("network")) {
          setMicNotice(
            "Trên app iOS offline, hãy chạm ô nhập bên dưới rồi bấm biểu tượng 🎙️ trên bàn phím iPhone để nói hoặc gõ trực tiếp nhé!"
          );
          setTimeout(() => textInputRef.current?.focus(), 80);
        }
      },
      onEnd: () => {
        if (orbState === "listening") {
          setOrbState("idle");
        }
      }
    });
  };

  // Handle Play AI Speech with current Neural Voice & Synchronized Callbacks
  const playSpeech = (text, callbacks = {}) => {
    if (continuousTimerRef.current) clearTimeout(continuousTimerRef.current);
    setAudioBlocked(false);

    speechService.speak({
      text,
      voiceProfile: currentVoice,
      rate: speechRate,
      volume: (settings?.volume || 100) / 100,
      onStart: () => {
        setAudioBlocked(false);
        setOrbState("speaking");
        setHighlightCue({ activeStart: -1, activeEnd: -1, spokenUntil: -1 });
        if (callbacks.onStart) callbacks.onStart();
      },
      onAudioBlocked: () => {
        setAudioBlocked(true);
      },
      onBoundary: (cue) => {
        if (cue === null || cue === -1) {
          setHighlightCue(null);
        } else if (typeof cue === "number") {
          setHighlightCue({ activeStart: cue, activeEnd: cue, spokenUntil: cue });
        } else {
          setHighlightCue(cue);
        }
      },
      onEnd: () => {
        setHighlightCue(null);
        setCurrentPlayingMsgId(null);
        if (callbacks.onEnd) {
          callbacks.onEnd();
        }

        // Continuous 2-way conversation: Auto-listen quickly after AI stops speaking (200ms pause)
        if (isContinuousMode && isContinuousActiveRef.current) {
          setOrbState("idle");
          continuousTimerRef.current = setTimeout(() => {
            if (isContinuousActiveRef.current) {
              startContinuousListening();
            }
          }, 200);
        } else {
          setOrbState("idle");
        }
      },
      onError: () => {
        setOrbState("idle");
        setHighlightCue(null);
        setCurrentPlayingMsgId(null);
        if (callbacks.onStart) callbacks.onStart();
      }
    });
  };

  // Shared replay helper for message cards & bottom bar button
  const handleReplayMessage = (msg) => {
    if (!msg) return;
    speechService.unlockAudio();
    setAudioBlocked(false);
    setCurrentPlayingMsgId(msg.id);
    playSpeech(msg.zh, {
      onEnd: () => {
        setCurrentPlayingMsgId(null);
        setHighlightCue(null);
      }
    });
  };

  // Toggle Microphone (Supports Voice Interruption & Continuous Hands-free Mode)
  const handleToggleMic = () => {
    // Critical on iOS Safari / Android Chrome: unlock speaker audio synchronously on mic tap!
    speechService.unlockAudio();
    setAudioBlocked(false);
    if (continuousTimerRef.current) clearTimeout(continuousTimerRef.current);

    // 1. If AI is speaking -> Tap mic to immediately INTERRUPT AI and start speaking!
    if (orbState === "speaking") {
      speechService.stopSpeaking();
      setHighlightCue(null);
      setCurrentPlayingMsgId(null);
      isContinuousActiveRef.current = true;
      startContinuousListening();
      return;
    }

    // 2. If listening -> Tap mic to pause
    if (orbState === "listening") {
      isContinuousActiveRef.current = false;
      speechService.stopListening();
      setOrbState("idle");
      return;
    }

    // 3. Start voice conversation
    isContinuousActiveRef.current = true;
    startContinuousListening();
  };

  const persistConversation = (nextMessages, targetSessionId = sessionId) => {
    const savedId = saveConversationTurn({
      userName,
      sessionId: targetSessionId,
      persona: currentPersona,
      scenario: _scenario,
      hskLevel,
      messages: nextMessages
    });
    if (savedId && savedId !== targetSessionId) {
      setSessionId(savedId);
    }
    setSavedSessions(listSavedSessions(userName));
  };

  // Submit User Message (either from Voice STT or Text Input)
  const handleUserSubmitted = async (userText, fromVoice = false) => {
    if (!userText || !userText.trim()) return;

    if (fromVoice) {
      isContinuousActiveRef.current = true;
    }

    speechService.stopListening();
    setOrbState("thinking");
    setCurrentInterim("");
    setInputText("");

    const userPinyin = convertToPinyin(userText.trim());
    const newMsg = {
      id: nextChatId("msg"),
      role: "user",
      zh: userText.trim(),
      pinyin: userPinyin,
      vi: "(Tin nhắn người học)",
      timestamp: nowTimeLabel()
    };

    const messagesWithUser = [...messages, newMsg];
    setMessages(messagesWithUser);
    persistConversation(messagesWithUser, sessionId);

    try {
      const response = await sendChatMessage({
        message: userText.trim(),
        history: messages,
        persona: currentPersona,
        hskLevel: hskLevel || "HSK 2",
        userName: userName || "Học Viên",
        apiKey: settings?.apiKey || "",
        apiProvider: settings?.apiProvider || "gemini",
        geminiModel: settings?.geminiModel || DEFAULT_GEMINI_MODEL,
        errorCorrectionMode: settings?.errorCorrectionMode || "detailed"
      });

      const aiMsg = {
        id: nextChatId("ai"),
        role: "assistant",
        zh: response.zh,
        pinyin: response.pinyin,
        vi: response.vi,
        errorCorrection: response.errorCorrection,
        modelUsed: response.modelUsed || null,
        timestamp: nowTimeLabel()
      };

      const messagesWithAi = [...messagesWithUser, aiMsg];
      persistConversation(messagesWithAi, sessionId);

      // Record real progress session!
      progressService.recordSession({
        minutes: 2,
        score: response.errorCorrection ? 80 : 92,
        type: "voice",
        summary: `Hội thoại với ${currentPersona.name.split(" ")[0]}`
      });

      // Synchronize subtitle appearance with voice playback:
      // The subtitle ONLY renders when the AI's voice actually starts emitting sound!
      let hasRevealed = false;
      const revealSubtitle = () => {
        if (!hasRevealed) {
          hasRevealed = true;
          setMessages(prev => (prev.some(m => m.id === aiMsg.id) ? prev : [...prev, aiMsg]));
          if (response.errorCorrection) {
            setLastErrorCorrection(response.errorCorrection);
          }
          setOrbState("speaking");
        }
      };

      // Wait up to 2800ms before revealing text if browser audio fails unexpectedly;
      // otherwise onStart reveals subtitle strictly at audio onset ms 0.
      const safetyTimer = setTimeout(revealSubtitle, 2800);

      // Play neural TTS with onStart synchronization hook & tracking
      setCurrentPlayingMsgId(aiMsg.id);
      playSpeech(response.zh, {
        onStart: () => {
          clearTimeout(safetyTimer);
          revealSubtitle();
        },
        onEnd: () => {
          setCurrentPlayingMsgId(null);
          setHighlightCue(null);
        }
      });
    } catch (err) {
      console.error("AI Error:", err);
      setOrbState("idle");
    }
  };

  const handleSendText = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    speechService.unlockAudio();
    handleUserSubmitted(inputText.trim(), false);
  };

  const handleSaveConversation = () => {
    const { sessions } = saveConversationSnapshot({
      userName,
      sessionId,
      persona: currentPersona,
      scenario: _scenario,
      hskLevel,
      messages
    });
    setSavedSessions(sessions);
    setSaveFeedback("Đã lưu lịch sử!");
    setTimeout(() => setSaveFeedback(""), 2200);
  };

  const handleOpenSavedSession = (savedSession) => {
    if (!savedSession) return;
    setShowHistoryModal(false);
    const samePersona = savedSession.personaId === currentPersona?.id;
    const sameScenario = (savedSession.scenarioId || "") === (_scenario?.id || "");
    if (samePersona && sameScenario) {
      const restored = activateSavedSession(userName, savedSession);
      setSessionId(restored?.sessionId || savedSession.id);
      setMessages(restored?.messages || savedSession.messages);
      setLastErrorCorrection(null);
      return;
    }
    if (onResumeSavedSession) {
      onResumeSavedSession(savedSession);
    }
  };

  const handleCopySession = async (session) => {
    const text = formatConversationTranscript(session, userName);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSessionId(session.id);
      setTimeout(() => setCopiedSessionId(""), 2000);
    } catch {
      // Fallback ignored on restricted webviews
    }
  };

  const handleDownloadSession = (session) => {
    const text = formatConversationTranscript(session, userName);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chinese-ai-talk-${session.id}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDeleteSession = (id) => {
    const next = deleteSavedSession(userName, id);
    setSavedSessions(next);
  };

  const handleClearAllHistory = () => {
    if (window.confirm("Bạn muốn xóa toàn bộ lịch sử nói chuyện đã lưu của hồ sơ hiện tại?")) {
      clearLearnerChatHistory(userName);
      setSavedSessions([]);
    }
  };

  const handleNewChat = () => {
    speechService.stopSpeaking();
    speechService.stopListening();
    setHighlightCue(null);
    setCurrentPlayingMsgId(null);
    setOrbState("idle");
    setLastErrorCorrection(null);
    if (messages.some(m => m.role === "user")) {
      saveConversationTurn({
        userName,
        sessionId,
        persona: currentPersona,
        scenario: _scenario,
        hskLevel,
        messages
      });
    }
    startFreshActiveThread(userName, currentPersona?.id, _scenario?.id || "");
    const freshSessionId = createChatSessionId();
    const greeting = buildGreetingMessage(currentPersona, userName, _scenario);
    setSessionId(freshSessionId);
    setMessages(greeting ? [greeting] : []);
    setSavedSessions(listSavedSessions(userName));
  };

  const filteredVoices = allVoices.filter(v => {
    if (voiceGenderFilter === "all") return true;
    return v.gender === voiceGenderFilter;
  });

  const latestAiMessage = [...messages].reverse().find(m => m.role === "assistant");

  return (
    <div
      className="flex flex-col h-full min-h-0 max-w-4xl mx-auto px-2 sm:px-4 pt-2 lg:pb-4"
      style={{ paddingBottom: isMobile ? "calc(5.25rem + env(safe-area-inset-bottom, 0px))" : undefined }}
    >
      {/* Top Header Controls: Persona Pill, HSK Level, Voice Switcher & Speed */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pb-2 mb-1.5 border-b border-white/10 shrink-0">
        {/* Persona Selector Pill */}
        <button
          onClick={() => setShowPersonaModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full glass-pill hover:bg-white/10 transition-all text-xs font-semibold shrink-0 active:scale-95 border border-purple-500/25"
        >
          <img src="/app-icon.webp?v=2" alt="AI Robot" className="w-5 h-5 rounded-full object-cover shadow-sm" />
          <span className="text-slate-200">{currentPersona.name.split(" ")[0]}</span>
          <span className="text-purple-300 font-normal hidden sm:inline">({currentPersona.role})</span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </button>

        {/* Interactive HSK Level Selector */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowHskMenu(!showHskMenu)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-[11px] font-bold text-blue-300 transition-all active:scale-95 shadow-sm"
            title="Đổi trình độ học HSK"
          >
            <span>{hskLevel || "HSK 2"}</span>
            <ChevronDown className="w-3 h-3 text-blue-400" />
          </button>

          {showHskMenu && (
            <div className="absolute left-1/2 -translate-x-1/2 mt-2 py-1.5 w-60 sm:w-64 rounded-2xl glass-panel shadow-2xl z-50 text-xs border border-white/15 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1 text-[10px] uppercase font-bold text-slate-400 border-b border-white/10 mb-1">
                Chọn trình độ học HSK (1 – 6)
              </div>
              {[
                { id: "HSK 1", label: "HSK 1", desc: "150 từ - Cơ bản nhất, chào hỏi làm quen" },
                { id: "HSK 2", label: "HSK 2", desc: "300 từ - Đời sống hằng ngày, mua sắm" },
                { id: "HSK 3", label: "HSK 3", desc: "600 từ - Công việc, du lịch, nhà hàng" },
                { id: "HSK 4", label: "HSK 4", desc: "1200 từ - Thảo luận phong phú, văn phòng" },
                { id: "HSK 5", label: "HSK 5", desc: "2500 từ - Đọc báo, tài liệu, thương mại" },
                { id: "HSK 6", label: "HSK 6", desc: "5000+ từ - Lưu loát, tự do diễn đạt sâu sắc" },
                { id: "Bản Xứ", label: "Bản Xứ", desc: "Khẩu ngữ nâng cao, thành ngữ tự nhiên" }
              ].map(lvl => {
                const isSelected = (hskLevel || "HSK 2") === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => {
                      if (onSelectHskLevel) onSelectHskLevel(lvl.id);
                      setShowHskMenu(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-purple-500/20 flex items-start justify-between gap-2 transition-colors ${
                      isSelected ? "bg-purple-500/25 text-purple-200 font-bold" : "text-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px]">{lvl.label}</span>
                        <span>{lvl.id === "Bản Xứ" ? "Bản Xứ" : ""}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">{lvl.desc}</div>
                    </div>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Continuous Hands-Free Call Mode Toggle Pill */}
        <button
          onClick={() => {
            const nextMode = !isContinuousMode;
            setIsContinuousMode(nextMode);
            if (!nextMode) {
              isContinuousActiveRef.current = false;
              if (continuousTimerRef.current) clearTimeout(continuousTimerRef.current);
            }
          }}
          className={`flex items-center gap-1 px-2 py-1.5 rounded-full text-[11px] font-semibold transition-all active:scale-95 border shrink-0 ${
            isContinuousMode
              ? "bg-purple-900/40 border-purple-500/50 text-purple-200 shadow-sm shadow-purple-500/20"
              : "glass-pill border-white/10 text-slate-400 hover:text-white"
          }`}
          title="Bật/Tắt chế độ hội thoại liên tục 2 chiều (AI tự động lắng nghe sau khi nói xong)"
        >
          <span className={`w-2 h-2 rounded-full ${isContinuousMode ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
          <span className="hidden sm:inline">Hội thoại rảnh tay</span>
          <span className="sm:hidden">Rảnh tay</span>
        </button>

        {/* Voice & Speed Pill */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Speed Selector */}
          <div className="relative">
            <button
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full glass-pill hover:bg-white/10 text-xs font-semibold text-slate-300"
              title="Tốc độ đọc"
            >
              <Gauge className="w-3.5 h-3.5 text-purple-400" />
              <span>{speechRate}x</span>
            </button>

            {showSpeedMenu && (
              <div className="absolute right-0 mt-2 py-1 w-24 rounded-xl glass-panel shadow-2xl z-50 text-xs">
                {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(rate => (
                  <button
                    key={rate}
                    onClick={() => {
                      setSpeechRate(rate);
                      setShowSpeedMenu(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 hover:bg-purple-500/20 flex items-center justify-between ${
                      speechRate === rate ? "text-purple-300 font-bold" : "text-slate-300"
                    }`}
                  >
                    <span>{rate}x</span>
                    {speechRate === rate && <CheckCircle2 className="w-3 h-3 text-purple-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Voice Switcher Button */}
          <button
            onClick={() => setShowVoiceModal(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full glass-pill hover:bg-white/10 text-xs font-semibold text-slate-200 active:scale-95"
            title="Đổi giọng đọc AI"
          >
            <Volume2 className="w-3.5 h-3.5 text-blue-400" />
            <span className="truncate max-w-[74px] sm:max-w-none">
              {currentVoice.name.split(" ")[0]} ({currentVoice.gender === "female" ? "Nữ" : "Nam"})
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {/* Active AI Model Pill (click to configure Gemini 3.8 Flash API key) */}
          <button
            type="button"
            onClick={() => onOpenSettings && onOpenSettings()}
            className={`hidden md:flex items-center gap-1 px-2 py-1.5 rounded-full text-[11px] font-semibold border transition-all active:scale-95 ${
              (settings?.apiKey || "").trim()
                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                : "glass-pill border-white/10 text-slate-300 hover:text-white"
            }`}
            title="Cấu hình Gemini 3.8 Flash trong Cài Đặt"
          >
            <Sparkles className="w-3 h-3 text-purple-300" />
            <span>
              {(settings?.apiKey || "").trim()
                ? (settings?.geminiModel || DEFAULT_GEMINI_MODEL).replace("gemini-", "Gemini ").replace("-flash", " Flash")
                : "Gemini 3.8"}
            </span>
          </button>

          {/* Save Conversation Button */}
          <button
            type="button"
            onClick={handleSaveConversation}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 border ${
              saveFeedback
                ? "bg-emerald-600/30 border-emerald-500/50 text-emerald-200"
                : "glass-pill border-white/10 hover:bg-white/10 text-slate-200"
            }`}
            title="Lưu đoạn hội thoại hiện tại vào lịch sử"
          >
            {saveFeedback ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Save className="w-3.5 h-3.5 text-emerald-400" />}
            <span className="hidden sm:inline">{saveFeedback || "Lưu"}</span>
          </button>

          {/* Saved Conversation History Button */}
          <button
            type="button"
            onClick={() => {
              setSavedSessions(listSavedSessions(userName));
              setShowHistoryModal(true);
            }}
            className="flex items-center gap-1 px-2 py-1.5 rounded-full glass-pill hover:bg-white/10 text-xs font-semibold text-slate-200 active:scale-95 border border-white/10"
            title="Xem lại lịch sử các cuộc trò chuyện đã lưu"
          >
            <History className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Lịch sử</span>
            {savedSessions.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-purple-600/80 text-white text-[10px] font-bold leading-tight">
                {savedSessions.length}
              </span>
            )}
          </button>

          {/* New Chat Button */}
          <button
            onClick={handleNewChat}
            className="p-1.5 rounded-full glass-pill hover:bg-white/10 text-slate-300 hover:text-white active:scale-95"
            title="Bắt đầu hội thoại mới"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Center Area: Responsive 3D Orb & Live Status */}
      <div className="flex flex-col items-center justify-center py-0.5 sm:py-2 select-none shrink-0">
        <AiOrb
          state={orbState}
          audioLevel={orbState === "listening" ? 0.6 : orbState === "speaking" ? 0.8 : 0}
          size={isMobile ? 114 : 180}
          onClick={handleToggleMic}
        />

        {/* State Label */}
        <div className="mt-1 text-center">
          {orbState === "listening" && (
            <div className="flex items-center gap-1.5 text-blue-400 text-xs sm:text-sm font-semibold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              AI đang lắng nghe bạn... Hãy nói tiếng Trung
            </div>
          )}
          {orbState === "thinking" && (
            <div className="flex items-center gap-1.5 text-purple-400 text-xs sm:text-sm font-semibold">
              <Sparkles className="w-3.5 h-3.5 animate-spin text-purple-300" />
              AI đang suy nghĩ và chuẩn bị giọng nói...
            </div>
          )}
          {orbState === "speaking" && (
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs sm:text-sm font-semibold">
              <Volume2 className="w-3.5 h-3.5 animate-bounce" />
              AI đang nói ({currentVoice.name.split(" ")[0]}) • Chạm để ngắt lời
            </div>
          )}
          {orbState === "idle" && (
            <div className="text-slate-400 text-[11px] sm:text-xs font-medium">
              {isContinuousMode 
                ? "🎙️ Chế độ rảnh tay đang bật: Chạm quả cầu hoặc micro để trò chuyện liên tục"
                : "Bấm micro hoặc gõ tin nhắn văn bản bên dưới"}
            </div>
          )}
        </div>
      </div>

      {/* Subtitles & Conversation Scroll Area */}
      <div 
        ref={chatScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain space-y-2.5 px-1 py-1 scroll-smooth"
      >
        {currentInterim && (
          <div className="glass-panel rounded-2xl p-3 border border-blue-500/40 text-blue-200 text-xs sm:text-sm animate-pulse flex items-center gap-2">
            <Mic className="w-4 h-4 text-blue-400 animate-spin" />
            <span className="italic">"{currentInterim}..."</span>
          </div>
        )}

        {audioBlocked && latestAiMessage && (
          <div className="mb-2 flex justify-center">
            <button
              type="button"
              onClick={() => handleReplayMessage(latestAiMessage)}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 to-purple-600 text-white text-xs font-bold shadow-lg flex items-center gap-2 active:scale-95 transition-all"
            >
              <Volume2 className="w-4 h-4 animate-bounce" />
              Chạm để bật âm thanh AI nói trên điện thoại
            </button>
          </div>
        )}

        {messages.map((msg) => (
          <TripleLineSubtitle
            key={msg.id}
            zh={msg.zh}
            vi={msg.vi}
            highlightCue={
              msg.id === (currentPlayingMsgId || latestAiMessage?.id) && orbState === "speaking"
                ? highlightCue
                : null
            }
            showPinyin={settings?.showPinyin ?? true}
            showVietnamese={settings?.showVietnamese ?? true}
            fontSize={settings?.fontSize || (isMobile ? "small" : "medium")}
            isUser={msg.role === "user"}
            userLabel={userName && userName.toLowerCase() !== "học viên" ? `${userName}` : "Bạn nói"}
            onWordClick={onWordLookup}
            onReplay={() => handleReplayMessage(msg)}
          />
        ))}

        {/* Live Error Correction Card */}
        {lastErrorCorrection && (
          <div className="rounded-2xl p-3.5 bg-gradient-to-br from-amber-950/60 to-purple-950/60 border border-amber-500/30 text-amber-100 shadow-xl space-y-2">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-1.5">
              <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wide">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                Hướng dẫn sửa lỗi phát âm & ngữ pháp
              </span>
              <button
                onClick={() => setLastErrorCorrection(null)}
                className="text-xs text-amber-400/80 hover:text-white"
              >
                Đóng
              </button>
            </div>

            <div className="text-xs space-y-1">
              <div className="flex items-start gap-1.5">
                <span className="text-rose-400 font-semibold min-w-[65px]">Bạn nói:</span>
                <span className="line-through text-slate-300">{lastErrorCorrection.userSentence}</span>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="text-emerald-400 font-semibold min-w-[65px]">Nói chuẩn:</span>
                <span className="font-bold text-emerald-300 text-sm">{lastErrorCorrection.correctedSentence}</span>
              </div>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed bg-black/20 p-2 rounded-xl border border-white/5">
              💡 <span className="font-semibold text-amber-200">Giải thích:</span> {lastErrorCorrection.explanation}
            </p>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                onClick={() => playSpeech(lastErrorCorrection.correctedSentence)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md active:scale-95 transition-all"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Nghe đọc mẫu chuẩn
              </button>

              <button
                onClick={() => {
                  if (onOpenPronunciationDrill) {
                    onOpenPronunciationDrill(lastErrorCorrection.correctedSentence);
                  }
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-xs font-semibold active:scale-95 transition-all"
              >
                <Mic className="w-3.5 h-3.5" />
                Chấm điểm phát âm
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Unified Permanent Text & Voice Input Bar (Safe clearance above mobile dock) */}
      <div className="pt-2 pb-2 mb-4 lg:mb-0 shrink-0 space-y-1.5">
        {micNotice && (
          <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-[11px] flex items-center justify-between gap-2">
            <span>{micNotice}</span>
            <button type="button" onClick={() => setMicNotice("")} className="text-amber-300 font-bold shrink-0">✕</button>
          </div>
        )}
        <form 
          onSubmit={handleSendText}
          className="flex items-center gap-2 p-1.5 rounded-2xl glass-panel border border-white/15 shadow-2xl focus-within:ring-2 focus-within:ring-purple-500 transition-all"
        >
          {/* Text Input Field */}
          <input
            ref={textInputRef}
            type="text"
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              if (micNotice) setMicNotice("");
            }}
            placeholder="Nhập tiếng Trung hoặc tiếng Việt..."
            className="flex-1 pl-3 pr-2 py-2 bg-transparent text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none"
          />

          {/* Action buttons on right side of input */}
          <div className="flex items-center gap-1.5 pr-1">
            {inputText.trim() ? (
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md active:scale-95 transition-all"
                title="Gửi tin nhắn"
              >
                <Send className="w-4 h-4" />
              </button>
            ) : null}

            {/* Glowing Microphone Button */}
            <button
              type="button"
              onClick={handleToggleMic}
              className={`p-2.5 sm:p-3 rounded-xl transition-all shadow-md active:scale-90 ${
                orbState === "listening"
                  ? "bg-red-600 text-white mic-active-ring"
                  : orbState === "speaking"
                  ? "bg-amber-600 text-white"
                  : "bg-purple-600 hover:bg-purple-500 text-white shadow-purple-600/30"
              }`}
              title={orbState === "listening" ? "Dừng ghi âm" : "Nói bằng micro"}
            >
              {orbState === "listening" ? (
                <Square className="w-4 h-4 fill-white" />
              ) : orbState === "speaking" ? (
                <Pause className="w-4 h-4 fill-white" />
              ) : (
                <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>

            {/* Replay Button */}
            <button
              type="button"
              onClick={() => handleReplayMessage(latestAiMessage)}
              disabled={!latestAiMessage}
              className="p-2.5 rounded-xl glass-pill hover:bg-white/10 text-slate-300 hover:text-white disabled:opacity-40 transition-all"
              title="Nghe lại câu vừa rồi"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* 12 Neural AI Voices Selection Modal */}
      {showVoiceModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="glass-panel w-full max-w-xl rounded-3xl p-4 sm:p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-purple-400" />
                  Thư Viện 12 Giọng Đọc AI Neural Nam & Nữ
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Giọng đọc thần kinh nhân tạo chuẩn xác, ngữ điệu tự nhiên như người bản xứ
                </p>
              </div>
              <button
                onClick={() => setShowVoiceModal(false)}
                className="text-slate-400 hover:text-white text-base p-1.5 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            {/* Gender Filter Tabs */}
            <div className="flex items-center gap-2 mb-3">
              <button
                onClick={() => setVoiceGenderFilter("all")}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                  voiceGenderFilter === "all" ? "bg-purple-600 text-white" : "glass-pill text-slate-400 hover:text-white"
                }`}
              >
                Tất cả (12)
              </button>
              <button
                onClick={() => setVoiceGenderFilter("male")}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 ${
                  voiceGenderFilter === "male" ? "bg-blue-600 text-white" : "glass-pill text-slate-400 hover:text-white"
                }`}
              >
                <span>👨 Giọng Nam (6)</span>
              </button>
              <button
                onClick={() => setVoiceGenderFilter("female")}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 ${
                  voiceGenderFilter === "female" ? "bg-pink-600 text-white" : "glass-pill text-slate-400 hover:text-white"
                }`}
              >
                <span>👩 Giọng Nữ (6)</span>
              </button>
            </div>

            {/* Voices List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {filteredVoices.map((v) => {
                const isSelected = v.id === currentVoice.id;
                return (
                  <div
                    key={v.id}
                    className={`p-3 rounded-2xl border transition-all ${
                      isSelected
                        ? "bg-purple-900/40 border-purple-500/70 shadow-lg"
                        : "glass-pill hover:bg-white/5 border-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base sm:text-lg">{v.gender === "female" ? "👩" : "👨"}</span>
                        <div>
                          <div className="font-bold text-slate-100 text-xs sm:text-sm">{v.name}</div>
                          <div className="text-[10px] text-purple-300/80">{v.age} • Neural AI</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            speechService.unlockAudio();
                            speechService.speak({
                              text: v.previewText,
                              voiceProfile: v,
                              rate: speechRate
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-purple-300 font-semibold flex items-center gap-1 active:scale-95"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe thử
                        </button>
                        <button
                          onClick={() => {
                            onSelectVoice(v);
                            setShowVoiceModal(false);
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all active:scale-95 ${
                            isSelected
                              ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                              : "bg-purple-500/20 text-purple-300 hover:bg-purple-500/30"
                          }`}
                        >
                          {isSelected ? "Đang chọn" : "Dùng giọng này"}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1 mt-1">
                      {v.tags.map((tag, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-slate-400">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <p className="mt-1.5 text-[11px] text-slate-300/80 italic">
                      "{v.previewVi}"
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Persona Selection Modal */}
      {showPersonaModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-4 sm:p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-400" />
                Chọn nhân vật & Giáo viên AI
              </h3>
              <button
                onClick={() => setShowPersonaModal(false)}
                className="text-slate-400 hover:text-white text-base p-1.5 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {allPersonas.map((p) => {
                const isSelected = p.id === currentPersona.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      onSelectPersona(p);
                      setShowPersonaModal(false);
                    }}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-blue-900/40 border-blue-500/60 shadow-lg"
                        : "glass-pill hover:bg-white/5 border-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{p.avatar}</span>
                        <div>
                          <div className="font-semibold text-slate-100 text-xs sm:text-sm">{p.name}</div>
                          <div className="text-[11px] text-blue-300">{p.role} • {p.level}</div>
                        </div>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="w-5 h-5 text-blue-400" />
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                      {p.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Saved AI Conversation History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="glass-panel w-full max-w-2xl rounded-3xl p-4 sm:p-6 shadow-2xl max-h-[86vh] flex flex-col border border-purple-500/25">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                  <History className="w-5 h-5 text-purple-400" />
                  Lịch Sử Nói Chuyện Với AI ({savedSessions.length})
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tự động lưu theo hồ sơ <span className="text-purple-300 font-semibold">{userName}</span> • Bấm "Tiếp tục" để mở lại ngữ cảnh cũ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-white text-base p-1.5 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            {/* Search bar */}
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Tìm theo nội dung tiếng Trung, tiếng Việt hoặc nhân vật..."
                className="w-full pl-9 pr-3 py-2 rounded-xl glass-panel text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {(() => {
                const q = historySearch.trim().toLowerCase();
                const filtered = savedSessions.filter(s => {
                  if (!q) return true;
                  return (
                    (s.title || "").toLowerCase().includes(q) ||
                    (s.personaName || "").toLowerCase().includes(q) ||
                    (s.previewZh || "").toLowerCase().includes(q) ||
                    (s.previewVi || "").toLowerCase().includes(q) ||
                    (s.messages || []).some(m => (m.zh || "").toLowerCase().includes(q) || (m.vi || "").toLowerCase().includes(q))
                  );
                });

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-10 text-xs text-slate-400 space-y-2">
                      <History className="w-8 h-8 text-slate-600 mx-auto" />
                      <div>
                        {savedSessions.length === 0
                          ? "Chưa có cuộc trò chuyện nào được lưu. Hãy nhắn vài câu hoặc bấm nút Lưu ở góc trên!"
                          : "Không tìm thấy cuộc trò chuyện khớp từ khóa."}
                      </div>
                    </div>
                  );
                }

                return filtered.map((s) => {
                  const isCurrent = s.id === sessionId;
                  const timeStr = new Date(s.updatedAt || s.createdAt || Date.now()).toLocaleString("vi-VN", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit"
                  });
                  return (
                    <div
                      key={s.id}
                      className={`p-3 rounded-2xl border transition-all space-y-2 ${
                        isCurrent
                          ? "bg-purple-900/35 border-purple-500/60"
                          : "glass-pill border-white/10 hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl shrink-0">{s.personaAvatar || "🤖"}</span>
                          <div className="min-w-0">
                            <div className="font-bold text-xs sm:text-sm text-slate-100 truncate flex items-center gap-1.5">
                              <span className="truncate">{s.title}</span>
                              {s.savedManually && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
                                  Đã lưu
                                </span>
                              )}
                              {isCurrent && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/30 text-purple-200 shrink-0">
                                  Đang mở
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {s.personaName} • {s.hskLevel} • {s.messageCount} tin nhắn • {timeStr}
                            </div>
                          </div>
                        </div>
                      </div>

                      {s.previewZh && (
                        <div className="text-xs bg-black/25 rounded-xl p-2 border border-white/5 space-y-0.5">
                          <div className="text-slate-200 line-clamp-2">{s.previewZh}</div>
                          {s.previewVi && (
                            <div className="text-[11px] text-slate-400 italic line-clamp-1">{s.previewVi}</div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleCopySession(s)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] text-slate-300 font-semibold flex items-center gap-1"
                        >
                          {copiedSessionId === s.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          {copiedSessionId === s.id ? "Đã chép" : "Sao chép"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSession(s)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] text-slate-300 font-semibold flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          Tải .txt
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(s.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-[11px] text-rose-300 font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          Xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenSavedSession(s)}
                          className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-[11px] text-white font-bold shadow-sm active:scale-95"
                        >
                          Tiếp tục chat
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {savedSessions.length > 0 && (
              <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400">
                  Mẹo: Mỗi lần bấm "Làm mới", đoạn chat cũ vẫn được giữ trong Lịch sử.
                </span>
                <button
                  type="button"
                  onClick={handleClearAllHistory}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa tất cả
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
