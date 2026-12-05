// Mandatory Authentication Gate: Login, Register, Forgot Password & iOS-only Offline Button
import React, { useState } from "react";
import {
  LogIn, UserPlus, KeyRound, Lock, Eye, EyeOff,
  ShieldCheck, AlertCircle, ArrowRight, ArrowLeft,
  User, CheckCircle2, Sun, Moon, WifiOff
} from "lucide-react";
import {
  SECURITY_QUESTIONS,
  isNativeIosApp,
  isFirebaseEnabled,
  enterOfflineGuestMode,
  listAccountSummaries,
  loginUser,
  registerUser,
  getAccountRecoveryQuestion,
  resetPasswordWithRecovery,
  sendFirebasePasswordReset
} from "../../services/authService.js";

function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  show,
  onToggleShow,
  autoComplete = "current-password"
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-300 mb-1">
        {label}
      </label>
      <div className="relative">
        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full pl-10 pr-10 py-2.5 rounded-xl glass-panel text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className="absolute right-3 top-2.5 text-slate-400 hover:text-white p-0.5"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function AuthView({
  onAuthenticated,
  themeMode = "dark",
  onToggleTheme
}) {
  const showOfflineButton = isNativeIosApp();
  const firebaseActive = isFirebaseEnabled();
  const [accounts] = useState(() => listAccountSummaries());
  const [mode, setMode] = useState(() => (accounts.length > 0 ? "login" : "register")); // login | register | forgot
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login fields
  const [loginUsername, setLoginUsername] = useState(() => accounts[0]?.username || "");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Register fields
  const [regDisplayName, setRegDisplayName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regQuestion, setRegQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [regAnswer, setRegAnswer] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);

  // Forgot password fields
  const [forgotUsername, setForgotUsername] = useState("");
  const [recoveryInfo, setRecoveryInfo] = useState(null);
  const [recoveryAnswer, setRecoveryAnswer] = useState("");
  const [recoveryNewPw, setRecoveryNewPw] = useState("");
  const [recoveryConfirmPw, setRecoveryConfirmPw] = useState("");
  const [showRecoveryPw, setShowRecoveryPw] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg("");
    setInfoMsg("");
    if (nextMode === "forgot") {
      setRecoveryInfo(null);
      setRecoveryAnswer("");
      setRecoveryNewPw("");
      setRecoveryConfirmPw("");
      if (!forgotUsername && loginUsername) {
        setForgotUsername(loginUsername);
      }
    }
  };

  const handleEnterOffline = () => {
    const offlineUser = enterOfflineGuestMode();
    onAuthenticated(offlineUser);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setIsSubmitting(true);
    try {
      const user = await loginUser({
        username: loginUsername,
        password: loginPassword,
        remember: rememberMe
      });
      onAuthenticated(user);
    } catch (err) {
      setErrorMsg(err.message || "Đăng nhập thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setIsSubmitting(true);
    try {
      const user = await registerUser({
        displayName: regDisplayName,
        username: regUsername,
        password: regPassword,
        confirmPassword: regConfirmPassword,
        securityQuestion: regQuestion,
        securityAnswer: regAnswer,
        remember: true
      });
      onAuthenticated(user);
    } catch (err) {
      setErrorMsg(err.message || "Không thể tạo tài khoản.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFirebaseEmailReset = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setIsSubmitting(true);
    try {
      const res = await sendFirebasePasswordReset(forgotUsername);
      setInfoMsg(`Đã gửi email đặt lại mật khẩu tới ${res.email}. Hãy kiểm tra hộp thư (kể cả Spam) rồi đăng nhập lại!`);
    } catch (err) {
      setErrorMsg(err.message || "Không thể gửi email khôi phục.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLookupRecovery = (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    try {
      const info = getAccountRecoveryQuestion(forgotUsername);
      setRecoveryInfo(info);
    } catch (err) {
      setErrorMsg(err.message || "Không tìm thấy tài khoản.");
    }
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    try {
      const user = resetPasswordWithRecovery({
        username: recoveryInfo?.username || forgotUsername,
        securityAnswer: recoveryAnswer,
        newPassword: recoveryNewPw,
        confirmPassword: recoveryConfirmPw,
        autoLogin: true,
        remember: true
      });
      setInfoMsg("Đặt lại mật khẩu thành công! Đang vào Trang Chủ...");
      setTimeout(() => onAuthenticated(user), 350);
    } catch (err) {
      setErrorMsg(err.message || "Không thể đặt lại mật khẩu.");
    }
  };

  return (
    <div
      className={`h-[100dvh] flex flex-col overflow-y-auto relative transition-colors duration-300 ${
        themeMode === "light" ? "bg-slate-50 text-slate-900" : "bg-[#09090d] text-slate-100"
      }`}
      style={{
        paddingTop: "calc(env(safe-area-inset-top, 0px) + 1rem)",
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1.5rem)"
      }}
    >
      {/* Background Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-blue-600/15 blur-3xl" />
      </div>

      {/* Theme Toggle Corner Button */}
      <div className="relative z-10 max-w-md w-full mx-auto px-4 flex justify-end mb-2">
        {onToggleTheme && (
          <button
            type="button"
            onClick={() => onToggleTheme(themeMode === "dark" ? "light" : "dark")}
            className="p-2 rounded-xl glass-pill hover:bg-white/10 text-slate-300"
            title="Đổi giao diện Sáng / Tối"
          >
            {themeMode === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-500" />}
          </button>
        )}
      </div>

      {/* Auth Card Container */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-2">
        <div className="w-full max-w-md glass-panel rounded-3xl p-5 sm:p-7 shadow-2xl border border-purple-500/25 space-y-5">
          {/* App Branding */}
          <div className="text-center space-y-2">
            <img
              src="/app-icon.webp?v=2"
              alt="CHINESE AI TALK"
              className="w-16 h-16 mx-auto rounded-2xl shadow-xl shadow-purple-500/30 object-cover border border-purple-400/30"
            />
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              CHINESE AI TALK
            </h1>
            <p className="text-xs text-slate-400">
              {showOfflineButton
                ? "Đăng nhập, đăng ký hoặc chọn Offline để bắt đầu học"
                : "Đăng nhập hoặc đăng ký tài khoản để vào Trang Chủ"}
            </p>
          </div>

          {/* Mode Tabs: Login / Register (+ Offline ONLY on native iOS IPA!) */}
          {mode !== "forgot" && (
            <div className={`grid gap-1.5 p-1 rounded-2xl bg-black/25 border border-white/10 ${showOfflineButton ? "grid-cols-3" : "grid-cols-2"}`}>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`py-2 px-1.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1 transition-all ${
                  mode === "login"
                    ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Đăng Nhập</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`py-2 px-1.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1 transition-all ${
                  mode === "register"
                    ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Đăng Ký</span>
              </button>
              {showOfflineButton && (
                <button
                  type="button"
                  onClick={handleEnterOffline}
                  className="py-2 px-1.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1 bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 transition-all active:scale-95"
                  title="Vào học ngay không cần mạng hoặc tài khoản (chỉ có trên app IPA)"
                >
                  <WifiOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>Offline</span>
                </button>
              )}
            </div>
          )}

          {/* Error / Info Alerts */}
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              {!firebaseActive && accounts.length > 0 && (
                <div>
                  <div className="text-[11px] text-slate-400 mb-1.5">Tài khoản trên thiết bị:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {accounts.slice(0, 4).map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setLoginUsername(acc.username)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                          loginUsername.trim().toLowerCase() === acc.username
                            ? "bg-purple-600/30 border-purple-500 text-purple-200"
                            : "glass-pill border-white/10 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {acc.displayName} (@{acc.username})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="login-username" className="block text-xs font-semibold text-slate-300 mb-1">
                  {firebaseActive ? "Email đã đăng ký" : "Tên đăng nhập hoặc Email"}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="login-username"
                    type={firebaseActive ? "email" : "text"}
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder={firebaseActive ? "VD: ten@gmail.com" : "VD: giang hoặc email@domain.com"}
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-panel text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <PasswordInput
                id="login-password"
                label="Mật khẩu"
                value={loginPassword}
                onChange={setLoginPassword}
                placeholder="Nhập mật khẩu của bạn..."
                show={showLoginPw}
                onToggleShow={() => setShowLoginPw(!showLoginPw)}
                autoComplete="current-password"
              />

              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded accent-purple-500"
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-purple-400 hover:text-purple-300 font-semibold hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-95 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                <span>{isSubmitting ? "Đang xác thực..." : "Đăng Nhập Vào Học"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {accounts.length === 0 && (
                <p className="text-center text-[11px] text-slate-400 pt-1">
                  Chưa có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="text-purple-400 font-bold hover:underline"
                  >
                    Đăng ký ngay
                  </button>
                </p>
              )}
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === "register" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label htmlFor="reg-display" className="block text-xs font-semibold text-slate-300 mb-1">
                  Tên hiển thị học viên
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="reg-display"
                    type="text"
                    maxLength={32}
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder="VD: Giang, Minh Anh..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-panel text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-username" className="block text-xs font-semibold text-slate-300 mb-1">
                  {firebaseActive ? "Email (lưu trên Google Firebase)" : "Tên đăng nhập hoặc Email"}
                </label>
                <input
                  id="reg-username"
                  type={firebaseActive ? "email" : "text"}
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder={firebaseActive ? "VD: ten@gmail.com" : "Chữ không dấu, số (VD: giang20 hoặc email)"}
                  autoComplete="username"
                  className="w-full px-3.5 py-2.5 rounded-xl glass-panel text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PasswordInput
                  id="reg-password"
                  label="Mật khẩu (từ 6 ký tự)"
                  value={regPassword}
                  onChange={setRegPassword}
                  placeholder="Nhập mật khẩu..."
                  show={showRegPw}
                  onToggleShow={() => setShowRegPw(!showRegPw)}
                  autoComplete="new-password"
                />
                <PasswordInput
                  id="reg-confirm"
                  label="Nhập lại mật khẩu"
                  value={regConfirmPassword}
                  onChange={setRegConfirmPassword}
                  placeholder="Xác nhận..."
                  show={showRegPw}
                  onToggleShow={() => setShowRegPw(!showRegPw)}
                  autoComplete="new-password"
                />
              </div>

              {!firebaseActive && (
                <div className="p-3 rounded-2xl bg-black/20 border border-white/10 space-y-2">
                  <label htmlFor="reg-question" className="block text-[11px] font-semibold text-purple-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Câu hỏi bảo mật (dùng khi Quên mật khẩu)
                  </label>
                  <select
                    id="reg-question"
                    value={regQuestion}
                    onChange={(e) => setRegQuestion(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-panel text-xs text-slate-100 bg-black/40 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  >
                    {SECURITY_QUESTIONS.map((q) => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={regAnswer}
                    onChange={(e) => setRegAnswer(e.target.value)}
                    placeholder="Nhập câu trả lời bí mật (tối thiểu 2 ký tự)..."
                    className="w-full px-3 py-2 rounded-xl glass-panel text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-95 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isSubmitting ? "Đang tạo tài khoản..." : "Đăng Ký & Vào Trang Chủ"}</span>
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD VIEW */}
          {mode === "forgot" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <h2 className="text-sm sm:text-base font-bold text-slate-100 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  Khôi Phục Mật Khẩu
                </h2>
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Quay lại
                </button>
              </div>

              {firebaseActive ? (
                <form onSubmit={handleFirebaseEmailReset} className="space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Nhập Email bạn đã đăng ký. Hệ thống Google Firebase sẽ gửi liên kết đặt lại mật khẩu trực tiếp về hộp thư của bạn.
                  </p>
                  <div>
                    <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-300 mb-1">
                      Email tài khoản Firebase
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      value={forgotUsername}
                      onChange={(e) => setForgotUsername(e.target.value)}
                      placeholder="VD: ten@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl glass-panel text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 text-white font-bold text-sm shadow-lg active:scale-[0.99]"
                  >
                    {isSubmitting ? "Đang gửi email..." : "Gửi Email Đặt Lại Mật Khẩu"}
                  </button>
                </form>
              ) : !recoveryInfo ? (
                <form onSubmit={handleLookupRecovery} className="space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Nhập tên đăng nhập hoặc email bạn đã đăng ký để hiển thị câu hỏi bảo mật khôi phục tài khoản.
                  </p>
                  <div>
                    <label htmlFor="forgot-username" className="block text-xs font-semibold text-slate-300 mb-1">
                      Tên đăng nhập hoặc Email
                    </label>
                    <input
                      id="forgot-username"
                      type="text"
                      value={forgotUsername}
                      onChange={(e) => setForgotUsername(e.target.value)}
                      placeholder="Nhập tài khoản cần lấy lại..."
                      className="w-full px-3.5 py-2.5 rounded-xl glass-panel text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 text-white font-bold text-sm shadow-lg active:scale-[0.99]"
                  >
                    Tiếp Tục Khôi Phục
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetSubmit} className="space-y-3">
                  <div className="p-3 rounded-2xl bg-purple-900/25 border border-purple-500/30 space-y-1">
                    <div className="text-[11px] text-slate-400">
                      Tài khoản: <span className="text-purple-300 font-bold">{recoveryInfo.displayName} (@{recoveryInfo.username})</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-100">
                      Câu hỏi bảo mật: {recoveryInfo.securityQuestion}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="recovery-answer" className="block text-xs font-semibold text-slate-300 mb-1">
                      Câu trả lời bảo mật
                    </label>
                    <input
                      id="recovery-answer"
                      type="text"
                      value={recoveryAnswer}
                      onChange={(e) => setRecoveryAnswer(e.target.value)}
                      placeholder="Nhập câu trả lời bạn đã cài..."
                      className="w-full px-3.5 py-2.5 rounded-xl glass-panel text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <PasswordInput
                    id="recovery-new-pw"
                    label="Mật khẩu mới (tối thiểu 6 ký tự)"
                    value={recoveryNewPw}
                    onChange={setRecoveryNewPw}
                    placeholder="Nhập mật khẩu mới..."
                    show={showRecoveryPw}
                    onToggleShow={() => setShowRecoveryPw(!showRecoveryPw)}
                    autoComplete="new-password"
                  />

                  <PasswordInput
                    id="recovery-confirm-pw"
                    label="Xác nhận mật khẩu mới"
                    value={recoveryConfirmPw}
                    onChange={setRecoveryConfirmPw}
                    placeholder="Nhập lại mật khẩu mới..."
                    show={showRecoveryPw}
                    onToggleShow={() => setShowRecoveryPw(!showRecoveryPw)}
                    autoComplete="new-password"
                  />

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRecoveryInfo(null)}
                      className="px-4 py-2.5 rounded-xl glass-pill text-xs font-semibold text-slate-300"
                    >
                      Đổi tài khoản
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-blue-600 text-white font-bold text-sm shadow-lg active:scale-[0.99]"
                    >
                      Đặt Lại Mật Khẩu & Đăng Nhập
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5 pt-1 border-t border-white/10">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              {firebaseActive
                ? "Tài khoản đồng bộ trực tiếp qua Google Firebase Auth & Firestore"
                : "Bảo mật SHA-256 (sẵn sàng gắn Google Firebase theo FIREBASE_SETUP_GUIDE.md)"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
