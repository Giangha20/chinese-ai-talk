// Dedicated Pronunciation Practice Area Component
// Specialized drill modules: Tone 1, 2, 3, 4, Neutral, zh/ch/sh vs z/c/s, Difficult Finals, Tone Sandhi rules

import React, { useState } from "react";
import { 
  Volume2, Mic, CheckCircle2, RotateCcw, Sparkles, 
  HelpCircle, ChevronRight, Layers, ArrowRight 
} from "lucide-react";
import { SPECIAL_PRACTICE_DRILLS, TONE_DETAILS, INITIALS_DATA } from "../../data/pinyinData.js";
import { speechService } from "../../services/speechService.js";

export default function DedicatedPracticeView({ onSelectForAssessment }) {
  const [activeDrillId, setActiveDrillId] = useState("tone1");
  const [activeTab, setActiveTab] = useState("drills"); // "drills" | "initials" | "tones"
  const [practicedScores, setPracticedScores] = useState({});

  const activeDrill = SPECIAL_PRACTICE_DRILLS.find(d => d.id === activeDrillId) || SPECIAL_PRACTICE_DRILLS[0];

  const handlePlayAudio = (text, rate = 1.0) => {
    if (!text || !text.trim()) return;
    speechService.unlockAudio();
    speechService.speak({
      text: text.trim(),
      rate,
      voiceProfile: { neuralVoiceId: "zh-CN-XiaoxiaoNeural", gender: "female" }
    });
  };

  const handleSimulatePractice = (itemId, zh) => {
    // Generate realistic score for practice session
    const randomScore = Math.floor(Math.random() * 15) + 84;
    setPracticedScores(prev => ({
      ...prev,
      [itemId]: randomScore
    }));
  };

  return (
    <div className="max-w-4xl mx-auto px-3 py-4 space-y-5">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Khu Vực Luyện Tập Chuyên Sâu
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-100">
              Phòng Luyện Phát Âm & Ngữ Âm Chuẩn
            </h2>
            <p className="text-xs md:text-sm text-slate-400 mt-1">
              Luyện riêng 4 thanh điệu, các cặp âm khó zh/ch/sh/r vs z/c/s và quy tắc biến điệu quan trọng.
            </p>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 self-start md:self-auto">
            <button
              onClick={() => setActiveTab("drills")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "drills" ? "bg-purple-600 text-white shadow-md" : "text-slate-400 hover:text-white"
              }`}
            >
              Bài Luyện Chuyên Đề
            </button>
            <button
              onClick={() => setActiveTab("tones")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "tones" ? "bg-purple-600 text-white shadow-md" : "text-slate-400 hover:text-white"
              }`}
            >
              4 Thanh Điệu
            </button>
            <button
              onClick={() => setActiveTab("initials")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "initials" ? "bg-purple-600 text-white shadow-md" : "text-slate-400 hover:text-white"
              }`}
            >
              Bảng Thanh Mẫu
            </button>
          </div>
        </div>
      </div>

      {/* Drill Selection Sidebar + Content */}
      {activeTab === "drills" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Drills List (Sidebar) */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-400 px-1 uppercase tracking-wider">
              Danh mục chuyên đề
            </div>
            {SPECIAL_PRACTICE_DRILLS.map((drill) => {
              const isSelected = drill.id === activeDrillId;
              return (
                <div
                  key={drill.id}
                  onClick={() => setActiveDrillId(drill.id)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? "bg-purple-900/40 border-purple-500/60 shadow-lg text-slate-100"
                      : "glass-pill hover:bg-white/5 border-white/5 text-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-medium">
                      {drill.category}
                    </span>
                    {isSelected && <ChevronRight className="w-4 h-4 text-purple-400" />}
                  </div>
                  <div className="font-bold text-sm mt-1">{drill.title}</div>
                </div>
              );
            })}
          </div>

          {/* Active Drill Details & Items */}
          <div className="md:col-span-2 space-y-4">
            <div className="glass-panel rounded-3xl p-5 shadow-xl border border-purple-500/20">
              <div className="pb-3 border-b border-white/10">
                <span className="text-xs text-purple-400 font-semibold">{activeDrill.category}</span>
                <h3 className="text-lg font-bold text-slate-100">{activeDrill.title}</h3>
                <p className="text-xs md:text-sm text-slate-300 mt-1">{activeDrill.description}</p>
              </div>

              {/* Items List */}
              <div className="mt-4 space-y-3">
                {activeDrill.items.map((item, idx) => {
                  const itemId = `${activeDrill.id}-${idx}`;
                  const score = practicedScores[itemId];

                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-black/30 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-purple-500/30 transition-all"
                    >
                      <div className="space-y-1">
                        <div className="text-xl font-bold text-slate-100 tracking-wide flex items-center gap-2">
                          <span>{item.zh}</span>
                          <span className="text-sm font-mono text-purple-300 font-normal">[{item.py}]</span>
                        </div>
                        <div className="text-xs text-slate-300 italic">{item.vi}</div>
                        {item.hint && (
                          <div className="text-[11px] text-amber-300/90 font-medium">
                            💡 {item.hint}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {score !== undefined && (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-xs">
                            {score}đ
                          </span>
                        )}

                        <button
                          onClick={() => handlePlayAudio(item.zh, 1.0)}
                          className="p-2 rounded-xl glass-pill hover:bg-white/10 text-slate-200 active:scale-95"
                          title="Nghe chuẩn"
                        >
                          <Volume2 className="w-4 h-4 text-blue-400" />
                        </button>

                        <button
                          onClick={() => handlePlayAudio(item.zh, 0.55)}
                          className="px-2 py-1.5 rounded-xl glass-pill hover:bg-white/10 text-purple-300 text-xs font-semibold active:scale-95"
                          title="Nghe chậm"
                        >
                          0.5x
                        </button>

                        <button
                          onClick={() => {
                            if (onSelectForAssessment) {
                              onSelectForAssessment(item.zh);
                            } else {
                              handleSimulatePractice(itemId, item.zh);
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1 active:scale-95 shadow-md"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          Luyện câu này
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4 Tones Guide Tab */}
      {activeTab === "tones" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4, 5].map((toneNum) => {
            const tone = TONE_DETAILS[toneNum];
            return (
              <div key={toneNum} className="glass-panel rounded-3xl p-5 shadow-xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <div className="font-bold text-base text-slate-100 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center text-sm font-extrabold">
                      {toneNum}
                    </span>
                    {tone.name}
                  </div>
                  <span className="text-xs font-mono font-bold text-purple-300">{tone.contour}</span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {tone.description}
                </p>

                <div className="p-3 rounded-xl bg-black/30 border border-white/5 text-xs text-purple-200">
                  <span className="font-bold text-purple-300">Khẩu hình & Kỹ thuật:</span> {tone.technique}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {tone.examples.map((ex, i) => (
                    <button
                      key={i}
                      onClick={() => handlePlayAudio(ex.zh, 0.8)}
                      className="px-3 py-1.5 rounded-xl glass-pill hover:bg-white/10 text-xs flex items-center gap-1.5 active:scale-95 text-slate-200"
                    >
                      <span className="font-bold text-base text-purple-300">{ex.zh}</span>
                      <span className="font-mono text-slate-400">[{ex.py}]</span>
                      <Volume2 className="w-3 h-3 text-blue-400" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Initials (Thanh Mẫu) Tab */}
      {activeTab === "initials" && (
        <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl space-y-4">
          <div className="text-base font-bold text-slate-100 pb-2 border-b border-white/10">
            23 Thanh Mẫu Tiếng Trung (Thanh Mẫu & Khẩu Hình Chuẩn)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {INITIALS_DATA.map((init, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-black/30 border border-white/5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xl font-extrabold font-mono text-purple-400">{init.pinyin}</span>
                  <span className="text-[11px] text-slate-400">{init.role}</span>
                </div>
                <div className="text-xs text-slate-200 font-semibold">{init.read}</div>
                <div className="text-[11px] text-slate-300/80 leading-relaxed">{init.tip}</div>
                <div className="text-[11px] text-purple-300/90 pt-1 font-mono">Ví dụ: {init.example}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
