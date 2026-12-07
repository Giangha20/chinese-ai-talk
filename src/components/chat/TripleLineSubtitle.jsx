// Triple-Line Subtitles Component
// Line 1: Hanzi (interactive clickable chars)
// Line 2: Pinyin (with 100% accurate tone marks via pinyin-pro)
// Line 3: Vietnamese translation
// Synchronized word highlighting during TTS playback

import React from "react";
import { Volume2, Copy, Check, BookOpen } from "lucide-react";
import { analyzeChineseSentence } from "../../services/pinyinService.js";

export default function TripleLineSubtitle({
  zh = "",
  vi = "",
  highlightCharIndex = -1,
  highlightCue = null,
  showPinyin = true,
  showVietnamese = true,
  fontSize = "medium", // "small" | "medium" | "large"
  onWordClick,
  onReplay,
  isUser = false,
  userLabel = "Bạn nói"
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    if (!zh) return;
    navigator.clipboard.writeText(zh);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Preserve UTF-16 code unit spans matching server WordBoundary offsets,
  // while grouping consecutive Latin/numeric characters (e.g. "Giang", "24") into single tokens.
  const tokens = React.useMemo(() => {
    const rawTokens = analyzeChineseSentence(zh);
    const grouped = [];
    let cursor = 0;

    for (const token of rawTokens) {
      const ch = token.char || "";
      const start = cursor;
      const len = ch.length || 1;
      cursor += len;

      const isAsciiWordChar = !token.isHanzi && /[a-zA-Z0-9'-]/.test(ch);
      const prev = grouped[grouped.length - 1];
      if (isAsciiWordChar && prev && prev.isAsciiWord) {
        prev.char += ch;
        prev.pinyin += ch;
        prev.end = start + len;
      } else {
        grouped.push({
          ...token,
          isAsciiWord: isAsciiWordChar,
          start,
          end: start + len
        });
      }
    }
    return grouped;
  }, [zh]);

  // Normalize either numeric highlightCharIndex or rich { activeStart, activeEnd, spokenUntil } cue
  const isSyncing = Boolean(highlightCue) || (typeof highlightCharIndex === "number" && highlightCharIndex >= 0);
  const activeStart = highlightCue
    ? highlightCue.activeStart
    : (typeof highlightCharIndex === "number" && highlightCharIndex >= 0 ? highlightCharIndex : -1);
  const activeEnd = highlightCue
    ? highlightCue.activeEnd
    : activeStart;
  const spokenUntil = highlightCue
    ? highlightCue.spokenUntil
    : (typeof highlightCharIndex === "number" && highlightCharIndex >= 0 ? highlightCharIndex : -1);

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
              {userLabel}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold flex items-center gap-1.5">
              <img src="/app-icon.webp?v=2" alt="AI Robot" className="w-4 h-4 rounded-full object-cover shadow-sm" />
              AI Thông Minh
            </span>
          )}
        </span>

        <div className="flex items-center gap-1.5">
          {onReplay && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onReplay(e);
              }}
              title="Nghe lại câu này"
              className="p-1.5 rounded-lg hover:bg-white/10 active:scale-95 text-slate-300 hover:text-white transition-colors"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCopy();
            }}
            title="Sao chép chữ Hán"
            className="p-1.5 rounded-lg hover:bg-white/10 active:scale-95 text-slate-300 hover:text-white transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Line 1: Interactive Hanzi synced 1:1 with real audio playback */}
      <div className={`font-semibold leading-relaxed flex flex-wrap gap-x-1 gap-y-1.5 items-center ${hanziSizeClass}`}>
        {tokens.map((token, idx) => {
          const isCurrent = isSyncing && activeStart >= 0 && token.start <= activeEnd && token.end > activeStart;
          const isSpoken = !isSyncing || (spokenUntil >= 0 && token.start <= spokenUntil);

          if (!token.isHanzi && !/[a-zA-Z0-9]/.test(token.char)) {
            return (
              <span 
                key={idx} 
                className={`transition-colors duration-100 select-none ${
                  isSpoken ? "text-slate-300" : "text-slate-500/60"
                }`}
              >
                {token.char}
              </span>
            );
          }

          return (
            <span
              key={idx}
              onClick={() => onWordClick && onWordClick(token)}
              title={`Bấm để tra từ điển: ${token.char} [${token.pinyin}]`}
              className={`cursor-pointer px-1 py-0.5 rounded-md transition-[transform,background-color,color,box-shadow] duration-100 ${
                isCurrent 
                  ? "bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-bold shadow-[0_0_16px_rgba(139,92,246,0.75)] scale-115 -translate-y-1 inline-block ring-2 ring-white/85 z-10" 
                  : isSpoken
                  ? "text-slate-100 font-semibold hover:bg-purple-500/30 hover:text-purple-200"
                  : "text-slate-500/70 font-normal select-none"
              }`}
            >
              {token.char}
            </span>
          );
        })}
      </div>

      {/* Line 2: Authentic Pinyin with syllable-level lockstep sync */}
      {showPinyin && (
        <div className={`mt-2.5 font-mono flex flex-wrap gap-x-1.5 gap-y-1 items-center ${pinyinSizeClass}`}>
          {tokens.map((token, idx) => {
            const isCurrent = isSyncing && activeStart >= 0 && token.start <= activeEnd && token.end > activeStart;
            const isSpoken = !isSyncing || (spokenUntil >= 0 && token.start <= spokenUntil);

            if (!token.isHanzi) {
              return (
                <span 
                  key={idx} 
                  className={`transition-colors duration-100 select-none ${
                    isCurrent
                      ? "text-white font-bold bg-purple-600 px-1 rounded"
                      : isSpoken
                      ? "text-slate-400"
                      : "text-slate-500/50"
                  }`}
                >
                  {token.char}
                </span>
              );
            }

            return (
              <span
                key={idx}
                className={`transition-[transform,background-color,color] duration-100 rounded ${
                  isCurrent
                    ? "text-white font-bold scale-105 -translate-y-0.5 inline-block bg-purple-600 px-1.5 py-0.5 shadow-md shadow-purple-500/50"
                    : isSpoken
                    ? "text-purple-300 font-medium"
                    : "text-purple-300/35 font-normal select-none"
                }`}
              >
                {token.pinyin}
              </span>
            );
          })}
        </div>
      )}

      {/* Line 3: Vietnamese translation */}
      {showVietnamese && vi && (
        <div className={`mt-2 text-sm md:text-base italic leading-relaxed transition-colors duration-200 ${
          isSyncing ? "text-slate-300/80" : "text-slate-200"
        }`}>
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
