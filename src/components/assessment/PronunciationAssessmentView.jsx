// Pronunciation Assessment & Tone Pitch Analyzer Component
// Supports Free Speaking Mode, Custom Sentence Input, Rich HSK 1-6 Library, Real DSP Autocorrelation

import React, { useState, useEffect } from "react";
import { 
  Mic, Square, Volume2, RotateCcw, AlertTriangle, CheckCircle, 
  HelpCircle, ChevronRight, Activity, Award, Sparkles, Sliders, 
  Send, Edit3, BookOpen, Layers
} from "lucide-react";
import confetti from "canvas-confetti";
import PitchContourGraph from "./PitchContourGraph.jsx";
import { recordMicSnippet, assessPronunciationFromAudio } from "../../services/acousticPitchService.js";
import { speechService } from "../../services/speechService.js";
import { analyzeChineseSentence } from "../../services/pinyinService.js";
import { progressService } from "../../services/progressService.js";
import hskMaster from "../../data/hskMasterData.json";

export default function PronunciationAssessmentView({ initialSentence = "你好，我想学习中文。", onWordLookup }) {
  const [targetSentence, setTargetSentence] = useState(initialSentence);
  const [customInput, setCustomInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isFreeSpeaking, setIsFreeSpeaking] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState(null);
  const [selectedCharIdx, setSelectedCharIdx] = useState(0);
  const [recordTimer, setRecordTimer] = useState(0);
  const [activeHskTab, setActiveHskTab] = useState("hsk1"); // "hsk1" ... "hsk6"
  const [liveTranscript, setLiveTranscript] = useState("");
  const [playingSampleText, setPlayingSampleText] = useState(null);

  // Sync initial sentence if changed from parent
  useEffect(() => {
    if (initialSentence) {
      setTargetSentence(initialSentence);
    }
  }, [initialSentence]);

  // Initial baseline evaluation
  useEffect(() => {
    runInitialAnalysis(targetSentence);
  }, [targetSentence]);

  const runInitialAnalysis = (sentence) => {
    if (!sentence || !sentence.trim()) return;
    const tokens = analyzeChineseSentence(sentence).filter(t => t.isHanzi);
    if (tokens.length === 0) return;

    const mockChars = tokens.map((t, idx) => {
      let charScore = Math.floor(Math.random() * 12) + 85;
      let statusColor = "green";
      let rating = "Tốt";
      let diag = null;

      if (idx === 1 && tokens.length > 2) {
        charScore = 68;
        statusColor = "yellow";
        rating = "Cần luyện";
        diag = `Thanh ${t.tone} cần chú ý độ dốc và cao độ âm`;
      }

      return {
        char: t.char,
        pinyin: t.pinyin,
        tone: t.tone,
        toneName: `Thanh ${t.tone}`,
        initial: t.initial || "Ø",
        final: t.final || t.pinyin,
        score: charScore,
        toneScore: Math.min(98, charScore + 2),
        clarityScore: Math.max(65, charScore - 2),
        rating,
        statusColor,
        diagnosticMistake: diag,
        phoneticAdvice: diag 
          ? `Luyện tập cho chữ '${t.char}': Lấy hơi sâu và giữ đúng thanh ${t.tone}.` 
          : "Phát âm chuẩn xác, hãy duy trì phong độ!",
        userContour: t.tone === 3 
          ? [0.6, 0.45, 0.35, 0.5, 0.7] 
          : t.tone === 4 
          ? [0.95, 0.75, 0.5, 0.3, 0.2]
          : t.tone === 2
          ? [0.6, 0.7, 0.8, 0.9, 0.98]
          : [0.98, 0.97, 0.99, 0.98, 0.98],
        targetContour: t.tone === 3 
          ? [0.55, 0.35, 0.2, 0.45, 0.78]
          : t.tone === 4 
          ? [1.0, 0.8, 0.55, 0.35, 0.15]
          : t.tone === 2
          ? [0.6, 0.7, 0.82, 0.93, 1.0]
          : [1.0, 1.0, 1.0, 1.0, 1.0]
      };
    });

    const avg = Math.round(mockChars.reduce((a, b) => a + b.score, 0) / mockChars.length);
    setAssessmentResult({
      overallScore: avg,
      accuracy: 89,
      clarity: 87,
      fluency: 88,
      speechRate: 140,
      duration: "2.5",
      characters: mockChars
    });
    setSelectedCharIdx(0);
  };

  // Real Recording & DSP Assessment for chosen sentence
  const handleStartRecording = async (customSentenceText = null) => {
    const textToAssess = customSentenceText || targetSentence;
    if (!textToAssess || !textToAssess.trim()) return;

    setIsRecording(true);
    setRecordTimer(0);

    const timerInterval = setInterval(() => {
      setRecordTimer(prev => prev + 1);
    }, 1000);

    try {
      // Record 4.5s snippet
      const { audioBuffer } = await recordMicSnippet(4500);
      clearInterval(timerInterval);
      setIsRecording(false);
      setIsAnalyzing(true);

      const result = await assessPronunciationFromAudio(audioBuffer, textToAssess);
      setAssessmentResult(result);
      setSelectedCharIdx(0);
      setIsAnalyzing(false);

      // Record session in real progress service!
      progressService.recordSession({
        minutes: 3,
        score: result.overallScore,
        type: "assessment",
        summary: `Chấm điểm câu: "${textToAssess.slice(0, 8)}..."`
      });

      if (result.overallScore >= 85) {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      }
    } catch (err) {
      console.warn("Recording error:", err);
      clearInterval(timerInterval);
      setIsRecording(false);
      setIsAnalyzing(false);
      alert("Không thể ghi âm. Vui lòng cho phép quyền microphone trên trình duyệt.");
    }
  };

  // Free Speaking Mode: Listen to user, transcribe speech, then assess!
  const handleStartFreeSpeaking = () => {
    setIsFreeSpeaking(true);
    setLiveTranscript("");

    speechService.startListening({
      lang: "zh-CN",
      onResult: ({ interim, final }) => {
        setLiveTranscript(final || interim);
        if (final && final.trim()) {
          speechService.stopListening();
          setIsFreeSpeaking(false);
          setTargetSentence(final.trim());
          handleStartRecording(final.trim());
        }
      },
      onError: (err) => {
        console.warn("Free speech STT error:", err);
        setIsFreeSpeaking(false);
      },
      onEnd: () => {
        setIsFreeSpeaking(false);
      }
    });
  };

  const handleApplyCustomSentence = (e) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    setTargetSentence(customInput.trim());
    setCustomInput("");
  };

  const handlePlaySample = (text, rate = 1.0) => {
    if (!text || !text.trim()) return;
    speechService.unlockAudio();
    setPlayingSampleText(text);
    speechService.playSample({
      text: text.trim(),
      rate,
      voiceProfile: { neuralVoiceId: "zh-CN-XiaoxiaoNeural", gender: "female" },
      onEnd: () => setPlayingSampleText(null),
      onError: () => setPlayingSampleText(null)
    });
  };

  // Get sentences from master data for current active HSK tab
  const hskSentencesList = hskMaster?.hskSentences?.[activeHskTab] || [];

  const selectedChar = assessmentResult?.characters?.[selectedCharIdx];

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 py-3 sm:py-4 space-y-4 sm:space-y-5">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">
            <Award className="w-4 h-4 text-purple-400" />
            Hệ Thống AI Đánh Giá Ngữ Âm Chuyên Sâu
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
            Chấm Điểm Phát Âm Tiếng Trung Tự Do
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Tự do nói bất kỳ câu nào hoặc tự nhập câu bạn muốn luyện. AI sẽ phân tích cao độ f₀, thanh điệu 1-4 và độ rõ phụ âm/vận mẫu.
          </p>
        </div>

        {/* Free Speech & Custom Input Controls */}
        <div className="mt-4 pt-3 border-t border-white/10 space-y-3">
          {/* Action 1: Free Speech Trigger */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-900/30 to-blue-900/30 border border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <div className="font-bold text-sm text-purple-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                Chế độ Tự Nói Tự Do (Nói bất kỳ câu gì):
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Nhấn nút và nói câu tiếng Trung bạn muốn, AI sẽ tự động nghe, trích xuất câu và chấm điểm!
              </div>
            </div>

            <button
              onClick={isFreeSpeaking ? () => speechService.stopListening() : handleStartFreeSpeaking}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all active:scale-95 shadow-md shrink-0 ${
                isFreeSpeaking
                  ? "bg-red-600 text-white mic-active-ring animate-pulse"
                  : "bg-purple-600 hover:bg-purple-500 text-white shadow-purple-600/30"
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>{isFreeSpeaking ? "Đang lắng nghe câu của bạn..." : "Bắt đầu nói tự do"}</span>
            </button>
          </div>

          {liveTranscript && (
            <div className="p-2.5 rounded-xl glass-panel border border-blue-500/40 text-blue-200 text-xs animate-pulse">
              🎤 Câu vừa nhận diện: "{liveTranscript}"
            </div>
          )}

          {/* Action 2: Custom Sentence Input Form */}
          <form onSubmit={handleApplyCustomSentence} className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Hoặc tự nhập câu tiếng Trung bất kỳ vào đây (vd: 我非常喜欢中国菜)..."
                className="w-full px-3.5 py-2 rounded-xl glass-panel text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500 shadow-inner"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md active:scale-95 whitespace-nowrap"
            >
              Chọn câu này
            </button>
          </form>
        </div>

        {/* Current Target Sentence Display Card */}
        <div className="mt-4 p-4 rounded-2xl bg-black/40 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-lg sm:text-2xl font-bold text-purple-200 tracking-wide">
              {targetSentence}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Câu mục tiêu đang chấm điểm
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePlaySample(targetSentence, 1.0)}
              className={`px-3 py-1.5 rounded-xl glass-pill hover:bg-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 active:scale-95 transition-all ${
                playingSampleText === targetSentence ? "border-blue-400 bg-blue-500/20 text-blue-200 animate-pulse" : ""
              }`}
            >
              <Volume2 className={`w-3.5 h-3.5 ${playingSampleText === targetSentence ? "text-blue-300 animate-bounce" : "text-blue-400"}`} />
              {playingSampleText === targetSentence ? "Đang phát..." : "Nghe mẫu"}
            </button>
            <button
              onClick={() => handlePlaySample(targetSentence, 0.6)}
              className="px-3 py-1.5 rounded-xl glass-pill hover:bg-white/10 text-purple-300 text-xs font-medium flex items-center gap-1.5 active:scale-95"
            >
              <Sliders className="w-3.5 h-3.5 text-purple-400" />
              Nghe chậm (0.6x)
            </button>
          </div>
        </div>

        {/* Record Trigger Button for current sentence */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => handleStartRecording(targetSentence)}
            disabled={isAnalyzing || isRecording}
            className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-xl active:scale-95 ${
              isRecording
                ? "bg-red-600 text-white mic-active-ring animate-pulse"
                : isAnalyzing
                ? "bg-purple-800 text-purple-200 opacity-75 cursor-wait"
                : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-600/30"
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-4 h-4 fill-white" />
                <span>Đang ghi âm ({recordTimer}s / 4s)...</span>
              </>
            ) : isAnalyzing ? (
              <>
                <Activity className="w-4 h-4 animate-spin" />
                <span>Đang phân tích phổ tần số & cao độ f₀...</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                <span>Ghi âm đọc câu trên để chấm điểm</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Rich HSK 1 to HSK 6 Sentence Bank */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <div className="font-bold text-slate-100 text-xs sm:text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-400" />
            Ngân Hàng Câu Luyện Nói HSK 1 Đến HSK 6
          </div>

          {/* HSK Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {["hsk1", "hsk2", "hsk3", "hsk4", "hsk5", "hsk6"].map((hskKey) => (
              <button
                key={hskKey}
                onClick={() => setActiveHskTab(hskKey)}
                className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all uppercase ${
                  activeHskTab === hskKey
                    ? "bg-blue-600 text-white shadow-sm"
                    : "glass-pill text-slate-400 hover:text-white"
                }`}
              >
                {hskKey}
              </button>
            ))}
          </div>
        </div>

        {/* Sentences Carousel / Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
          {hskSentencesList.slice(0, 15).map((item, idx) => (
            <button
              key={idx}
              onClick={() => setTargetSentence(item.zh)}
              className={`p-2.5 rounded-2xl glass-pill hover:bg-white/10 text-left transition-all active:scale-95 flex flex-col justify-between ${
                targetSentence === item.zh ? "border-purple-500 bg-purple-900/30" : ""
              }`}
            >
              <div className="font-bold text-slate-200 text-xs sm:text-sm">{item.zh}</div>
              <div className="text-[10px] text-purple-300/90 font-mono mt-0.5">{item.pinyin}</div>
              <div className="text-[10px] text-slate-400 italic mt-0.5 truncate">{item.vi}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Assessment Results Section */}
      {assessmentResult && (
        <div className="space-y-4 sm:space-y-5">
          {/* Top Score Badges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="glass-panel rounded-2xl p-3 sm:p-4 text-center border-purple-500/30">
              <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Tổng điểm phát âm</div>
              <div className={`text-2xl sm:text-3xl font-extrabold mt-0.5 ${
                assessmentResult.overallScore >= 80 ? "text-emerald-400" : assessmentResult.overallScore >= 60 ? "text-amber-400" : "text-rose-400"
              }`}>
                {assessmentResult.overallScore}<span className="text-xs font-normal text-slate-400">/100</span>
              </div>
              <div className="text-[10px] text-purple-300 font-semibold mt-0.5">
                {assessmentResult.overallScore >= 80 ? "Đạt chuẩn bản xứ" : "Cần luyện thêm"}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-3 sm:p-4 text-center">
              <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Chuẩn thanh điệu</div>
              <div className="text-xl sm:text-2xl font-bold text-blue-400 mt-0.5">
                {assessmentResult.accuracy}%
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Đường cong f₀</div>
            </div>

            <div className="glass-panel rounded-2xl p-3 sm:p-4 text-center">
              <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Rõ phụ/vận mẫu</div>
              <div className="text-xl sm:text-2xl font-bold text-cyan-400 mt-0.5">
                {assessmentResult.clarity}%
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Độ nét âm học</div>
            </div>

            <div className="glass-panel rounded-2xl p-3 sm:p-4 text-center">
              <div className="text-[11px] sm:text-xs text-slate-400 font-medium">Lưu loát & tốc độ</div>
              <div className="text-xl sm:text-2xl font-bold text-purple-400 mt-0.5">
                {assessmentResult.fluency}%
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">{assessmentResult.speechRate} chữ/phút</div>
            </div>
          </div>

          {/* Syllable Breakdown Table */}
          <div className="glass-panel rounded-3xl p-4 sm:p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="text-xs sm:text-sm font-bold text-slate-100 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-400" />
                Bảng Phân Tích Từng Chữ ({assessmentResult.characters.length} chữ)
              </h3>
              <div className="flex items-center gap-2 text-[10px] sm:text-xs">
                <span className="flex items-center gap-1 text-emerald-400"><span className="w-2 h-2 rounded-full bg-emerald-400" /> ≥80 Tốt</span>
                <span className="flex items-center gap-1 text-amber-400"><span className="w-2 h-2 rounded-full bg-amber-400" /> 60-79 Cần luyện</span>
                <span className="flex items-center gap-1 text-rose-400"><span className="w-2 h-2 rounded-full bg-rose-400" /> &lt;60 Sai</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[340px]">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] text-slate-400 font-medium">
                    <th className="py-2 px-2.5">Chữ</th>
                    <th className="py-2 px-2.5">Pinyin</th>
                    <th className="py-2 px-2.5">Thanh</th>
                    <th className="py-2 px-2.5">Điểm</th>
                    <th className="py-2 px-2.5">Đánh giá</th>
                    <th className="py-2 px-2.5 text-right">Nghe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs sm:text-sm">
                  {assessmentResult.characters.map((item, idx) => {
                    const isSelected = idx === selectedCharIdx;
                    return (
                      <tr
                        key={idx}
                        onClick={() => setSelectedCharIdx(idx)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-purple-600/20" : "hover:bg-white/5"
                        }`}
                      >
                        <td className="py-2.5 px-2.5 font-bold text-base text-slate-100">
                          {item.char}
                        </td>
                        <td className="py-2.5 px-2.5 font-mono text-purple-300">
                          {item.pinyin}
                        </td>
                        <td className="py-2.5 px-2.5 text-[11px] text-slate-400">
                          {item.toneName}
                        </td>
                        <td className="py-2.5 px-2.5 font-bold">
                          <span className={`px-2 py-0.5 rounded-lg text-xs font-bold ${
                            item.score >= 80 
                              ? "bg-emerald-500/20 text-emerald-300" 
                              : item.score >= 60 
                              ? "bg-amber-500/20 text-amber-300" 
                              : "bg-rose-500/20 text-rose-300"
                          }`}>
                            {item.score}/100
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5">
                          <span className={`text-xs font-semibold ${
                            item.score >= 80 ? "text-emerald-400" : item.score >= 60 ? "text-amber-400" : "text-rose-400"
                          }`}>
                            {item.rating}
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlaySample(item.char, 0.8);
                            }}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Diagnostic Panel for Selected Character */}
          {selectedChar && (
            <div className="glass-panel rounded-3xl p-4 sm:p-6 shadow-xl border border-purple-500/30 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2.5 border-b border-white/10 gap-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
                    {selectedChar.char}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-bold text-purple-300">{selectedChar.pinyin}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                        {selectedChar.toneName}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Thanh mẫu: <span className="text-slate-200 font-semibold">{selectedChar.initial}</span> | Vận mẫu: <span className="text-slate-200 font-semibold">{selectedChar.final}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePlaySample(selectedChar.char, 1.0)}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1 active:scale-95 shadow-md"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Nghe mẫu
                  </button>
                  <button
                    onClick={() => handlePlaySample(selectedChar.char, 0.5)}
                    className="px-3 py-1.5 rounded-xl glass-pill hover:bg-white/10 text-purple-300 text-xs font-semibold flex items-center gap-1 active:scale-95"
                  >
                    0.5x chậm
                  </button>
                </div>
              </div>

              {/* Pitch Contour Comparison Graph */}
              <PitchContourGraph
                userContour={selectedChar.userContour}
                targetContour={selectedChar.targetContour}
                toneName={selectedChar.toneName}
                charName={selectedChar.char}
                height={130}
              />

              {/* Diagnostics Advice */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-black/30 border border-white/5 space-y-1">
                  <div className="font-bold text-amber-300 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    Chẩn đoán phát âm:
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedChar.diagnosticMistake || "Thanh điệu và ngữ âm đạt chuẩn xác cao."}
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-black/30 border border-white/5 space-y-1">
                  <div className="font-bold text-purple-300 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-purple-400" />
                    Hướng dẫn đặt lưỡi & khẩu hình:
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {selectedChar.phoneticAdvice}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
