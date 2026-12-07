// Speech-to-Text (STT) and Neural Text-to-Speech (TTS) Engine
// Supports Microsoft Edge Neural Voices via /api/tts + Unlocked Mobile Audio (<audio> + AudioContext) + Device Fallback

const SILENT_WAV_URI = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

class SpeechService {
  constructor() {
    this.synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    this.currentAudio = null;
    this.sharedAudio = null;
    this.primerAudio = null;
    this.sharedAudioUnlocked = false;
    this.audioCtx = null;
    this.audioCtxUnlocked = false;
    this.synthUnlocked = false;
    this.currentSourceNode = null;
    this.currentUtterance = null;
    this.isSpeaking = false;
    this.recognition = null;
    this.recognitionSeq = 0;
    this.isListening = false;
    this.lastMicStopAt = 0;
    this.lastPlayTrigger = { key: "", at: 0 };
    this.highlightInterval = null;
    this.highlightTimeout = null;
    this.activeGuardTimer = null;
    this.activeSpeechId = 0;
    this.activeAbortController = null;
    this.syncRafId = null;
    this.activeObjectUrl = null;
    this.offlineManifest = null;
    this.offlineManifestPromise = null;
    this.apiAvailable = null;
    this.apiProbePromise = null;

    if (typeof window !== "undefined") {
      if (this.synth) {
        this.initVoices();
        if (this.synth.onvoiceschanged !== undefined) {
          this.synth.onvoiceschanged = () => this.initVoices();
        }
      }

      // Preload offline manifest & probe backend capability early so button taps can execute synchronously on mobile
      this.loadOfflineManifest();
      if (!this.isNativeApp() || this.getServerBaseUrl()) {
        this.probeTtsApi();
      } else {
        this.apiAvailable = false;
      }

      // Passive capture listener ensures mobile browsers (iOS Safari / Android Chrome)
      // unlock shared <audio>, AudioContext, and speechSynthesis on the very first touch.
      const handleFirstGesture = () => {
        this.unlockAudio();
      };
      window.addEventListener("touchstart", handleFirstGesture, { capture: true, passive: true });
      window.addEventListener("pointerdown", handleFirstGesture, { capture: true, passive: true });
      window.addEventListener("click", handleFirstGesture, { capture: true, passive: true });
    }
  }

  /**
   * Persistent mobile-compliant <audio> singleton reused across turns so iOS Safari / Android Chrome
   * preserves autoplay permission even after async fetch() or SpeechRecognition turns.
   */
  getSharedAudio() {
    if (typeof document === "undefined") return null;
    if (this.sharedAudio && document.body.contains(this.sharedAudio)) {
      return this.sharedAudio;
    }
    let audio = document.getElementById("chinese_ai_shared_audio");
    if (!audio) {
      audio = document.createElement("audio");
      audio.id = "chinese_ai_shared_audio";
      audio.setAttribute("playsinline", "true");
      audio.setAttribute("webkit-playsinline", "true");
      audio.preload = "auto";
      audio.style.display = "none";
      document.body.appendChild(audio);
    }
    this.sharedAudio = audio;
    return audio;
  }

