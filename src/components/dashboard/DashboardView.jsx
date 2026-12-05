// Dashboard / Homepage Component
// Real Streak, Real Session History & Dynamic Progress Charts (Day/Week/Month), Level Picker up to HSK 6

import React, { useState, useEffect } from "react";
import { 
  Sparkles, Flame, Clock, Award, BookOpen, Mic, 
  Headphones, MessageSquare, ArrowRight, TrendingUp, 
  Calendar, CheckCircle2, ChevronRight, BarChart2, Star,
  GraduationCap, History, Trash2, Download, Copy, Check
} from "lucide-react";
import { progressService } from "../../services/progressService.js";
import {
  listSavedSessions,
  deleteSavedSession,
  clearLearnerChatHistory,
  formatConversationTranscript
} from "../../services/chatHistoryService.js";
import { DICTIONARY_STATS } from "../../data/dictionaryData.js";

const HSK_LEVEL_DESCRIPTIONS = {
  "HSK 1": { vocab: "150 từ", desc: "Hiểu & sử dụng các câu chào hỏi, tự giới thiệu đơn giản." },
  "HSK 2": { vocab: "300 từ", desc: "Giao tiếp cơ bản về đời sống hàng ngày, mua sắm, gọi món." },
  "HSK 3": { vocab: "600 từ", desc: "Tự tin trò chuyện về du lịch, học tập, công việc cơ bản." },
  "HSK 4": { vocab: "1200 từ", desc: "Thảo luận lưu loát nhiều chủ đề, xem hiểu phim tiếng Trung." },
  "HSK 5": { vocab: "2500 từ", desc: "Đọc báo chí, thuyết trình công việc và giao tiếp chuyên nghiệp." },
  "HSK 6": { vocab: "5000 từ", desc: "Làm chủ thành ngữ, ngữ điệu và phản xạ như người bản xứ." },
  "Bản Xứ": { vocab: "Thành thạo", desc: "Giao tiếp tự nhiên, thấu hiểu khẩu ngữ văn hóa địa phương." }
};

