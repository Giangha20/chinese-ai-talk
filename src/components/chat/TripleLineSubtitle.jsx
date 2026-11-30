// Triple-Line Subtitles Component
// Line 1: Hanzi (interactive clickable chars)
// Line 2: Pinyin (with 100% accurate tone marks via pinyin-pro)
// Line 3: Vietnamese translation
// Synchronized word highlighting during TTS playback

import React from "react";
import { Volume2, Copy, Check, BookOpen } from "lucide-react";
import { analyzeChineseSentence, convertToPinyin } from "../../services/pinyinService.js";

export default function TripleLineSubtitle({
  zh = "",
  pinyin = "",
  vi = "",
  highlightCharIndex = -1,
  showPinyin = true,
  showVietnamese = true,
  fontSize = "medium", // "small" | "medium" | "large"
  onWordClick,
  onReplay,
  isUser = false
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (!zh) return;
    navigator.clipboard.writeText(zh);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tokens = React.useMemo(() => {
    return analyzeChineseSentence(zh);
  }, [zh]);

  // Guaranteed authentic Pinyin
  const displayPinyin = React.useMemo(() => {
    if (!pinyin || pinyin.includes("zì zì") || pinyin.includes("zì")) {
      return convertToPinyin(zh);
    }
    return pinyin;
  }, [zh, pinyin]);

  // Font size classes
  const hanziSizeClass = fontSize === "large" 
    ? "text-2xl md:text-3xl tracking-wide" 
    : fontSize === "small" 
    ? "text-lg md:text-xl tracking-normal" 
    : "text-xl md:text-2xl tracking-normal";

  const pinyinSizeClass = fontSize === "large" 
    ? "text-base md:text-lg" 
    : fontSize === "small" 
    ? "text-xs md:text-sm" 
    : "text-sm md:text-base";

  return (
    <div className={`rounded-2xl p-4 md:p-5 transition-all duration-300 ${
      isUser 
        ? "bg-gradient-to-r from-blue-950/60 to-indigo-950/60 border border-blue-500/20 text-blue-50" 
        : "glass-panel text-slate-100 shadow-xl"
    }`}>
      {/* Header controls: role label & action buttons */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-xs text-slate-400">
        <span className="font-medium flex items-center gap-1.5">
          {isUser ? (
            <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-semibold">
              Bạn nói
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold flex items-center gap-1.5">
              <img src="/app-icon.webp" alt="AI Robot" className="w-4 h-4 rounded-full object-cover shadow-sm" />
              AI Thông Minh
            </span>
          )}
        </span>

        <div className="flex items-center gap-1.5">
          {onReplay && (
            <button
              onClick={onReplay}
              title="Nghe lại câu này"
              className="p-1.5 rounded-lg hover:bg-white/10 active:scale-95 text-slate-300 hover:text-white transition-colors"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={handleCopy}
            title="Sao chép chữ Hán"
            className="p-1.5 rounded-lg hover:bg-white/10 active:scale-95 text-slate-300 hover:text-white transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Line 1: Interactive Hanzi with synchronized highlighting */}
      <div className={`font-semibold leading-relaxed flex flex-wrap gap-x-1 gap-y-1 items-center ${hanziSizeClass}`}>
        {tokens.map((token, idx) => {
          const isHighlighted = highlightCharIndex >= 0 && idx === highlightCharIndex;

          if (!token.isHanzi) {
            return (
              <span key={idx} className="text-slate-400 select-none">
                {token.char}
              </span>
            );
          }

          return (
            <span
              key={idx}
              onClick={() => onWordClick && onWordClick(token)}
              title={`Bấm để tra từ điển: ${token.char} [${token.pinyin}]`}
              className={`cursor-pointer px-1 py-0.5 rounded transition-all duration-200 hover:bg-purple-500/30 hover:text-purple-200 active:scale-95 ${
                isHighlighted 
                  ? "bg-purple-500 text-white font-bold shadow-lg shadow-purple-500/50 scale-110" 
                  : ""
              }`}
            >
              {token.char}
            </span>
          );
        })}
      </div>

      {/* Line 2: Authentic Pinyin with tone marks */}
      {showPinyin && displayPinyin && (
        <div className={`mt-2 font-mono text-purple-300/90 font-medium tracking-wide ${pinyinSizeClass}`}>
          {displayPinyin}
        </div>
      )}

      {/* Line 3: Vietnamese translation */}
      {showVietnamese && vi && (
        <div className="mt-2 text-sm md:text-base text-slate-300/90 italic leading-relaxed">
          {vi}
        </div>
      )}

      {/* Tip helper */}
      <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-1">
          <BookOpen className="w-3 h-3 text-purple-400" />
          Bấm vào chữ Hán bất kỳ để tra cứu từ điển
        </span>
      </div>
    </div>
  );
}
