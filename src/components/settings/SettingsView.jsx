// Settings View Component
// Voice settings, Subtitle settings, Learning settings, Theme toggle, API Key configuration, Account data

import React, { useState, useEffect } from "react";
import { 
  Settings, Volume2, Type, Sliders, Moon, Sun, 
  Key, Shield, User, Trash2, Check, 
  Eye, EyeOff, UserPlus, Lock, LogOut, AlertCircle
} from "lucide-react";
import { speechService } from "../../services/speechService.js";
import { progressService } from "../../services/progressService.js";
import { DEFAULT_GEMINI_MODEL } from "../../services/aiService.js";
import { clearLearnerChatHistory } from "../../services/chatHistoryService.js";
import { changePassword } from "../../services/authService.js";

export default function SettingsView({
  currentUser,
  onLogout,
  settings,
  onUpdateSettings,
  currentVoice,
  allVoices,
  onSelectVoice,
  themeMode,
  onToggleTheme
}) {
  const [userNameInput, setUserNameInput] = useState(
    settings?.userName && settings.userName !== "Học Viên" ? settings.userName : ""
  );
  const [nameSavedBanner, setNameSavedBanner] = useState("");
  const [savedProfiles, setSavedProfiles] = useState(() => progressService.getSavedLearners());
  const [apiKeyInput, setApiKeyInput] = useState(settings?.apiKey || "");
  const [showApiKey, setShowApiKey] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Change Password Form State
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showPwFields, setShowPwFields] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");

  useEffect(() => {
    setUserNameInput(settings?.userName && settings.userName !== "Học Viên" ? settings.userName : "");
    setSavedProfiles(progressService.getSavedLearners());
  }, [settings?.userName]);

  const handleSaveLearnerName = (e) => {
    e.preventDefault();
    const cleaned = userNameInput.trim() || "Học Viên";
    onUpdateSettings({
      ...settings,
      userName: cleaned
    });
    setSavedProfiles(progressService.getSavedLearners());
    setNameSavedBanner(`Đã lưu tên người học: ${cleaned}`);
    setTimeout(() => setNameSavedBanner(""), 2500);
  };

  const handleSwitchProfile = (profile) => {
    const matchedVoice = allVoices.find(v => v.id === profile.voiceId);
    if (matchedVoice && onSelectVoice) {
      onSelectVoice(matchedVoice);
    }
    onUpdateSettings({
      ...settings,
      userName: profile.userName,
      hskLevel: profile.hskLevel || settings?.hskLevel || "HSK 2",
      voiceId: profile.voiceId || settings?.voiceId
    });
    setUserNameInput(profile.userName);
    setNameSavedBanner(`Đã chuyển sang hồ sơ: ${profile.userName}`);
    setTimeout(() => setNameSavedBanner(""), 2500);
  };

  const handleSaveApi = (e) => {
    e.preventDefault();
    const cleanedKey = apiKeyInput.trim();
    const detectedProvider = cleanedKey.startsWith("sk-") && !cleanedKey.startsWith("AIza") ? "openai" : "gemini";
    onUpdateSettings({
      ...settings,
      apiKey: cleanedKey,
      apiProvider: detectedProvider,
      geminiModel: settings?.geminiModel || DEFAULT_GEMINI_MODEL
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handlePreviewVoice = (voice) => {
    speechService.unlockAudio();
    speechService.speak({
      text: voice.previewText,
      voiceProfile: voice,
      rate: settings?.speechRate || 1.0
    });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");
    try {
      await changePassword({
        currentPassword: currentPw,
        newPassword: newPw,
        confirmPassword: confirmPw
      });
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
      setPwSuccess("Đã đổi mật khẩu thành công!");
      setTimeout(() => setPwSuccess(""), 3000);
    } catch (err) {
      setPwError(err.message || "Không thể đổi mật khẩu.");
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử trò chuyện và điểm số của hồ sơ hiện tại không?")) {
      localStorage.removeItem("chinese_ai_favorites");
      localStorage.removeItem("chinese_ai_history");
      clearLearnerChatHistory(settings?.userName || "Học Viên");
      progressService.clearCurrentLearnerProgress();
      alert("Đã xóa dữ liệu thành công!");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 py-4 space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl">
        <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">
          <Settings className="w-4 h-4 text-purple-400" />
          Tùy Chỉnh Ứng Dụng
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-slate-100">
          Cài Đặt Hệ Thống & Trải Nghiệm Học Tập
        </h2>
        <p className="text-xs md:text-sm text-slate-400 mt-1">
          Đặt tên người học riêng, tùy chỉnh giọng đọc AI, phụ đề song ngữ, trình độ HSK và khóa API.
        </p>
      </div>

      {/* 0. Learner Profile & Custom Name */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl space-y-4 border border-purple-500/25">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <User className="w-5 h-5 text-blue-400" />
            Hồ Sơ Người Học & Tên Cá Nhân
          </h3>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-semibold">
            Đang học: {settings?.userName || "Học Viên"}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Mỗi người học có thể đặt một tên riêng để AI chào hỏi cá nhân hóa và lưu tiến độ, chuỗi ngày học tách biệt ngay trên thiết bị.
        </p>

        <form onSubmit={handleSaveLearnerName} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            maxLength={32}
            value={userNameInput}
            onChange={(e) => setUserNameInput(e.target.value)}
            placeholder="Nhập tên của bạn (VD: Giang, Minh Anh, Tiểu Lan...)"
            aria-label="Tên người học"
            className="flex-1 px-4 py-2.5 rounded-xl glass-panel text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5 shrink-0"
          >
            <Check className="w-4 h-4" />
            Lưu tên người học
          </button>
        </form>

        {nameSavedBanner && (
          <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
            <Check className="w-4 h-4" /> {nameSavedBanner}
          </div>
        )}

        {savedProfiles.length > 0 && (
          <div className="pt-2 border-t border-white/5">
            <div className="text-[11px] font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-purple-400" />
              Chuyển nhanh hồ sơ người học đã lưu:
            </div>
            <div className="flex flex-wrap gap-2">
              {savedProfiles.map((profile) => {
                const isActive = (settings?.userName || "").toLowerCase() === profile.userName.toLowerCase();
                return (
                  <button
                    key={profile.userName}
                    type="button"
                    onClick={() => handleSwitchProfile(profile)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 flex items-center gap-1.5 border ${
                      isActive
                        ? "bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-500/30"
                        : "glass-pill border-white/10 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <span>{profile.userName}</span>
                    <span className="text-[10px] opacity-80">({profile.hskLevel || "HSK 2"})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 1. Voice Settings */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-white/10">
          <Volume2 className="w-5 h-5 text-purple-400" />
          1. Cài Đặt Giọng Nói AI Nam & Nữ
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Default Voice Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Giọng đọc mặc định:
              </label>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold">
                12 Giọng Neural AI
              </span>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {allVoices.map((v) => {
                const isSelected = v.id === currentVoice.id;
                return (
                  <div
                    key={v.id}
                    onClick={() => onSelectVoice(v)}
                    className={`p-2.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between text-xs ${
                      isSelected
                        ? "bg-purple-900/40 border-purple-500/60 text-purple-200 font-bold shadow-md"
                        : "glass-pill hover:bg-white/5 border-white/5 text-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{v.gender === "female" ? "👩" : "👨"}</span>
                      <div>
                        <div>{v.name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">{v.age} • Neural</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePreviewVoice(v);
                      }}
                      className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-purple-300 text-[11px] font-semibold flex items-center gap-1 active:scale-95"
                      title="Nghe thử giọng này"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Nghe thử
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Speed & Volume */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Tốc độ đọc mặc định ({settings?.speechRate || 1.0}x):
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((rate) => (
                  <button
                    key={rate}
                    onClick={() => onUpdateSettings({ ...settings, speechRate: rate })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      (settings?.speechRate || 1.0) === rate
                        ? "bg-purple-600 text-white shadow-md"
                        : "glass-pill text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Âm lượng giọng đọc: {settings?.volume || 100}%
              </label>
              <input
                type="range"
                min="20"
                max="100"
                value={settings?.volume || 100}
                onChange={(e) => onUpdateSettings({ ...settings, volume: Number(e.target.value) })}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Subtitle Settings */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-white/10">
          <Type className="w-5 h-5 text-blue-400" />
          2. Cài Đặt Phụ Đề Song Ngữ 3 Dòng
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {/* Toggle Pinyin */}
          <div className="p-3.5 rounded-2xl bg-black/30 border border-white/5 flex items-center justify-between">
            <div>
              <div className="font-bold text-xs text-slate-200">Hiện phiên âm Pinyin</div>
              <div className="text-[11px] text-slate-400">Hiển thị dấu thanh 1, 2, 3, 4</div>
            </div>
            <input
              type="checkbox"
              checked={settings?.showPinyin ?? true}
              onChange={(e) => onUpdateSettings({ ...settings, showPinyin: e.target.checked })}
              className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
            />
          </div>

          {/* Toggle Vietnamese */}
          <div className="p-3.5 rounded-2xl bg-black/30 border border-white/5 flex items-center justify-between">
            <div>
              <div className="font-bold text-xs text-slate-200">Hiện dịch tiếng Việt</div>
              <div className="text-[11px] text-slate-400">Bản dịch nghĩa song ngữ</div>
            </div>
            <input
              type="checkbox"
              checked={settings?.showVietnamese ?? true}
              onChange={(e) => onUpdateSettings({ ...settings, showVietnamese: e.target.checked })}
              className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
            />
          </div>

          {/* Toggle Word Highlight */}
          <div className="p-3.5 rounded-2xl bg-black/30 border border-white/5 flex items-center justify-between">
            <div>
              <div className="font-bold text-xs text-slate-200">Tô sáng từ đang đọc</div>
              <div className="text-[11px] text-slate-400">Đồng bộ theo giọng nói AI</div>
            </div>
            <input
              type="checkbox"
              checked={settings?.wordHighlight ?? true}
              onChange={(e) => onUpdateSettings({ ...settings, wordHighlight: e.target.checked })}
              className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Font size selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Kích thước chữ phụ đề:
          </label>
          <div className="flex gap-2">
            {[
              { id: "small", label: "Nhỏ (Compact)" },
              { id: "medium", label: "Vừa (Tiêu chuẩn)" },
              { id: "large", label: "Lớn (Dễ đọc)" }
            ].map((size) => (
              <button
                key={size.id}
                onClick={() => onUpdateSettings({ ...settings, fontSize: size.id })}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  (settings?.fontSize || "medium") === size.id
                    ? "bg-blue-600 text-white shadow-md"
                    : "glass-pill text-slate-300 hover:bg-white/10"
                }`}
              >
                {size.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Learning & Theme Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Learning Configuration */}
        <div className="glass-panel rounded-3xl p-5 shadow-xl space-y-3">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-white/10">
            <Sliders className="w-5 h-5 text-emerald-400" />
            3. Cài Đặt Trình Độ Học
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Trình độ HSK hiện tại:
            </label>
            <select
              value={settings?.hskLevel || "HSK 2"}
              onChange={(e) => onUpdateSettings({ ...settings, hskLevel: e.target.value })}
              className="w-full px-3 py-2 rounded-xl glass-panel text-xs text-white bg-black/40 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="HSK 1">HSK 1 (Nhập môn - 150 từ)</option>
              <option value="HSK 2">HSK 2 (Cơ bản - 300 từ)</option>
              <option value="HSK 3">HSK 3 (Trung cấp sơ bộ - 600 từ)</option>
              <option value="HSK 4">HSK 4 (Trung cấp vững - 1200 từ)</option>
              <option value="HSK 5">HSK 5 (Cao cấp - 2500 từ)</option>
              <option value="HSK 6">HSK 6 (Thành thạo - 5000 từ)</option>
              <option value="Native">Giao tiếp tự nhiên bản xứ</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Chế độ sửa lỗi:
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => onUpdateSettings({ ...settings, errorCorrectionMode: "gentle" })}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  (settings?.errorCorrectionMode || "detailed") === "gentle"
                    ? "bg-emerald-600/30 border-emerald-500 text-emerald-200 font-bold"
                    : "glass-pill border-white/5 text-slate-400"
                }`}
              >
                Nhẹ nhàng
                <span className="block text-[10px] text-slate-400 font-normal">Chỉ nhắc lỗi lớn</span>
              </button>
              <button
                onClick={() => onUpdateSettings({ ...settings, errorCorrectionMode: "detailed" })}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  (settings?.errorCorrectionMode || "detailed") === "detailed"
                    ? "bg-emerald-600/30 border-emerald-500 text-emerald-200 font-bold"
                    : "glass-pill border-white/5 text-slate-400"
                }`}
              >
                Nghiêm khắc (Khuyên dùng)
                <span className="block text-[10px] text-slate-400 font-normal">Sửa chi tiết thanh điệu</span>
              </button>
            </div>
          </div>
        </div>

        {/* Theme Settings */}
        <div className="glass-panel rounded-3xl p-5 shadow-xl space-y-3">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2 pb-2 border-b border-white/10">
            {themeMode === "dark" ? <Moon className="w-5 h-5 text-purple-400" /> : <Sun className="w-5 h-5 text-amber-400" />}
            4. Chế Độ Giao Diện
          </h3>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={() => onToggleTheme("dark")}
              className={`p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all ${
                themeMode === "dark"
                  ? "bg-purple-900/40 border-purple-500 text-purple-200 shadow-lg"
                  : "glass-pill border-white/5 text-slate-400"
              }`}
            >
              <Moon className="w-6 h-6 text-purple-400" />
              <div className="font-bold text-xs">Dark Mode (Tối)</div>
              <span className="text-[10px] text-slate-400">Không gian vũ trụ bảo vệ mắt</span>
            </button>

            <button
              onClick={() => onToggleTheme("light")}
              className={`p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all ${
                themeMode === "light"
                  ? "bg-blue-600/20 border-blue-500 text-blue-200 shadow-lg"
                  : "glass-pill border-white/5 text-slate-400"
              }`}
            >
              <Sun className="w-6 h-6 text-amber-400" />
              <div className="font-bold text-xs">Light Mode (Sáng)</div>
              <span className="text-[10px] text-slate-400">Nền trắng tinh tế nhẹ nhàng</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. AI & Cloud API Key Configuration */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl space-y-4 border border-purple-500/20">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Key className="w-5 h-5 text-purple-400" />
            5. Cấu Hình Công Nghệ AI (Tùy Chọn)
          </h3>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
            Đã tích hợp sẵn AI Sư phạm
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Ứng dụng đã có sẵn bộ động cơ AI Sư phạm thông minh hoạt động 100% không cần API key. Nếu bạn muốn kết nối thêm khóa API cá nhân (Google Gemini hoặc OpenAI), bạn có thể điền tại đây.
        </p>

        <form onSubmit={handleSaveApi} className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={showApiKey ? "text" : "password"}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Nhập Gemini API Key hoặc OpenAI API Key..."
                className="w-full px-4 py-2.5 rounded-xl glass-panel text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-3 text-slate-400 hover:text-white"
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md active:scale-95"
            >
              Lưu Key
            </button>
          </div>

          {savedSuccess && (
            <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Đã lưu API Key an toàn trong thiết bị của bạn!
            </div>
          )}

          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            Khóa API được lưu cục bộ trên trình duyệt/máy chủ của bạn, không bao giờ bị lộ ra ngoài.
          </div>
        </form>
      </div>

      {/* 5. Account, Change Password & Data Management */}
      <div className="glass-panel rounded-3xl p-5 md:p-6 shadow-xl space-y-4 border border-purple-500/20">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Lock className="w-5 h-5 text-purple-400" />
            6. Tài Khoản, Đổi Mật Khẩu & Dữ Liệu
          </h3>
          {currentUser && (
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold">
              @{currentUser.username}
            </span>
          )}
        </div>

        {currentUser?.isOfflineMode ? (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 leading-relaxed">
            Bạn đang dùng chế độ <span className="font-bold">Offline</span> trên ứng dụng iOS. Để sử dụng hoặc đổi mật khẩu tài khoản Google Firebase, hãy bấm nút <span className="font-bold">Đăng Xuất</span> bên dưới rồi đăng nhập / đăng ký tài khoản.
          </div>
        ) : (
        <form onSubmit={handleChangePassword} className="space-y-3 p-4 rounded-2xl bg-black/20 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-400" />
              Đổi Mật Khẩu Đăng Nhập
            </span>
            <button
              type="button"
              onClick={() => setShowPwFields(!showPwFields)}
              className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
            >
              {showPwFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPwFields ? "Ẩn" : "Hiện"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type={showPwFields ? "text" : "password"}
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="Mật khẩu hiện tại"
              autoComplete="current-password"
              className="w-full px-3.5 py-2 rounded-xl glass-panel text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
            <input
              type={showPwFields ? "text" : "password"}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Mật khẩu mới (từ 6 ký tự)"
              autoComplete="new-password"
              className="w-full px-3.5 py-2 rounded-xl glass-panel text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
            <input
              type={showPwFields ? "text" : "password"}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              autoComplete="new-password"
              className="w-full px-3.5 py-2 rounded-xl glass-panel text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          {pwError && (
            <div className="text-xs text-rose-400 font-medium flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}
          {pwSuccess && (
            <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>{pwSuccess}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md active:scale-95 transition-all"
            >
              Cập Nhật Mật Khẩu
            </button>
          </div>
        </form>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-300">
            Dữ liệu học tập: Đã lưu các buổi hội thoại, điểm phát âm và danh sách từ vựng.
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleClearHistory}
              className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 border border-rose-500/30"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa Lịch Sử Học
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-2 rounded-xl bg-slate-700/60 hover:bg-slate-600/80 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 border border-white/15"
              >
                <LogOut className="w-3.5 h-3.5 text-amber-300" />
                Đăng Xuất
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