  getAudioContext() {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx || this.audioCtx.state === "closed") {
      this.audioCtx = new AudioCtx();
    }
    return this.audioCtx;
  }

  getPrimerAudio() {
    if (typeof document === "undefined") return null;
    if (this.primerAudio && document.body.contains(this.primerAudio)) {
      return this.primerAudio;
    }
    let primer = document.getElementById("chinese_ai_primer_audio");
    if (!primer) {
      primer = document.createElement("audio");
      primer.id = "chinese_ai_primer_audio";
      primer.setAttribute("playsinline", "true");
      primer.setAttribute("webkit-playsinline", "true");
      primer.style.display = "none";
      document.body.appendChild(primer);
    }
    this.primerAudio = primer;
    return primer;
  }

  detachAudioElement(audio) {
    if (!audio) return;
    audio.onplay = null;
    audio.ontimeupdate = null;
    audio.onended = null;
    audio.onerror = null;
    try {
      audio.pause();
    } catch {
      // Ignore pause error
    }
  }

  isRapidDuplicatePlay(key) {
    const now = Date.now();
    if (this.isSpeaking && this.lastPlayTrigger.key === key && now - this.lastPlayTrigger.at < 260) {
      return true;
    }
    this.lastPlayTrigger = { key, at: now };
    return false;
  }

  /**
   * Unlock iOS Safari / Android Chrome audio channels synchronously during a user tap/click.
   * Uses a dedicated primer element so active/shared <audio> playback is never aborted or double-fired.
   */
  unlockAudio() {
    if (typeof window === "undefined") return;

    // 1. Unlock Web Audio API AudioContext
    try {
      const ctx = this.getAudioContext();
      if (ctx) {
        if (ctx.state !== "running") {
          ctx.resume().catch(() => {});
        }
        if (!this.audioCtxUnlocked) {
          const buf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.start(0);
          this.audioCtxUnlocked = true;
        }
      }
    } catch {
      // Ignore Web Audio lock errors on restricted frames
    }

    // 2. Unlock audio permission once via separate primer element (never touches this.sharedAudio!)
    try {
      const primer = this.getPrimerAudio();
      if (primer && !this.sharedAudioUnlocked) {
        this.sharedAudioUnlocked = true;
        primer.src = SILENT_WAV_URI;
        primer.volume = 0.001;
        const p = primer.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            try {
              primer.pause();
            } catch {
              // ignore
            }
          }).catch(() => {
            this.sharedAudioUnlocked = false;
          });
        }
      }
    } catch {
      // Ignore if called before first DOM mount
    }

    // 3. Unlock iOS SpeechSynthesis cleanly once
    try {
      if (this.synth) {
        if (this.synth.paused) this.synth.resume();
        if (!this.synthUnlocked && !this.isSpeaking) {
          const primer = new SpeechSynthesisUtterance("");
          primer.volume = 0;
          primer.lang = "zh-CN";
          this.synth.speak(primer);
          this.synthUnlocked = true;
        }
      }
    } catch {
      // Ignore speechSynthesis unlock errors
    }
  }

  initVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
  }

  getChineseVoices() {
    if (!this.synth) return [];
    if (!this.voices || this.voices.length === 0) {
      this.initVoices();
    }
    return (this.voices || []).filter(v => 
      v.lang.startsWith("zh") || 
      v.lang.includes("cmn") || 
      v.name.toLowerCase().includes("chinese")
    );
  }

  /**
   * Build fallback timeline aligned strictly to audio.duration when word boundaries are absent.
   */
  buildWeightedTimeline(text, duration) {
    const segs = [];
    let cursor = 0;
    let totalWeight = 0;
    for (const ch of text) {
      const len = ch.length;
      let weight = 1.0;
      if (/[，,、]/.test(ch)) weight = 1.35;
      else if (/[。？！.?!;；]/.test(ch)) weight = 1.85;
      else if (/\s/.test(ch)) weight = 0.4;
      segs.push({ charIndex: cursor, charLength: len, weight, startW: totalWeight });
      totalWeight += weight;
      cursor += len;
    }
    const safeDur = Number.isFinite(duration) && duration > 0 ? duration : Math.max(0.4, totalWeight * 0.22);
    return segs.map(s => ({
      start: (s.startW / Math.max(0.01, totalWeight)) * safeDur,
      end: ((s.startW + s.weight) / Math.max(0.01, totalWeight)) * safeDur,
      charIndex: s.charIndex,
      charLength: s.charLength
    }));
  }

  /**
   * Compute active highlight range & spoken frontier from actual audio playback clock.
   */
  resolveCueAtTime(text, boundaries, duration, currentTime) {
    const timeline = (boundaries && boundaries.length > 0)
      ? boundaries
      : this.buildWeightedTimeline(text, duration);

    if (timeline.length === 0) {
      return { activeStart: -1, activeEnd: -1, spokenUntil: -1 };
    }

    // Small 20ms lookahead compensates for display/render frame time so bounce lands on phoneme onset
    const t = Math.max(0, currentTime + 0.02);

    if (t < timeline[0].start) {
      return { activeStart: -1, activeEnd: -1, spokenUntil: -1 };
    }

    for (let i = 0; i < timeline.length; i++) {
      const b = timeline[i];
      if (t >= b.start && t <= b.end) {
        const seg = text.slice(b.charIndex, b.charIndex + b.charLength);
        if (b.charLength > 1 && /^[a-zA-Z'-]+$/.test(seg)) {
          return {
            activeStart: b.charIndex,
            activeEnd: b.charIndex + b.charLength - 1,
            spokenUntil: b.charIndex + b.charLength - 1
          };
        }
        const span = Math.max(0.02, b.end - b.start);
        const frac = Math.min(0.999, Math.max(0, (t - b.start) / span));
        const offset = Math.min(b.charLength - 1, Math.floor(frac * b.charLength));
        const idx = b.charIndex + offset;
        return { activeStart: idx, activeEnd: idx, spokenUntil: idx };
      }

      const next = timeline[i + 1];
      if (next && t > b.end && t < next.start) {
        return {
          activeStart: -1,
          activeEnd: -1,
          spokenUntil: Math.max(b.charIndex + b.charLength - 1, next.charIndex - 1)
        };
      }
    }

    // Past final spoken boundary (trailing punctuation/silence)
    return {
      activeStart: -1,
      activeEnd: -1,
      spokenUntil: Math.max(0, text.length - 1)
    };
  }

  /**
   * Decode base64 MP3 payload into raw bytes & object URL for clock-synced playback.
   */
  decodeBase64Bytes(base64Str) {
    const binary = atob(base64Str);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Play decoded MP3 bytes through unlocked Web Audio AudioContext (mobile autoplay backup)
   * with 60fps clock-locked WordBoundary karaoke sync.
   */
  async playViaAudioContext(bytes, {
    text,
    boundaries = [],
    playbackRate = 1.0,
    volume = 1.0,
    onStart = null,
    onBoundary = null,
    onEnd = null,
    onAudioBlocked = null,
    speechId
  }) {
    const ctx = this.getAudioContext();
    if (!ctx) throw new Error("AudioContext unavailable");

    if (ctx.state !== "running") {
      await ctx.resume();
    }
    if (this.activeSpeechId !== speechId || !this.isSpeaking) return;

    const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
    if (this.activeSpeechId !== speechId || !this.isSpeaking) return;

    if (ctx.state !== "running") {
      try {
        await ctx.resume();
      } catch {
        // Check again below
      }
    }
    if (ctx.state !== "running") {
      if (onAudioBlocked) onAudioBlocked();
      throw new Error("AudioContext suspended by browser autoplay policy");
    }

    const gainNode = ctx.createGain();
    gainNode.gain.value = volume;
    gainNode.connect(ctx.destination);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = playbackRate || 1.0;
    source.connect(gainNode);
    this.currentSourceNode = source;

    const startCtxTime = ctx.currentTime;
    let lastCueSig = "";

    const emitCurrentCue = () => {
      if (!this.isSpeaking || this.activeSpeechId !== speechId || !onBoundary) return;
      const elapsed = Math.max(0, (ctx.currentTime - startCtxTime) * (playbackRate || 1.0));
      const cue = this.resolveCueAtTime(text, boundaries, audioBuffer.duration, elapsed);
      const sig = `${cue.activeStart}:${cue.activeEnd}:${cue.spokenUntil}`;
      if (sig !== lastCueSig) {
        lastCueSig = sig;
        onBoundary(cue);
      }
    };

    source.onended = () => {
      if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
      this.syncRafId = null;
      if (this.currentSourceNode === source) {
        this.currentSourceNode = null;
      }
      if (this.activeSpeechId !== speechId) return;
      this.isSpeaking = false;
      if (onBoundary) onBoundary(null);
      if (onEnd) onEnd();
    };

    source.start(0);
    if (onStart) onStart();

    if (onBoundary) {
      const tick = () => {
        if (!this.isSpeaking || this.activeSpeechId !== speechId || this.currentSourceNode !== source) return;
        emitCurrentCue();
        this.syncRafId = requestAnimationFrame(tick);
      };
      emitCurrentCue();
      this.syncRafId = requestAnimationFrame(tick);
    }
  }

  /**
   * Detect Capacitor iOS/Android WebView vs hosted web server.
   */
  isNativeApp() {
    if (typeof window === "undefined") return false;
    const proto = window.location?.protocol || "";
    return proto === "capacitor:" || proto === "ionic:" || proto === "file:" || Boolean(window.Capacitor?.isNativePlatform?.());
  }

  getServerBaseUrl() {
    if (typeof localStorage === "undefined") return "";
    return (localStorage.getItem("chinese_ai_server_url") || "").replace(/\/+$/, "");
  }

  async probeTtsApi() {
    if (this.apiProbePromise) return this.apiProbePromise;
    if (typeof window === "undefined" || typeof fetch !== "function") return false;
    const serverBase = this.getServerBaseUrl();
    const url = serverBase ? `${serverBase}/api/health` : "/api/health";
    this.apiProbePromise = fetch(url, { signal: AbortSignal.timeout(1800) })
      .then(async (res) => {
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (!res.ok || !ct.includes("application/json")) {
          this.apiAvailable = false;
          return false;
        }
        const json = await res.json().catch(() => null);
        this.apiAvailable = Boolean(json && json.neuralVoices > 0);
        return this.apiAvailable;
      })
      .catch(() => {
        this.apiAvailable = false;
        return false;
      });
    return this.apiProbePromise;
  }

  resolveOfflineUrlFromManifest(manifest, text, voiceProfile = null) {
    if (!manifest || typeof manifest !== "object") return null;
    const clean = String(text || "").trim();
    if (!clean) return null;
    const noPunct = clean.replace(/[。？！?!.]+$/g, "");
    const neuralId = voiceProfile?.neuralVoiceId || "";
    const profileId = voiceProfile?.id || "";
    const gender = voiceProfile?.gender || "";
    const candidates = [
      neuralId ? `${neuralId}::${clean}` : "",
      neuralId ? `${neuralId}::${noPunct}` : "",
      profileId ? `${profileId}::${clean}` : "",
      gender ? `${gender}::${clean}` : "",
      gender ? `${gender}::${noPunct}` : "",
      clean,
      noPunct
    ].filter(Boolean);
    for (const key of candidates) {
      if (manifest[key]) return `/offline-audio/${manifest[key]}`;
    }
    return null;
  }

  getOfflineAudioUrlSync(text, voiceProfile = null) {
    return this.resolveOfflineUrlFromManifest(this.offlineManifest, text, voiceProfile);
  }

  async loadOfflineManifest() {
    if (this.offlineManifest) return this.offlineManifest;
    if (typeof window === "undefined" || typeof fetch !== "function") return null;
    if (!this.offlineManifestPromise) {
      this.offlineManifestPromise = fetch("/offline-audio/manifest.json")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          this.offlineManifest = data && typeof data === "object" ? data : {};
          return this.offlineManifest;
        })
        .catch(() => {
          this.offlineManifest = {};
          return this.offlineManifest;
        });
    }
    return this.offlineManifestPromise;
  }

  async getOfflineAudioUrl(text, voiceProfile = null) {
    const manifest = await this.loadOfflineManifest();
    return this.resolveOfflineUrlFromManifest(manifest, text, voiceProfile);
  }

  /**
   * Play pre-bundled offline Edge Neural MP3 file with AudioContext backup & iOS-safe rate lock.
   */
  async playOfflineBundledAudio(localUrl, { text, voiceProfile = null, rate = 1.0, volume = 1.0, onStart, onBoundary, onEnd, onError, speechId }) {
    const audio = this.getSharedAudio() || new Audio();
    this.detachAudioElement(audio);
    audio.setAttribute?.("playsinline", "true");
    audio.setAttribute?.("webkit-playsinline", "true");
    const targetRate = Number.isFinite(rate) ? Math.max(0.5, Math.min(2.0, rate)) : 1.0;
    const clampedVol = Math.max(0, Math.min(1.0, volume));
    audio.src = localUrl;
    audio.volume = clampedVol;
    audio.playbackRate = targetRate;
    this.currentAudio = audio;

    let started = false;
    let fallbackEntered = false;
    let lastCueSig = "";

    const emitCurrentCue = () => {
      if (!this.isSpeaking || this.activeSpeechId !== speechId || !onBoundary) return;
      const cue = this.resolveCueAtTime(text, [], audio.duration, audio.currentTime);
      const sig = `${cue.activeStart}:${cue.activeEnd}:${cue.spokenUntil}`;
      if (sig !== lastCueSig) {
        lastCueSig = sig;
        onBoundary(cue);
      }
    };

    const startSyncLoop = () => {
      if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
      const tick = () => {
        if (!this.isSpeaking || this.activeSpeechId !== speechId || audio.paused || audio.ended) return;
        emitCurrentCue();
        this.syncRafId = requestAnimationFrame(tick);
      };
      emitCurrentCue();
      this.syncRafId = requestAnimationFrame(tick);
    };

    const fallbackToWebAudioOrSpeech = async () => {
      if (started || fallbackEntered || this.activeSpeechId !== speechId || !this.isSpeaking) return;
      fallbackEntered = true;
      if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
      this.syncRafId = null;
      this.detachAudioElement(audio);
      this.currentAudio = null;
      try {
        const res = await fetch(localUrl);
        if (!res.ok || this.activeSpeechId !== speechId || !this.isSpeaking) {
          throw new Error("Offline MP3 fetch failed");
        }
        const buf = await res.arrayBuffer();
        await this.playViaAudioContext(new Uint8Array(buf), {
          text,
          boundaries: [],
          playbackRate: targetRate,
          volume: Math.max(0, Math.min(1.8, clampedVol * 1.25)),
          onStart,
          onBoundary,
          onEnd,
          speechId
        });
      } catch {
        if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
        this.speakFallbackWebSpeech({ text, voiceProfile, rate: targetRate, volume: clampedVol, onStart, onBoundary, onEnd, onError, speechId });
      }
    };

    audio.onloadedmetadata = () => {
      if (this.activeSpeechId === speechId) {
        audio.playbackRate = targetRate;
      }
    };
    audio.onplay = () => {
      if (fallbackEntered || this.activeSpeechId !== speechId) {
        this.detachAudioElement(audio);
        return;
      }
      started = true;
      audio.playbackRate = targetRate;
      this.sharedAudioUnlocked = true;
      this.isSpeaking = true;
      if (onStart) onStart();
      if (onBoundary) startSyncLoop();
    };
    audio.ontimeupdate = () => emitCurrentCue();
    audio.onended = () => {
      if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
      this.syncRafId = null;
      if (fallbackEntered || this.activeSpeechId !== speechId) return;
      this.isSpeaking = false;
      this.currentAudio = null;
      if (onBoundary) onBoundary(null);
      if (onEnd) onEnd();
    };
    audio.onerror = () => {
      fallbackToWebAudioOrSpeech();
    };

    try {
      await audio.play();
    } catch {
      await fallbackToWebAudioOrSpeech();
    }
  }

  /**
   * Resolve consistent Edge Neural voice key and /api/tts URL across playback and prefetch.
   */
  resolveVoiceKey(voiceProfile) {
    if (voiceProfile?.neuralVoiceId) return voiceProfile.neuralVoiceId;
    if (voiceProfile?.id) return voiceProfile.id;
    return voiceProfile?.gender === "male" ? "male_young" : "female_teacher";
  }

  buildTtsUrl(text, voiceKey, rate = 1.0, timings = false, voiceProfile = null) {
    const serverBase = this.getServerBaseUrl();
    const prefix = serverBase ? `${serverBase}` : "";
    let base = `${prefix}/api/tts?text=${encodeURIComponent(text)}&voice=${encodeURIComponent(voiceKey)}&rate=${rate}`;
    if (voiceProfile?.pitch) {
      base += `&pitch=${encodeURIComponent(voiceProfile.pitch)}`;
    }
    return timings ? `${base}&timings=1` : base;
  }

  /**
   * Warm server & browser HTTP cache non-blockingly for instant greeting or upcoming reply audio.
   */
  prefetch({ text, voiceProfile = null, rate = 1.0 }) {
    if (typeof window === "undefined" || typeof fetch !== "function") return;
    const cleanText = String(text || "").trim();
    if (!cleanText) return;
    if ((localStorage.getItem("chinese_ai_tts_mode") || "neural") === "device_speech") return;
    if (this.isNativeApp() && !this.getServerBaseUrl()) {
      this.loadOfflineManifest();
      return;
    }

    const voiceKey = this.resolveVoiceKey(voiceProfile);
    const url = this.buildTtsUrl(cleanText, voiceKey, rate, true, voiceProfile);
    fetch(url, { signal: AbortSignal.timeout(2500) }).catch(() => {});
  }

  /**
   * Calibrate neural TTS speed & pitch subtly to reflect emotional warmth or cheerfulness.
   */
  applyVoiceProsody(voiceProfile, baseRate = 1.0, voiceProsody = null) {
    if (!voiceProsody) return { effectiveProfile: voiceProfile, effectiveRate: baseRate };
    const mult = Number(voiceProsody.rateMultiplier || 1.0);
    const effectiveRate = Math.max(0.5, Math.min(2.0, Number((baseRate * mult).toFixed(2))));
    const deltaHz = Number(voiceProsody.pitchDeltaHz || 0);
    if (!deltaHz) {
      return { effectiveProfile: voiceProfile, effectiveRate };
    }
    const baseMatch = String(voiceProfile?.pitch || "+0Hz").match(/^([+-]?\d+)/);
    const baseHz = baseMatch ? Number(baseMatch[1]) : 0;
    const nextHz = Math.max(-10, Math.min(10, Math.round(baseHz + deltaHz)));
    const pitchStr = `${nextHz >= 0 ? "+" : ""}${nextHz}Hz`;
    return {
      effectiveProfile: { ...(voiceProfile || {}), pitch: pitchStr },
      effectiveRate
    };
  }

  /**
   * Speak Chinese text with distinct 12 Neural AI Voices & real WordBoundary clock synchronization
   */
  speak({
    text,
    voiceProfile = null,
    rate = 1.0,
    volume = 1.0,
    voiceProsody = null,
    onStart = null,
    onBoundary = null,
    onEnd = null,
    onError = null,
    onAudioBlocked = null,
    preferInstant = false
  }) {
    if (!text || !text.trim()) {
      if (onEnd) onEnd();
      return;
    }

    const cleanText = text.trim();
    const { effectiveProfile, effectiveRate } = this.applyVoiceProsody(voiceProfile, rate, voiceProsody);
    const voiceKey = this.resolveVoiceKey(effectiveProfile);
    if (this.isRapidDuplicatePlay(`speak|${cleanText}|${voiceKey}|${effectiveRate}`)) {
      return;
    }

    // Unlock mobile audio synchronously before stopping/fetching if called from a gesture
    this.unlockAudio();

    // Cancel any previous playback or in-flight fetch immediately
    this.stopSpeaking();
    const mySpeechId = ++this.activeSpeechId;
    this.isSpeaking = true;

    const ttsMode = typeof window !== "undefined"
      ? localStorage.getItem("chinese_ai_tts_mode") || "neural"
      : "neural";

    if (ttsMode === "device_speech" || preferInstant) {
      this.speakFallbackWebSpeech({ text: cleanText, voiceProfile: effectiveProfile, rate: effectiveRate, volume, onStart, onBoundary, onEnd, onError, speechId: mySpeechId });
      return;
    }

    const clampedVolume = Math.max(0, Math.min(1.0, volume));

    const shouldPreferLocal = (this.isNativeApp() && !this.getServerBaseUrl()) || this.apiAvailable === false;

    // On mobile Web (static Vercel without /api/tts) OR standalone iOS IPA: play synchronously from offline pack or OS voices!
    if (shouldPreferLocal) {
      if (this.tryLocalFirstPlayback({
        text: cleanText,
        voiceProfile: effectiveProfile,
        rate: effectiveRate,
        volume: clampedVolume,
        onStart,
        onBoundary,
        onEnd,
        onError,
        speechId: mySpeechId
      })) {
        return;
      }
    }

    // When UI tracks boundaries OR on mobile where preloaded AudioContext backup keeps sound guaranteed,
    // use /api/tts?timings=1 on desktop/mobile chat & interactive playback.
    if (onBoundary) {
      this.speakWithTimedBoundaries({
        text: cleanText,
        voiceKey,
        voiceProfile: effectiveProfile,
        rate: effectiveRate,
        volume: clampedVolume,
        onStart,
        onBoundary,
        onEnd,
        onError,
        onAudioBlocked,
        speechId: mySpeechId
      });
      return;
    }

    // Standalone preview / single phrase playback via shared mobile-unlocked <audio>
    const ttsUrl = this.buildTtsUrl(cleanText, voiceKey, effectiveRate, false, effectiveProfile);
    const audio = this.getSharedAudio() || new Audio();
    this.detachAudioElement(audio);
    audio.playbackRate = 1.0;
    audio.src = ttsUrl;
    audio.volume = clampedVolume;
    this.currentAudio = audio;

    let hasStartedPlaying = false;
    let fallbackClaimed = false;

    const tryFallbackViaFetchAudioCtx = async () => {
      try {
        const offlineUrl = await this.getOfflineAudioUrl(cleanText, effectiveProfile).catch(() => null);
        if (offlineUrl && this.activeSpeechId === mySpeechId && this.isSpeaking) {
          await this.playOfflineBundledAudio(offlineUrl, {
            text: cleanText,
            voiceProfile: effectiveProfile,
            rate: effectiveRate,
            volume: clampedVolume,
            onStart,
            onBoundary,
            onEnd,
            onError,
            speechId: mySpeechId
          });
          return;
        }
        const res = await fetch(`${ttsUrl}&timings=1`);
        if (!res.ok || this.activeSpeechId !== mySpeechId || !this.isSpeaking) {
          throw new Error("TTS fallback fetch unavailable");
        }
        const payload = await res.json();
        const bytes = this.decodeBase64Bytes(payload.audio);
        await this.playViaAudioContext(bytes, {
          text: cleanText,
          boundaries: [],
          playbackRate: payload.playbackRate || 1.0,
          volume: clampedVolume,
          onStart,
          onEnd,
          onAudioBlocked,
          speechId: mySpeechId
        });
      } catch {
        if (this.activeSpeechId !== mySpeechId || !this.isSpeaking) return;
        this.speakFallbackWebSpeech({ text: cleanText, voiceProfile: effectiveProfile, rate: effectiveRate, volume: clampedVolume, onStart, onBoundary, onEnd, onError, speechId: mySpeechId });
      }
    };

    const runFallbackOnce = (preferWebSpeechDirectly = false) => {
      if (hasStartedPlaying || fallbackClaimed || this.activeSpeechId !== mySpeechId || !this.isSpeaking) return;
      fallbackClaimed = true;
      clearTimeout(delayGuardTimer);
      this.detachAudioElement(audio);
      this.currentAudio = null;
      const syncOfflineUrl = this.getOfflineAudioUrlSync(cleanText, effectiveProfile);
      if (syncOfflineUrl) {
        this.playOfflineBundledAudio(syncOfflineUrl, {
          text: cleanText,
          voiceProfile: effectiveProfile,
          rate: effectiveRate,
          volume: clampedVolume,
          onStart,
          onBoundary,
          onEnd,
          onError,
          speechId: mySpeechId
        });
        return;
      }
      if (preferWebSpeechDirectly) {
        this.speakFallbackWebSpeech({ text: cleanText, voiceProfile: effectiveProfile, rate: effectiveRate, volume: clampedVolume, onStart, onBoundary, onEnd, onError, speechId: mySpeechId });
      } else {
        tryFallbackViaFetchAudioCtx();
      }
    };

    const delayGuardTimer = setTimeout(() => {
      runFallbackOnce(true);
    }, 3400);
    this.activeGuardTimer = delayGuardTimer;

    audio.onplay = () => {
      if (fallbackClaimed || this.activeSpeechId !== mySpeechId) {
        this.detachAudioElement(audio);
        return;
      }
      hasStartedPlaying = true;
      this.sharedAudioUnlocked = true;
      clearTimeout(delayGuardTimer);
      this.isSpeaking = true;
      if (onStart) onStart();
    };

    audio.onended = () => {
      clearTimeout(delayGuardTimer);
      if (fallbackClaimed || this.activeSpeechId !== mySpeechId) return;
      this.isSpeaking = false;
      this.currentAudio = null;
      if (onEnd) onEnd();
    };

    audio.onerror = () => {
      runFallbackOnce(true);
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        runFallbackOnce(false);
      });
    }
  }

  /**
   * Fetch audio + exact WordBoundary metadata and play using unlocked shared <audio> or AudioContext backup
   */
  async speakWithTimedBoundaries({
    text,
    voiceKey,
    voiceProfile,
    rate,
    volume,
    onStart,
    onBoundary,
    onEnd,
    onError,
    onAudioBlocked,
    speechId
  }) {
    const controller = new AbortController();
    this.activeAbortController = controller;
    const timeoutId = setTimeout(() => controller.abort(), 3800);

    try {
      const url = this.buildTtsUrl(text, voiceKey, rate, true, voiceProfile);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);

      const payload = await res.json();
      if (this.activeSpeechId !== speechId || !this.isSpeaking) return;

      // Give iOS Safari audio hardware up to 180ms after SpeechRecognition stops
      // so audio plays loudly out of the speaker rather than muted/earpiece.
      const elapsedSinceMic = Date.now() - (this.lastMicStopAt || 0);
      if (elapsedSinceMic < 180) {
        await new Promise(r => setTimeout(r, 180 - elapsedSinceMic));
        if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
      }

      const bytes = this.decodeBase64Bytes(payload.audio);
      const blob = new Blob([bytes], { type: "audio/mpeg" });
      const objectUrl = URL.createObjectURL(blob);
      this.activeObjectUrl = objectUrl;

      const boundaries = Array.isArray(payload.boundaries) ? payload.boundaries : [];
      const audio = this.getSharedAudio() || new Audio();
      audio.onplay = null;
      audio.ontimeupdate = null;
      audio.onended = null;
      audio.onerror = null;
      audio.src = objectUrl;
      audio.volume = volume;
      audio.playbackRate = payload.playbackRate || 1.0;
      this.currentAudio = audio;

      let lastCueSig = "";
      let startedViaHtmlAudio = false;
      let switchedToWebAudio = false;

      const emitCurrentCue = () => {
        if (!this.isSpeaking || this.activeSpeechId !== speechId) return;
        const cue = this.resolveCueAtTime(text, boundaries, audio.duration, audio.currentTime);
        const sig = `${cue.activeStart}:${cue.activeEnd}:${cue.spokenUntil}`;
        if (sig !== lastCueSig) {
          lastCueSig = sig;
          if (onBoundary) onBoundary(cue);
        }
      };

      const startSyncLoop = () => {
        if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
        const tick = () => {
          if (!this.isSpeaking || this.activeSpeechId !== speechId || audio.paused || audio.ended) {
            return;
          }
          emitCurrentCue();
          this.syncRafId = requestAnimationFrame(tick);
        };
        emitCurrentCue();
        this.syncRafId = requestAnimationFrame(tick);
      };

      const switchToWebAudioBuffer = async () => {
        if (switchedToWebAudio || startedViaHtmlAudio || this.activeSpeechId !== speechId || !this.isSpeaking) return;
        switchedToWebAudio = true;
        if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
        this.detachAudioElement(audio);
        this.currentAudio = null;
        if (this.activeObjectUrl === objectUrl) {
          URL.revokeObjectURL(objectUrl);
          this.activeObjectUrl = null;
        }
        try {
          await this.playViaAudioContext(bytes, {
            text,
            boundaries,
            playbackRate: payload.playbackRate || 1.0,
            volume,
            onStart,
            onBoundary,
            onEnd,
            onAudioBlocked,
            speechId
          });
        } catch {
          if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
          this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onStart, onBoundary, onEnd, onError, speechId });
        }
      };

      audio.onplay = () => {
        if (this.activeSpeechId !== speechId) return;
        startedViaHtmlAudio = true;
        this.sharedAudioUnlocked = true;
        this.isSpeaking = true;
        if (onStart) onStart();
        startSyncLoop();
      };

      audio.ontimeupdate = () => {
        emitCurrentCue();
      };

      audio.onended = () => {
        if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
        this.syncRafId = null;
        if (this.activeObjectUrl === objectUrl) {
          URL.revokeObjectURL(objectUrl);
          this.activeObjectUrl = null;
        }
        if (this.activeSpeechId !== speechId) return;
        this.isSpeaking = false;
        this.currentAudio = null;
        if (onBoundary) onBoundary(null);
        if (onEnd) onEnd();
      };

      audio.onerror = () => {
        if (startedViaHtmlAudio || this.activeSpeechId !== speechId) return;
        switchToWebAudioBuffer();
      };

      try {
        await audio.play();
      } catch (playErr) {
        console.warn("Shared <audio> blocked or interrupted on mobile, trying unlocked AudioContext:", playErr?.name || playErr);
        await switchToWebAudioBuffer();
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (this.activeAbortController === controller) {
        this.activeAbortController = null;
      }
      if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
      console.warn("Timed Neural TTS checking offline bundle then Web Speech API:", err?.message || err);
      const offlineUrl = await this.getOfflineAudioUrl(text, voiceProfile).catch(() => null);
      if (offlineUrl && this.activeSpeechId === speechId && this.isSpeaking) {
        try {
          await this.playOfflineBundledAudio(offlineUrl, { text, rate, volume, onStart, onBoundary, onEnd, speechId });
          return;
        } catch {
          // Fall through to Web Speech API
        }
      }
      if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
      this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onStart, onBoundary, onEnd, onError, speechId });
    }
  }

  /**
   * Shared offline-pack + synchronous mobile WebSpeech router used by both Assessment & Practice modes.
   * Returns true if playback was handled synchronously/locally without needing /api/tts.
   */
  tryLocalFirstPlayback({
    text,
    voiceProfile = null,
    rate = 1.0,
    volume = 1.0,
    onStart = null,
    onBoundary = null,
    onEnd = null,
    onError = null,
    speechId
  }) {
    const syncUrl = this.getOfflineAudioUrlSync(text, voiceProfile);
    if (syncUrl) {
      this.playOfflineBundledAudio(syncUrl, {
        text,
        voiceProfile,
        rate,
        volume,
        onStart,
        onBoundary,
        onEnd,
        onError,
        speechId
      });
      return true;
    }

    // If manifest hasn't loaded yet (ultra-rare first 100ms), resolve asynchronously first
    if (!this.offlineManifest && typeof window !== "undefined") {
      this.getOfflineAudioUrl(text, voiceProfile)
        .then((offlineUrl) => {
          if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
          if (offlineUrl) {
            return this.playOfflineBundledAudio(offlineUrl, {
              text,
              voiceProfile,
              rate,
              volume,
              onStart,
              onBoundary,
              onEnd,
              onError,
              speechId
            });
          }
          throw new Error("Not in offline pack");
        })
        .catch(() => {
          if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
          this.speakFallbackWebSpeech({ text, voiceProfile: voiceProfile || { gender: "female" }, rate, volume, onStart, onBoundary, onEnd, onError, speechId });
        });
      return true;
    }

    // Synchronously fire OS WebSpeech right inside the user tap so iOS Safari / Android Chrome preserves playback gesture!
    const hasOsVoiceOrOffline =
      this.getChineseVoices().length > 0 ||
      this.isNativeApp() ||
      (typeof navigator !== "undefined" && navigator.onLine === false);

    if (hasOsVoiceOrOffline) {
      this.speakFallbackWebSpeech({
        text,
        voiceProfile: voiceProfile || { gender: "female" },
        rate,
        volume,
        onStart,
        onBoundary,
        onEnd,
        onError,
        speechId
      });
      return true;
    }

    return false;
  }

  /**
   * Mobile-optimized sample audio playback for Pronunciation Assessment
   * Prioritizes bundled offline pack on static Web / iOS IPA, with AudioContext & synchronous WebSpeech fallbacks.
   */
  playSample({ text, rate = 1.0, voiceProfile = null, onStart = null, onEnd = null, onError = null }) {
    if (!text || !text.trim()) {
      if (onEnd) onEnd();
      return;
    }

    const cleanText = text.trim();
    const voiceKey = this.resolveVoiceKey(voiceProfile);
    if (this.isRapidDuplicatePlay(`sample|${cleanText}|${voiceKey}|${rate}`)) {
      return;
    }

    this.unlockAudio();
    this.stopSpeaking();
    const mySpeechId = ++this.activeSpeechId;
    this.isSpeaking = true;

    const handleSampleEnd = () => {
      if (this.activeSpeechId !== mySpeechId) return;
      this.isSpeaking = false;
      this.currentAudio = null;
      if (onEnd) onEnd();
    };
    const handleSampleError = (err) => {
      if (this.activeSpeechId !== mySpeechId) return;
      this.isSpeaking = false;
      this.currentAudio = null;
      if (onError) onError(err);
      else if (onEnd) onEnd();
    };

    const shouldPreferLocal = (this.isNativeApp() && !this.getServerBaseUrl()) || this.apiAvailable === false;
    if (shouldPreferLocal) {
      if (this.tryLocalFirstPlayback({
        text: cleanText,
        voiceProfile,
        rate,
        volume: 1.0,
        onStart,
        onEnd: handleSampleEnd,
        onError: handleSampleError,
        speechId: mySpeechId
      })) {
        return;
      }
    }

    const audio = this.getSharedAudio() || new Audio();
    this.detachAudioElement(audio);

    const primaryUrl = this.buildTtsUrl(cleanText, voiceKey, rate, false, voiceProfile);
    const fallbackGoogleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=zh-CN&client=tw-ob&q=${encodeURIComponent(cleanText)}`;

    let started = false;
    let fallbackTried = false;
    let settledToFallback = false;

    const cleanup = handleSampleEnd;

    const triggerWebSpeechFallback = () => {
      if (!this.isSpeaking || this.activeSpeechId !== mySpeechId) return;
      this.speakFallbackWebSpeech({
        text: cleanText,
        voiceProfile: voiceProfile || { gender: "female" },
        rate,
        onStart,
        onEnd: cleanup,
        onError: (err) => {
          if (onError) onError(err);
          else cleanup();
        },
        speechId: mySpeechId
      });
    };

    const trySampleViaAudioCtx = async () => {
      if (started || settledToFallback || this.activeSpeechId !== mySpeechId || !this.isSpeaking) return;
      settledToFallback = true;
      clearTimeout(guardTimer);
      this.detachAudioElement(audio);
      this.currentAudio = null;
      try {
        const offlineUrl = await this.getOfflineAudioUrl(cleanText, voiceProfile).catch(() => null);
        if (offlineUrl && this.activeSpeechId === mySpeechId && this.isSpeaking) {
          await this.playOfflineBundledAudio(offlineUrl, {
            text: cleanText,
            voiceProfile,
            rate,
            volume: 1.0,
            onStart,
            onEnd: cleanup,
            onError: handleSampleError,
            speechId: mySpeechId
          });
          return;
        }
        const res = await fetch(`${primaryUrl}&timings=1`);
        if (!res.ok || this.activeSpeechId !== mySpeechId || !this.isSpeaking) throw new Error("Sample TTS failed");
        const payload = await res.json();
        const bytes = this.decodeBase64Bytes(payload.audio);
        await this.playViaAudioContext(bytes, {
          text: cleanText,
          boundaries: [],
          playbackRate: payload.playbackRate || 1.0,
          volume: 1.0,
          onStart,
          onEnd: cleanup,
          speechId: mySpeechId
        });
      } catch {
        triggerWebSpeechFallback();
      }
    };

    audio.onplay = () => {
      if (settledToFallback || this.activeSpeechId !== mySpeechId) {
        this.detachAudioElement(audio);
        return;
      }
      started = true;
      clearTimeout(guardTimer);
      this.sharedAudioUnlocked = true;
      this.isSpeaking = true;
      if (onStart) onStart();
    };

    audio.onended = () => {
      clearTimeout(guardTimer);
      if (settledToFallback) return;
      cleanup();
    };

    audio.onerror = () => {
      clearTimeout(guardTimer);
      if (started || settledToFallback || this.activeSpeechId !== mySpeechId) return;
      if (!fallbackTried) {
        fallbackTried = true;
        audio.src = fallbackGoogleUrl;
        audio.play().catch(trySampleViaAudioCtx);
      } else {
        trySampleViaAudioCtx();
      }
    };

    // Guard for stalled network streams
    const guardTimer = setTimeout(() => {
      if (!started && !settledToFallback && this.isSpeaking && this.activeSpeechId === mySpeechId) {
        trySampleViaAudioCtx();
      }
    }, 3000);
    this.activeGuardTimer = guardTimer;

    audio.src = primaryUrl;
    audio.volume = 1.0;
    audio.playbackRate = 1.0;
    this.currentAudio = audio;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(err => {
        clearTimeout(guardTimer);
        console.warn("Mobile <audio> blocked on sample, using AudioContext:", err?.name || err);
        trySampleViaAudioCtx();
      });
    }
  }

  /**
   * High-Performance Instant Speech Engine (0ms Delay, 12 Distinct Acoustically Calibrated Voices)
   */
  speakFallbackWebSpeech({
    text,
    voiceProfile,
    rate = 1.0,
    volume = 1.0,
    onStart = null,
    onBoundary = null,
    onEnd = null,
    onError = null,
    speechId = null
  }) {
    const activeId = speechId ?? this.activeSpeechId;
    if (!this.synth) {
      this.isSpeaking = false;
      if (onEnd) onEnd();
      return;
    }

    // Cancel any hanging utterances
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "zh-CN";

    // 12 Distinct voice acoustic profiles with precise pitch & speed calibration
    let targetPitch = 1.0;
    let targetRate = rate;

    switch (voiceProfile?.id) {
      // 6 Male Voices
      case "male_young":
        targetPitch = 1.12;
        targetRate = rate * 1.04;
        break;
      case "male_mature":
        targetPitch = 0.76;
        targetRate = rate * 0.95;
        break;
      case "male_beijing":
        targetPitch = 0.96;
        targetRate = rate * 1.02;
        break;
      case "male_slow":
        targetPitch = 0.88;
        targetRate = rate * 0.82;
        break;
      case "male_native":
        targetPitch = 0.94;
        targetRate = rate * 1.0;
        break;
      case "male_taiwan":
        targetPitch = 1.08;
        targetRate = rate * 0.96;
        break;

      // 6 Female Voices
      case "female_teacher":
        targetPitch = 1.04;
        targetRate = rate * 1.0;
        break;
      case "female_cute":
        targetPitch = 1.34;
        targetRate = rate * 1.06;
        break;
      case "female_gentle":
        targetPitch = 0.96;
        targetRate = rate * 0.90;
        break;
      case "female_expressive":
        targetPitch = 1.15;
        targetRate = rate * 0.95;
        break;
      case "female_native":
        targetPitch = 1.02;
        targetRate = rate * 1.02;
        break;
      case "female_taiwan":
        targetPitch = 1.22;
        targetRate = rate * 0.98;
        break;

      default:
        targetPitch = voiceProfile?.gender === "male" ? 0.88 : 1.05;
        targetRate = rate;
    }

    utterance.pitch = targetPitch;
    utterance.rate = targetRate;
    utterance.volume = Math.max(0.05, Math.min(1.0, volume || 1.0));

    const zhVoices = this.getChineseVoices();
    if (zhVoices.length > 0) {
      if (voiceProfile?.gender === "male") {
        const maleVoice = zhVoices.find(v => 
          v.name.toLowerCase().includes("male") || 
          v.name.includes("Kangkang") || 
          v.name.includes("Danny") ||
          v.name.includes("Yun") ||
          v.name.includes("Zhiwei") ||
          v.name.includes("Li-Mu") ||
          v.name.includes("Yu-shu") ||
          v.name.includes("WanLung")
        );
        utterance.voice = maleVoice || zhVoices[0];
        if (!maleVoice) {
          utterance.pitch = Math.min(0.84, targetPitch);
        }
      } else {
        const femaleVoice = zhVoices.find(v => 
          v.name.toLowerCase().includes("female") || 
          v.name.includes("Huihui") || 
          v.name.includes("Yaoyao") || 
          v.name.includes("Xiao") ||
          v.name.includes("Ting-Ting") ||
          v.name.includes("Tingting") ||
          v.name.includes("Meijia") ||
          v.name.includes("Lili") ||
          v.name.includes("Hsiao")
        );
        utterance.voice = femaleVoice || zhVoices[0];
      }
    }

    let sawNativeBoundary = false;
    let fallbackTimeline = null;
    let startPerfMs = 0;

    utterance.onboundary = event => {
      if (this.activeSpeechId !== activeId || !this.isSpeaking) return;
      if (onBoundary && event.charIndex !== undefined) {
        sawNativeBoundary = true;
        if (this.syncRafId) {
          cancelAnimationFrame(this.syncRafId);
          this.syncRafId = null;
        }
        const len = Math.max(1, event.charLength || 1);
        onBoundary({
          activeStart: event.charIndex,
          activeEnd: event.charIndex + len - 1,
          spokenUntil: event.charIndex + len - 1
        });
      }
    };

    utterance.onstart = () => {
      if (this.activeSpeechId !== activeId) return;
      this.isSpeaking = true;
      startPerfMs = performance.now();
      if (onStart) onStart();

      // Some Android/iOS browser voices don't emit onboundary; backstop cleanly
      if (onBoundary) {
        this.highlightTimeout = setTimeout(() => {
          if (sawNativeBoundary || !this.isSpeaking || this.activeSpeechId !== activeId) return;
          const totalDurSec = Math.max(0.5, (text.length * 0.22) / Math.max(0.5, targetRate));
          fallbackTimeline = this.buildWeightedTimeline(text, totalDurSec);
          let lastSig = "";
          const tick = () => {
            if (!this.isSpeaking || this.activeSpeechId !== activeId || sawNativeBoundary) return;
            const elapsedSec = (performance.now() - startPerfMs) / 1000;
            const cue = this.resolveCueAtTime(text, fallbackTimeline, totalDurSec, elapsedSec);
            const sig = `${cue.activeStart}:${cue.activeEnd}:${cue.spokenUntil}`;
            if (sig !== lastSig) {
              lastSig = sig;
              onBoundary(cue);
            }
            if (elapsedSec < totalDurSec) {
              this.syncRafId = requestAnimationFrame(tick);
            }
          };
          tick();
        }, 320);
      }
    };

    utterance.onend = () => {
      if (this.highlightTimeout) {
        clearTimeout(this.highlightTimeout);
        this.highlightTimeout = null;
      }
      if (this.syncRafId) {
        cancelAnimationFrame(this.syncRafId);
        this.syncRafId = null;
      }
      if (this.activeSpeechId !== activeId) return;
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (onBoundary) onBoundary(null);
      if (onEnd) onEnd();
    };

    utterance.onerror = (err) => {
      console.warn("Speech synthesis error:", err);
      if (this.highlightTimeout) {
        clearTimeout(this.highlightTimeout);
        this.highlightTimeout = null;
      }
      if (this.syncRafId) {
        cancelAnimationFrame(this.syncRafId);
        this.syncRafId = null;
      }
      if (this.activeSpeechId !== activeId) return;
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (onBoundary) onBoundary(null);
      if (onError) onError(err);
      else if (onEnd) onEnd();
    };

    this.currentUtterance = utterance;
    // Speak immediately synchronously inside gesture stack! Zero delay (< 20ms)
    if (this.synth.paused) {
      try {
        this.synth.resume();
      } catch {
        // ignore resume warn
      }
    }
    this.synth.speak(utterance);
  }

  stopSpeaking() {
    this.activeSpeechId++;
    if (this.activeAbortController) {
      try {
        this.activeAbortController.abort();
      } catch {
        // Ignore abort errors
      }
      this.activeAbortController = null;
    }
    if (this.syncRafId) {
      cancelAnimationFrame(this.syncRafId);
      this.syncRafId = null;
    }
    if (this.currentSourceNode) {
      try {
        this.currentSourceNode.onended = null;
        this.currentSourceNode.stop();
        this.currentSourceNode.disconnect();
      } catch {
        // Ignore if already stopped
      }
      this.currentSourceNode = null;
    }
    if (this.currentAudio) {
      this.detachAudioElement(this.currentAudio);
      this.currentAudio = null;
    }
    if (this.activeGuardTimer) {
      clearTimeout(this.activeGuardTimer);
      this.activeGuardTimer = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
    if (this.highlightTimeout) {
      clearTimeout(this.highlightTimeout);
      this.highlightTimeout = null;
    }
    if (this.highlightInterval) {
      clearInterval(this.highlightInterval);
      this.highlightInterval = null;
    }
    if (this.synth) {
      this.synth.cancel();
      this.currentUtterance = null;
    }
    this.isSpeaking = false;
  }

  pauseSpeaking() {
    if (this.currentAudio && !this.currentAudio.paused) {
      this.currentAudio.pause();
    } else if (this.synth && this.isSpeaking) {
      this.synth.pause();
    }
  }

  resumeSpeaking() {
    if (this.currentAudio && this.currentAudio.paused) {
      this.currentAudio.play();
    } else if (this.synth && this.synth.paused) {
      this.synth.resume();
    }
  }

  /**
   * Start Speech-to-Text Recognition
   */
  startListening({
    lang = "zh-CN",
    onResult,
    onError,
    onEnd
  }) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (onError) onError(new Error("Trình duyệt không hỗ trợ Web Speech API nhận diện giọng nói."));
      return;
    }

    const mySeq = ++this.recognitionSeq;
    if (this.recognition) {
      this.recognition.onstart = null;
      this.recognition.onresult = null;
      this.recognition.onerror = null;
      this.recognition.onend = null;
      if (this.isListening) {
        try {
          this.recognition.abort();
        } catch {
          // ignore abort race
        }
      }
      this.isListening = false;
    }

    const rec = new SpeechRecognition();
    this.recognition = rec;
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let emittedFinal = false;

    rec.onstart = () => {
      if (this.recognitionSeq !== mySeq) return;
      this.isListening = true;
    };

    rec.onresult = event => {
      if (this.recognitionSeq !== mySeq) return;
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      if (final) {
        if (emittedFinal) return;
        emittedFinal = true;
      }

      if (onResult) {
        onResult({ interim, final });
      }
    };

    rec.onerror = event => {
      if (this.recognitionSeq !== mySeq) return;
      this.isListening = false;
      this.lastMicStopAt = Date.now();
      if (onError) onError(event);
    };

    rec.onend = () => {
      if (this.recognitionSeq !== mySeq) return;
      this.isListening = false;
      this.lastMicStopAt = Date.now();
      if (onEnd) onEnd();
    };

    try {
      rec.start();
    } catch (err) {
      console.warn("Recognition start error:", err);
    }
  }

  stopListening() {
    this.recognitionSeq++;
    if (this.recognition) {
      this.recognition.onstart = null;
      this.recognition.onresult = null;
      this.recognition.onerror = null;
      this.recognition.onend = null;
      if (this.isListening) {
        try {
          this.recognition.stop();
        } catch {
          // ignore
        }
      }
      this.isListening = false;
      this.lastMicStopAt = Date.now();
    }
  }
}

export const speechService = new SpeechService();
