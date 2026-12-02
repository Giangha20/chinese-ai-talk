// Smart Chinese Dictionary Modal & Standalone Tab
// Full HSK 1 to HSK 6 Lookup, Pinyin, Hán Việt, Meaning, Word type, Examples with audio, Favorites

import React, { useState, useEffect } from "react";
import { 
  BookOpen, Search, Volume2, Star, 
  X, Sparkles, ChevronRight, Filter 
} from "lucide-react";
import {
  DICTIONARY_DATABASE,
  DICTIONARY_STATS,
  lookupDictionary,
  resolveExamplesForEntry,
  searchDictionaryEntries
} from "../../data/dictionaryData.js";
import { speechService } from "../../services/speechService.js";

const PAGE_SIZE = 60;

export default function SmartDictionaryModal({
  selectedWord = null,
  isOpen = false,
  onClose,
  isStandaloneView = false
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentEntry, setCurrentEntry] = useState(null);
  const [hskFilter, setHskFilter] = useState("all"); // "all" | "HSK 1" ... "HSK 6" | "favorites"
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("chinese_ai_favorites") || "[]");
    } catch {
      return [];
    }
  });

  // Handle selectedWord prop
  useEffect(() => {
    if (selectedWord) {
      const charStr = typeof selectedWord === "string" ? selectedWord : selectedWord.char || selectedWord.zh;
      const found = lookupDictionary(charStr);
      if (found) {
        setCurrentEntry(found);
      } else {
        setCurrentEntry({
          zh: charStr,
          pinyin: selectedWord.pinyin || "pīnyīn",
          hv: "",
          vi: selectedWord.vi || "Từ vựng tiếng Trung",
          type: "Từ thông dụng",
          level: "HSK",
          definition: `Từ / chữ Hán: "${charStr}"`,
          examples: [
            { zh: `我想练习“${charStr}”的发音。`, py: `Wǒ xiǎng liànxí “${charStr}” de fāyīn.`, vi: `Tôi muốn luyện phát âm chữ "${charStr}".` }
          ]
        });
      }
    } else if (isStandaloneView && !currentEntry) {
      setCurrentEntry(DICTIONARY_DATABASE[0]);
    }
  }, [selectedWord, isStandaloneView]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const res = lookupDictionary(searchQuery.trim());
    if (res) {
      setCurrentEntry(res);
    }
  };

  const handlePlayAudio = (text, rate = 1.0) => {
    speechService.speak({
      text,
      rate,
      voiceProfile: { gender: "female" }
    });
  };

  const toggleFavorite = (entry) => {
    if (!entry) return;
    let next;
    const exists = favorites.some(f => f.zh === entry.zh);
    if (exists) {
      next = favorites.filter(f => f.zh !== entry.zh);
    } else {
      next = [...favorites, entry];
    }
    setFavorites(next);
    localStorage.setItem("chinese_ai_favorites", JSON.stringify(next));
  };

  const isFavorited = currentEntry && favorites.some(f => f.zh === currentEntry.zh);

  // Live filtered dictionary list across 4,870+ HSK 1-6 entries (tone-insensitive)
  const filteredList = searchDictionaryEntries(searchQuery, hskFilter, favorites);
  const currentExamples = resolveExamplesForEntry(currentEntry);

  const content = (
    <div className="space-y-4">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setVisibleLimit(PAGE_SIZE);
          }}
          placeholder={`Tra cứu ${DICTIONARY_STATS.total.toLocaleString("vi-VN")} từ Hán tự, Pinyin, HSK 1-6 hoặc tiếng Việt...`}
          className="w-full pl-10 pr-24 py-2.5 rounded-2xl glass-panel text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-inner"
        />
        <button
          type="submit"
          className="absolute right-1.5 top-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md active:scale-95"
        >
          Tra cứu
        </button>
      </form>

      {/* Main Entry Details Card */}
      {currentEntry && (
        <div className="p-4 sm:p-5 rounded-3xl bg-black/40 border border-white/10 space-y-3.5 shadow-xl">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-2xl sm:text-3xl font-extrabold text-white shadow-lg shrink-0">
                {currentEntry.zh}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-lg sm:text-xl font-bold text-purple-300">
                    {currentEntry.pinyin}
                  </span>
                  {currentEntry.hv && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-slate-300 font-medium">
                      Hán Việt: {currentEntry.hv}
                    </span>
                  )}
                  {currentEntry.level && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-semibold">
                      {currentEntry.level}
                    </span>
                  )}
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-100 mt-0.5">
                  {currentEntry.vi}
                </div>
                <div className="text-xs text-purple-300/80 mt-0.5">
                  {currentEntry.type}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => handlePlayAudio(currentEntry.zh, 1.0)}
                className="p-2 sm:p-2.5 rounded-xl glass-pill hover:bg-white/10 text-slate-200 active:scale-95"
                title="Nghe phát âm chuẩn"
              >
                <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
              </button>

              <button
                onClick={() => toggleFavorite(currentEntry)}
                className={`p-2 sm:p-2.5 rounded-xl glass-pill active:scale-95 transition-colors ${
                  isFavorited ? "text-amber-400 hover:text-amber-300" : "text-slate-400 hover:text-white"
                }`}
                title={isFavorited ? "Xóa khỏi yêu thích" : "Thêm vào từ vựng yêu thích"}
              >
                <Star className={`w-4 h-4 sm:w-5 sm:h-5 ${isFavorited ? "fill-amber-400" : ""}`} />
              </button>
            </div>
          </div>

          {/* Definition */}
          {currentEntry.definition && (
            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed bg-white/5 p-3 rounded-2xl border border-white/5">
              <span className="font-bold text-slate-200">Giải nghĩa: </span>
              {currentEntry.definition}
            </div>
          )}

          {/* Usage Tip */}
          {currentEntry.usageTip && (
            <div className="text-xs text-amber-200 bg-amber-500/10 p-2.5 sm:p-3 rounded-2xl border border-amber-500/20 leading-relaxed">
              💡 <span className="font-bold">Mẹo dùng & Phát âm: </span> {currentEntry.usageTip}
            </div>
          )}

          {/* Example Sentences with Audio */}
          {currentExamples && currentExamples.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Ví dụ giao tiếp thực tế:
              </div>
              <div className="space-y-1.5">
                {currentExamples.map((ex, i) => (
                  <div
                    key={i}
                    className="p-2.5 sm:p-3 rounded-2xl bg-black/30 border border-white/5 flex items-center justify-between gap-2.5"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs sm:text-sm font-bold text-purple-200">{ex.zh}</div>
                      <div className="text-[11px] sm:text-xs font-mono text-purple-300/80">{ex.py}</div>
                      <div className="text-[11px] sm:text-xs text-slate-400 italic">{ex.vi}</div>
                    </div>
                    <button
                      onClick={() => handlePlayAudio(ex.zh, 0.9)}
                      className="p-1.5 sm:p-2 rounded-xl glass-pill hover:bg-white/10 text-slate-200 shrink-0 active:scale-95"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-400" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* HSK Level Filter Tabs & Explorer */}
      <div className="space-y-2.5 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
            Tra cứu theo cấp độ HSK 1 - 6
          </div>
          <span className="text-[11px] text-purple-300">
            {filteredList.length} từ trong danh mục
          </span>
        </div>

        {/* HSK Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1">
          {["all", "HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "favorites"].map((lvl) => (
            <button
              key={lvl}
              onClick={() => {
                setHskFilter(lvl);
                setVisibleLimit(PAGE_SIZE);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                hskFilter === lvl
                  ? "bg-purple-600 text-white shadow-md shadow-purple-600/30"
                  : "glass-pill text-slate-400 hover:text-white"
              }`}
            >
              {lvl === "all"
                ? `Tất cả (${DICTIONARY_STATS.total.toLocaleString("vi-VN")})`
                : lvl === "favorites"
                ? `Đã lưu (${favorites.length})`
                : `${lvl} (${DICTIONARY_STATS.byLevel[lvl] || 0})`}
            </button>
          ))}
        </div>

        {/* Words Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
          {filteredList.slice(0, visibleLimit).map((item, idx) => (
            <button
              key={`${item.zh}-${idx}`}
              onClick={() => setCurrentEntry({ ...item, examples: resolveExamplesForEntry(item) })}
              className={`p-2 sm:p-2.5 rounded-2xl glass-pill hover:bg-white/10 text-left transition-all active:scale-95 flex items-center justify-between ${
                currentEntry?.zh === item.zh ? "border-purple-500 bg-purple-900/30" : ""
              }`}
            >
              <div className="truncate pr-1">
                <span className="font-bold text-slate-200 text-xs sm:text-sm">{item.zh}</span>
                <span className="font-mono text-[11px] text-purple-300 ml-1">{item.pinyin}</span>
                <div className="text-[10px] text-slate-400 truncate">{item.vi}</div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            </button>
          ))}
        </div>

        {filteredList.length > visibleLimit && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
              className="px-4 py-1.5 rounded-xl glass-pill hover:bg-white/10 text-xs font-semibold text-purple-300 active:scale-95 transition-all"
            >
              Xem thêm ({(filteredList.length - visibleLimit).toLocaleString("vi-VN")} từ nữa)
            </button>
          </div>
        )}
      </div>
    </div>
  );

  // Standalone view mode
  if (isStandaloneView) {
    return (
      <div className="max-w-4xl mx-auto px-2 sm:px-4 py-3 sm:py-4 space-y-4">
        <div className="glass-panel rounded-3xl p-4 sm:p-6 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4 text-purple-400" />
            Từ Điển Tiếng Trung Thông Minh Toàn Diện
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
            Kho Từ Điển HSK 1 Đến HSK 6
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Tra cứu ngữ âm, Hán Việt, từ loại, ví dụ giao tiếp và nghe phát âm chuẩn bản xứ.
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-4 sm:p-5 shadow-xl">
          {content}
        </div>
      </div>
    );
  }

  // Modal mode
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="glass-panel w-full max-w-lg rounded-3xl p-4 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-2.5 border-b border-white/10 mb-3">
          <div className="flex items-center gap-2 font-bold text-slate-100 text-sm sm:text-base">
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
            Tra Cứu Từ Điển Nhanh
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {content}
      </div>
    </div>
  );
}
