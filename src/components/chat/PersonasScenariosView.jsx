// Personas & Scenarios Gallery Component
// 9 AI Personas, 16+ Real-world Scenarios, Custom Topic Creator, HSK Level Filter

import React, { useState } from "react";
import { 
  Users, MessageSquare, Play, Sparkles, Plus, 
  ArrowRight, Search, CheckCircle2, ChevronRight, Filter 
} from "lucide-react";
import { AI_PERSONAS, TOPIC_SCENARIOS, getVoiceForPersona } from "../../data/scenariosData.js";
import { speechService } from "../../services/speechService.js";

export default function PersonasScenariosView({
  currentPersona,
  onSelectPersona,
  onStartScenario,
  currentHskLevel,
  onSelectHskLevel
}) {
  const [activeTab, setActiveTab] = useState("scenarios"); // "scenarios" | "personas"
  const [selectedHskFilter, setSelectedHskFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [customTopic, setCustomTopic] = useState("");

  const HSK_LEVELS = ["all", "HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6"];

  // Filter scenarios
  const filteredScenarios = TOPIC_SCENARIOS.filter(s => {
    const matchHsk = selectedHskFilter === "all" || s.hsk === selectedHskFilter || s.hsk === "Mọi cấp độ";
    const matchSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        s.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchHsk && matchSearch;
  });

  const handlePreviewPersonaAudio = (persona) => {
    speechService.speak({
      text: persona.greetings.zh,
      voiceProfile: getVoiceForPersona(persona),
      rate: 1.0
    });
  };

  const handleStartCustomTopic = (e) => {
    e.preventDefault();
    if (!customTopic.trim()) return;
    onStartScenario({
      id: "custom",
      title: customTopic.trim(),
      personaId: "teacher_wang",
      initialPrompt: `Tôi muốn trò chuyện về chủ đề: ${customTopic.trim()}`
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-3 py-4 space-y-5">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">
              <MessageSquare className="w-4 h-4 text-blue-400" />
              Thư Viện Tình Huống Thực Tế & Nhân Vật
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-100">
              Chủ Đề Giao Tiếp & Bạn Đồng Hành AI
            </h2>
            <p className="text-xs md:text-sm text-slate-400 mt-1">
              Lựa chọn các tình huống đời sống hoặc nhập vai cùng 9 nhân vật AI độc đáo từ HSK 1 đến HSK 6.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 self-start md:self-auto">
            <button
              onClick={() => setActiveTab("scenarios")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "scenarios" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
              }`}
            >
              Tình Huống Giao Tiếp (16+)
            </button>
            <button
              onClick={() => setActiveTab("personas")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "personas" ? "bg-purple-600 text-white shadow-md" : "text-slate-400 hover:text-white"
              }`}
            >
              9 Nhân Vật AI
            </button>
          </div>
        </div>
      </div>

      {/* Scenarios Gallery View */}
      {activeTab === "scenarios" && (
        <div className="space-y-4">
          {/* Custom Topic Creator Input */}
          <form 
            onSubmit={handleStartCustomTopic}
            className="p-4 rounded-2xl bg-gradient-to-r from-purple-900/30 to-blue-900/30 border border-purple-500/30 flex flex-col sm:flex-row items-center gap-3"
          >
            <div className="flex items-center gap-2 text-purple-300 font-bold text-sm whitespace-nowrap">
              <Sparkles className="w-4 h-4" />
              Tự nhập chủ đề:
            </div>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Ví dụ: Luyện phỏng vấn du học, Thảo luận về phim Tam Quốc, Đàm phán hợp đồng..."
              className="flex-1 w-full px-4 py-2 rounded-xl glass-panel text-xs md:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md active:scale-95 whitespace-nowrap"
            >
              Bắt đầu trò chuyện
            </button>
          </form>

          {/* Search & HSK Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm chủ đề (nhà hàng, mua sắm, phỏng vấn...)"
                className="w-full pl-9 pr-4 py-2 rounded-xl glass-panel text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* HSK Level Pills */}
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
              {HSK_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setSelectedHskFilter(lvl)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                    selectedHskFilter === lvl
                      ? "bg-blue-600 text-white shadow-sm"
                      : "glass-pill text-slate-400 hover:text-white"
                  }`}
                >
                  {lvl === "all" ? "Tất cả" : lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Scenarios Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {filteredScenarios.map((scen) => {
              return (
                <div
                  key={scen.id}
                  className="glass-panel rounded-3xl p-4 md:p-5 shadow-lg border border-white/5 hover:border-blue-500/40 hover:-translate-y-0.5 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-3xl p-2 rounded-2xl bg-black/30 border border-white/5 group-hover:scale-110 transition-transform">
                        {scen.icon}
                      </span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">
                        {scen.hsk}
                      </span>
                    </div>

                    <h4 className="font-bold text-base text-slate-100 group-hover:text-blue-300 transition-colors">
                      {scen.title}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {scen.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-medium">
                      {scen.category}
                    </span>
                    <button
                      onClick={() => onStartScenario(scen)}
                      className="px-3 py-1.5 rounded-xl bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white text-xs font-bold flex items-center gap-1 active:scale-95 transition-all"
                    >
                      <span>Vào phòng</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 9 AI Personas View */}
      {activeTab === "personas" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AI_PERSONAS.map((persona) => {
            const isCurrent = currentPersona.id === persona.id;
            return (
              <div
                key={persona.id}
                className={`glass-panel rounded-3xl p-5 shadow-xl border transition-all ${
                  isCurrent ? "border-purple-500 bg-purple-950/20 shadow-purple-500/20" : "border-white/10 hover:border-purple-500/40"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center text-3xl shadow-inner">
                      {persona.avatar}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-base text-slate-100">{persona.name}</h4>
                        {isCurrent && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                            Đang chọn
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-purple-300 font-medium">{persona.role}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{persona.level}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => handlePreviewPersonaAudio(persona)}
                    className="p-2 rounded-xl glass-pill hover:bg-white/10 text-slate-300 active:scale-95"
                    title="Nghe giọng chào"
                  >
                    <Play className="w-4 h-4 text-purple-400 fill-current" />
                  </button>
                </div>

                <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                  {persona.description}
                </p>

                {/* Sample Greeting Bubble */}
                <div className="mt-3 p-3 rounded-2xl bg-black/30 border border-white/5 text-xs space-y-1">
                  <div className="text-purple-200 font-semibold">{persona.greetings.zh}</div>
                  <div className="text-slate-400 italic text-[11px]">{persona.greetings.vi}</div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-end">
                  <button
                    onClick={() => onSelectPersona(persona)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                      isCurrent
                        ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                        : "bg-purple-500/20 text-purple-200 hover:bg-purple-500/30"
                    }`}
                  >
                    <span>{isCurrent ? "Đang trò chuyện" : "Chọn nhân vật này"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