export default function DashboardView({
  userName = "Học Viên",
  hskLevel = "HSK 2",
  onSelectHskLevel,
  onNavigate,
  onResumeSavedSession
}) {
  const [chartPeriod, setChartPeriod] = useState("week"); // "day" | "week" | "month"
  const [stats, setStats] = useState(progressService.getStats());
  const [chartData, setChartData] = useState(progressService.getChartData("week"));
  const [recentSessions, setRecentSessions] = useState(progressService.getRecentSessions(4));
  const [savedChats, setSavedChats] = useState(() => listSavedSessions(userName));
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [showChatHistoryModal, setShowChatHistoryModal] = useState(false);
  const [copiedSessionId, setCopiedSessionId] = useState(null);

  // Sync real stats & charts whenever dashboard mounts, period changes, learner profile switches, or cloud sync finishes
  useEffect(() => {
    const syncViewData = () => {
      progressService.setLearner(userName);
      setStats(progressService.getStats());
      setChartData(progressService.getChartData(chartPeriod));
      setRecentSessions(progressService.getRecentSessions(4));
      setSavedChats(listSavedSessions(userName));
    };

    syncViewData();
    if (typeof window !== "undefined") {
      window.addEventListener("chinese_ai_progress_updated", syncViewData);
      return () => window.removeEventListener("chinese_ai_progress_updated", syncViewData);
    }
    return undefined;
  }, [chartPeriod, userName]);

  const handleCopySession = async (session) => {
    const text = formatConversationTranscript(session, userName);
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedSessionId(session.id);
      setTimeout(() => setCopiedSessionId(null), 1800);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  };

  const handleDownloadSession = (session) => {
    const text = formatConversationTranscript(session, userName);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chinese-ai-${session.personaId || "chat"}-${new Date(session.updatedAt || Date.now()).toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 py-3 sm:py-4 space-y-4 sm:space-y-5">
      {/* Welcome & Streak Hero Banner */}
      <div className="glass-panel rounded-3xl p-4 sm:p-7 shadow-2xl relative overflow-hidden border border-purple-500/30">
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-purple-500/20 via-blue-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start sm:items-center gap-3.5">
            <img 
              src="/app-icon.webp?v=2" 
              alt="AI Robot Tutor" 
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl shadow-xl shadow-purple-500/20 border-2 border-purple-500/30 object-cover shrink-0 hover:scale-105 transition-transform"
            />
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4" />
                Giáo Viên Tiếng Trung Cá Nhân AI 24/7
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-100">
                Chào bạn, <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">{userName}</span>! 👋
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-lg">
                Hôm nay bạn đang học cấp độ <span className="font-bold text-blue-300">{hskLevel}</span>. Hãy mở micro trò chuyện để duy trì chuỗi học tập nhé!
              </p>
            </div>
          </div>

          {/* Quick Streak Badge with Real Consecutive Days */}
          <div className="flex items-center gap-3 self-start md:self-auto p-3 rounded-2xl bg-black/40 border border-white/10 shadow-lg">
            <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-white shadow-md shrink-0 transition-transform ${
              stats.streak > 0 
                ? "bg-gradient-to-tr from-amber-500 to-orange-500 animate-pulse" 
                : "bg-slate-800 text-slate-500"
            }`}>
              <Flame className={`w-6 h-6 sm:w-7 sm:h-7 ${stats.streak > 0 ? "fill-white" : "fill-slate-600"}`} />
            </div>
            <div>
              <div className="text-base sm:text-lg font-black text-amber-300">
                {stats.streak > 0 ? `${stats.streak} Ngày Liên Tiếp` : "Chưa có chuỗi"}
              </div>
              <div className="text-[11px] text-slate-400">
                {stats.streak > 0 ? "Chuỗi học liên tục thật" : "Học hôm nay để bắt đầu chuỗi"}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Stats Cards with Real Session Data */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mt-5 pt-4 border-t border-white/10">
          {/* Level Picker Trigger */}
          <div 
            onClick={() => setShowLevelModal(true)}
            className="p-3 rounded-2xl bg-black/20 border border-white/5 cursor-pointer hover:border-blue-500/40 transition-all group"
          >
            <div className="text-[11px] sm:text-xs text-slate-400 font-medium flex items-center justify-between">
              <span>Trình độ HSK</span>
              <span className="text-[10px] text-blue-400 group-hover:underline">Đổi</span>
            </div>
            <div className="text-lg sm:text-2xl font-extrabold text-blue-400 mt-0.5">{hskLevel}</div>
            <div className="text-[10px] sm:text-[11px] text-slate-500">{HSK_LEVEL_DESCRIPTIONS[hskLevel]?.vocab || "Đến HSK 6"}</div>
          </div>

          <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
            <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Thời gian học thật</div>
            <div className="text-lg sm:text-2xl font-extrabold text-purple-400 mt-0.5">{stats.totalMinutes} phút</div>
            <div className="text-[10px] sm:text-[11px] text-slate-500">{stats.totalSessions} buổi thực hành</div>
          </div>

          <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
            <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Điểm phát âm TB</div>
            <div className="text-lg sm:text-2xl font-extrabold text-emerald-400 mt-0.5">{stats.avgScore}/100</div>
            <div className="text-[10px] sm:text-[11px] text-slate-500">Chuẩn thanh điệu f₀</div>
          </div>

          <div className="p-3 rounded-2xl bg-black/20 border border-white/5">
            <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Kho từ vựng HSK</div>
            <div className="text-lg sm:text-2xl font-extrabold text-cyan-400 mt-0.5">{DICTIONARY_STATS.total.toLocaleString("vi-VN")} từ</div>
            <div className="text-[10px] sm:text-[11px] text-slate-500">Chuẩn HSK 1 đến 6 ({DICTIONARY_STATS.sentences.toLocaleString("vi-VN")} câu)</div>
          </div>
        </div>
      </div>

      {/* 4 Core Action Buttons */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
        <button
          onClick={() => onNavigate("chat")}
          className="p-4 sm:p-5 rounded-3xl glass-panel border-purple-500/40 hover:border-purple-400 hover:bg-purple-950/30 text-left transition-all active:scale-95 shadow-xl group flex flex-col justify-between h-36 sm:h-40"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
            <Mic className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="font-bold text-sm sm:text-base text-slate-100 group-hover:text-purple-300 transition-colors">
              Hội Thoại AI
            </div>
            <div className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              Nói & gõ văn bản 2 chiều
            </div>
          </div>
        </button>

        <button
          onClick={() => onNavigate("assessment")}
          className="p-4 sm:p-5 rounded-3xl glass-panel border-blue-500/40 hover:border-blue-400 hover:bg-blue-950/30 text-left transition-all active:scale-95 shadow-xl group flex flex-col justify-between h-36 sm:h-40"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
            <Award className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="font-bold text-sm sm:text-base text-slate-100 group-hover:text-blue-300 transition-colors">
              Chấm Điểm Tự Do
            </div>
            <div className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              Nói tự do hoặc nhập câu
            </div>
          </div>
        </button>

        <button
          onClick={() => onNavigate("practice")}
          className="p-4 sm:p-5 rounded-3xl glass-panel border-amber-500/40 hover:border-amber-400 hover:bg-amber-950/30 text-left transition-all active:scale-95 shadow-xl group flex flex-col justify-between h-36 sm:h-40"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-amber-600 to-orange-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
            <Headphones className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="font-bold text-sm sm:text-base text-slate-100 group-hover:text-amber-300 transition-colors">
              Luyện 4 Thanh Điệu
            </div>
            <div className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              zh, ch, sh, r vs z, c, s
            </div>
          </div>
        </button>

        <button
          onClick={() => onNavigate("dictionary")}
          className="p-4 sm:p-5 rounded-3xl glass-panel border-emerald-500/40 hover:border-emerald-400 hover:bg-emerald-950/30 text-left transition-all active:scale-95 shadow-xl group flex flex-col justify-between h-36 sm:h-40"
        >
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="font-bold text-sm sm:text-base text-slate-100 group-hover:text-emerald-300 transition-colors">
              Từ Điển HSK 1 - 6
            </div>
            <div className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              Tra cứu toàn bộ từ vựng
            </div>
          </div>
        </button>
      </div>

      {/* Real Dynamic Progress Chart (Day / Week / Month) */}
      <div className="glass-panel rounded-3xl p-4 sm:p-6 shadow-xl space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-white/10 gap-2.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-400" />
              Biểu Đồ Tiến Độ Thực Tế (Phút & Điểm)
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              Tính toán trực tiếp từ các buổi hội thoại và chấm điểm phát âm thực tế của bạn
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-2xl bg-black/40 border border-white/10 self-start sm:self-auto">
            <button
              onClick={() => setChartPeriod("day")}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                chartPeriod === "day" ? "bg-purple-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Hôm nay
            </button>
            <button
              onClick={() => setChartPeriod("week")}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                chartPeriod === "week" ? "bg-purple-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Tuần này
            </button>
            <button
              onClick={() => setChartPeriod("month")}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                chartPeriod === "month" ? "bg-purple-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              Tháng này
            </button>
          </div>
        </div>

        {/* Dynamic Bars Container: Real hours and real study dates */}
        <div className="h-44 flex items-end justify-between gap-2 pt-6 px-1">
          {chartData.map((item, idx) => {
            const hasStudied = (item.mins || 0) > 0;
            const barHeight = hasStudied ? Math.max(22, Math.min(100, item.score)) : 6;

            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 group">
                <div className={`transition-opacity text-[10px] font-bold ${
                  hasStudied ? "text-purple-300 opacity-90 group-hover:opacity-100" : "text-slate-500 opacity-0 group-hover:opacity-80"
                }`}>
                  {hasStudied ? `${item.score}đ (${item.mins}p)` : "Chưa học"}
                </div>
                <div className="w-full max-w-[42px] bg-black/40 rounded-t-xl h-32 flex items-end p-1">
                  <div
                    style={{ height: `${barHeight}%` }}
                    className={`w-full rounded-t-lg transition-all shadow-md ${
                      hasStudied
                        ? "bg-gradient-to-t from-purple-600 to-blue-500 group-hover:from-purple-500 group-hover:to-cyan-400"
                        : "bg-white/10"
                    }`}
                  />
                </div>
                <div className={`text-[11px] font-medium transition-colors ${
                  hasStudied ? "text-slate-200 font-bold" : "text-slate-500"
                }`}>
                  {item.label}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-purple-500 to-blue-500" />
            Chiều cao cột biểu thị điểm phát âm (rê chuột để xem số phút)
          </span>
          <span className="text-purple-300 font-semibold">{stats.totalMinutes} phút tổng cộng</span>
        </div>
      </div>

      {/* Real Recent Activity Sessions */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 shadow-xl space-y-3">
        <div className="text-sm sm:text-base font-bold text-slate-100 flex items-center justify-between gap-2 pb-2 border-b border-white/10">
          <span>Lịch Sử Học Thực Tế Gần Đây</span>
          <div className="flex items-center gap-2">
            {savedChats.length > 0 && (
              <button
                type="button"
                onClick={() => setShowChatHistoryModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-[11px] font-semibold text-purple-200 transition-colors"
                title="Xem lại các buổi hội thoại AI đã tự động lưu"
              >
                <History className="w-3 h-3" />
                Hội thoại AI ({savedChats.length})
              </button>
            )}
            <span className="text-xs text-slate-400 font-normal">Cập nhật tự động</span>
          </div>
        </div>

        <div className="space-y-2">
          {recentSessions.map((session) => (
            <div 
              key={session.id} 
              className="p-3 rounded-2xl bg-black/30 border border-white/5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{session.type === "voice" ? "🎙️" : "🎯"}</span>
                <div>
                  <div className="font-semibold text-slate-100 text-xs sm:text-sm">{session.summary}</div>
                  <div className="text-[11px] text-slate-400">{session.date} • {session.time} • {session.minutes} phút</div>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                session.score >= 80 ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"
              }`}>
                {session.score}/100
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* HSK Level Selection Modal */}
      {showLevelModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-blue-400" />
                Chọn Trình Độ Tiếng Trung Hiện Tại
              </h3>
              <button 
                onClick={() => setShowLevelModal(false)}
                className="text-slate-400 hover:text-white text-base p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              AI sẽ tự động điều chỉnh tốc độ nói, vốn từ vựng và độ phức tạp của câu theo cấp độ bạn chọn từ HSK 1 đến HSK 6:
            </p>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {Object.keys(HSK_LEVEL_DESCRIPTIONS).map((lvl) => {
                const isCurrent = hskLevel === lvl;
                const info = HSK_LEVEL_DESCRIPTIONS[lvl];
                return (
                  <div
                    key={lvl}
                    onClick={() => {
                      if (onSelectHskLevel) onSelectHskLevel(lvl);
                      setShowLevelModal(false);
                    }}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                      isCurrent
                        ? "bg-blue-900/40 border-blue-500/70 shadow-lg"
                        : "glass-pill hover:bg-white/5 border-white/5"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-100">{lvl}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-semibold">
                          {info.vocab}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300/90 mt-0.5">{info.desc}</div>
                    </div>

                    {isCurrent && (
                      <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 ml-2" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Discreet Saved AI Conversations Modal */}
      {showChatHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <History className="w-5 h-5 text-purple-400" />
                Hội Thoại AI Đã Tự Động Lưu
              </h3>
              <div className="flex items-center gap-2">
                {savedChats.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearLearnerChatHistory(userName);
                      setSavedChats([]);
                    }}
                    className="text-[11px] text-rose-300 hover:text-rose-200 px-2 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20"
                  >
                    Xóa tất cả
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowChatHistoryModal(false)}
                  className="text-slate-400 hover:text-white text-base p-1"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {savedChats.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-6">
                  Chưa có buổi hội thoại AI nào được lưu.
                </div>
              ) : (
                savedChats.map((chat) => (
                  <div
                    key={chat.id}
                    className="p-3 rounded-2xl bg-black/30 border border-white/10 hover:border-purple-500/40 transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => {
                          setShowChatHistoryModal(false);
                          if (onResumeSavedSession) onResumeSavedSession(chat);
                        }}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100 truncate">
                          <span>{chat.personaAvatar || "🤖"}</span>
                          <span className="truncate">{chat.title || chat.personaName}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {chat.personaName} • {chat.hskLevel} • {chat.messageCount} câu{chat.updatedAt ? ` • ${new Date(chat.updatedAt).toLocaleDateString("vi-VN")}` : ""}
                        </div>
                        {chat.previewZh && (
                          <div className="text-xs text-purple-200/90 truncate mt-1">
                            {chat.previewZh}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopySession(chat)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                          title="Sao chép hội thoại"
                        >
                          {copiedSessionId === chat.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSession(chat)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                          title="Tải xuống (.txt)"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSavedChats(deleteSavedSession(userName, chat.id))}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                          title="Xóa buổi này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
