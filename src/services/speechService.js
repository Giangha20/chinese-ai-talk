// Speech-to-Text (STT) and Neural Text-to-Speech (TTS) Engine
// Supports Microsoft Edge Neural Voices via /api/tts + Fallback to Device Web Speech API

class SpeechService {
  constructor() {
    this.synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    this.currentAudio = null;
    this.currentUtterance = null;
    this.isSpeaking = false;
    this.recognition = null;
    this.isListening = false;
    this.highlightInterval = null;
    this.highlightTimeout = null;
    this.activeSpeechId = 0;
    this.activeAbortController = null;
    this.syncRafId = null;
    this.activeObjectUrl = null;

    if (typeof window !== "undefined" && this.synth) {
      this.initVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.initVoices();
      }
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
   * Decode base64 MP3 payload into an object URL for instant clock-synced playback.
   */
  decodeBase64AudioUrl(base64Str) {
    const binary = atob(base64Str);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "audio/mpeg" });
    return URL.createObjectURL(blob);
  }

  /**
   * Speak Chinese text with distinct 12 Neural AI Voices & real WordBoundary clock synchronization
   */
  speak({
    text,
    voiceProfile = null,
    rate = 1.0,
    volume = 1.0,
    onStart = null,
    onBoundary = null,
    onEnd = null,
    onError = null,
    preferInstant = false
  }) {
    if (!text || !text.trim()) {
      if (onEnd) onEnd();
      return;
    }

    const cleanText = text.trim();

    // Cancel any previous playback or in-flight fetch immediately
    this.stopSpeaking();
    const mySpeechId = ++this.activeSpeechId;
    this.isSpeaking = true;

    const ttsMode = typeof window !== "undefined"
      ? localStorage.getItem("chinese_ai_tts_mode") || "neural"
      : "neural";

    if (ttsMode === "device_speech" || preferInstant) {
      this.speakFallbackWebSpeech({ text: cleanText, voiceProfile, rate, volume, onStart, onBoundary, onEnd, onError, speechId: mySpeechId });
      return;
    }

    const voiceKey = voiceProfile?.neuralVoiceId || voiceProfile?.id || "female_teacher";
    const clampedVolume = Math.max(0, Math.min(1.0, volume));

    // When UI requests word/character tracking, use /api/tts?timings=1 so text hops
    // strictly in lockstep with real Edge TTS WordBoundary timestamps + audio.currentTime.
    if (onBoundary) {
      this.speakWithTimedBoundaries({
        text: cleanText,
        voiceKey,
        voiceProfile,
        rate,
        volume: clampedVolume,
        onStart,
        onBoundary,
        onEnd,
        onError,
        speechId: mySpeechId
      });
      return;
    }

    // Standard fast MP3 streaming for standalone preview buttons
    const ttsUrl = `/api/tts?text=${encodeURIComponent(cleanText)}&voice=${encodeURIComponent(voiceKey)}&rate=${rate}`;
    const audio = new Audio();
    audio.preload = "auto";
    audio.src = ttsUrl;
    audio.volume = clampedVolume;
    this.currentAudio = audio;

    let hasStartedPlaying = false;
    const delayGuardTimer = setTimeout(() => {
      if (!hasStartedPlaying && this.isSpeaking && this.activeSpeechId === mySpeechId) {
        try {
          audio.pause();
          audio.src = "";
        } catch (e) {}
        this.currentAudio = null;
        this.speakFallbackWebSpeech({ text: cleanText, voiceProfile, rate, volume: clampedVolume, onStart, onBoundary, onEnd, onError, speechId: mySpeechId });
      }
    }, 2200);

    audio.onplay = () => {
      if (this.activeSpeechId !== mySpeechId) return;
      hasStartedPlaying = true;
      clearTimeout(delayGuardTimer);
      this.isSpeaking = true;
      if (onStart) onStart();
    };

    audio.onended = () => {
      clearTimeout(delayGuardTimer);
      if (this.activeSpeechId !== mySpeechId) return;
      this.isSpeaking = false;
      this.currentAudio = null;
      if (onEnd) onEnd();
    };

    audio.onerror = () => {
      clearTimeout(delayGuardTimer);
      if (this.activeSpeechId !== mySpeechId) return;
      this.speakFallbackWebSpeech({ text: cleanText, voiceProfile, rate, volume: clampedVolume, onStart, onBoundary, onEnd, onError, speechId: mySpeechId });
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        clearTimeout(delayGuardTimer);
        if (this.activeSpeechId !== mySpeechId) return;
        this.speakFallbackWebSpeech({ text: cleanText, voiceProfile, rate, volume: clampedVolume, onStart, onBoundary, onEnd, onError, speechId: mySpeechId });
      });
    }
  }

  /**
   * Fetch audio + exact WordBoundary metadata and drive highlight directly from audio.currentTime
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
    speechId
  }) {
    const controller = new AbortController();
    this.activeAbortController = controller;
    const timeoutId = setTimeout(() => controller.abort(), 3800);

    try {
      const url = `/api/tts?text=${encodeURIComponent(text)}&voice=${encodeURIComponent(voiceKey)}&rate=${rate}&timings=1`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);

      const payload = await res.json();
      if (this.activeSpeechId !== speechId || !this.isSpeaking) return;

      const objectUrl = this.decodeBase64AudioUrl(payload.audio);
      this.activeObjectUrl = objectUrl;

      const audio = new Audio(objectUrl);
      audio.volume = volume;
      audio.playbackRate = payload.playbackRate || 1.0;
      this.currentAudio = audio;

      const boundaries = Array.isArray(payload.boundaries) ? payload.boundaries : [];
      let lastCueSig = "";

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

      audio.onplay = () => {
        if (this.activeSpeechId !== speechId) return;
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
        if (this.syncRafId) cancelAnimationFrame(this.syncRafId);
        if (this.activeObjectUrl === objectUrl) {
          URL.revokeObjectURL(objectUrl);
          this.activeObjectUrl = null;
        }
        if (this.activeSpeechId !== speechId) return;
        this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onStart, onBoundary, onEnd, onError, speechId });
      };

      await audio.play();
    } catch (err) {
      clearTimeout(timeoutId);
      if (this.activeAbortController === controller) {
        this.activeAbortController = null;
      }
      if (this.activeSpeechId !== speechId || !this.isSpeaking) return;
      console.warn("Timed Neural TTS fallback to Web Speech API:", err?.message || err);
      this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onStart, onBoundary, onEnd, onError, speechId });
    }
  }

  /**
   * Mobile-optimized sample audio playback for Pronunciation Assessment
   * Solves the issue where some phones could play and some couldn't!
   */
  playSample({ text, rate = 1.0, voiceProfile = null, onStart = null, onEnd = null, onError = null }) {
    if (!text || !text.trim()) {
      if (onEnd) onEnd();
      return;
    }

    this.stopSpeaking();
    this.isSpeaking = true;

    // 1. Unlock Web Speech synth for iOS Safari / Android
    if (this.synth) {
      try {
        if (this.synth.paused) this.synth.resume();
      } catch (e) {}
    }

    // 2. Prepare or reuse mobile-compliant audio element
    let audio = document.getElementById("chinese_ai_mobile_audio");
    if (!audio) {
      audio = document.createElement("audio");
      audio.id = "chinese_ai_mobile_audio";
      audio.setAttribute("playsinline", "true");
      audio.setAttribute("webkit-playsinline", "true");
      audio.style.display = "none";
      document.body.appendChild(audio);
    }

    const voiceKey = voiceProfile?.neuralVoiceId || voiceProfile?.id || "female_teacher";
    const primaryUrl = `/api/tts?text=${encodeURIComponent(text.trim())}&voice=${encodeURIComponent(voiceKey)}&rate=${rate}`;
    const fallbackGoogleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=zh-CN&client=tw-ob&q=${encodeURIComponent(text.trim())}`;

    let started = false;
    let fallbackTried = false;

    const cleanup = () => {
      this.isSpeaking = false;
      this.currentAudio = null;
      if (onEnd) onEnd();
    };

    audio.onplay = () => {
      started = true;
      this.isSpeaking = true;
      if (onStart) onStart();
    };

    audio.onended = () => {
      cleanup();
    };

    const triggerWebSpeechFallback = () => {
      if (!this.isSpeaking) return;
      this.speakFallbackWebSpeech({
        text,
        voiceProfile: voiceProfile || { gender: "female" },
        rate,
        onEnd: cleanup,
        onError: cleanup
      });
    };

    audio.onerror = () => {
      if (!fallbackTried) {
        fallbackTried = true;
        audio.src = fallbackGoogleUrl;
        audio.play().catch(triggerWebSpeechFallback);
      } else {
        triggerWebSpeechFallback();
      }
    };

    // 800ms safety guard
    const guardTimer = setTimeout(() => {
      if (!started && this.isSpeaking) {
        triggerWebSpeechFallback();
      }
    }, 800);

    audio.src = primaryUrl;
    audio.playbackRate = Math.max(0.5, Math.min(2.0, rate));
    this.currentAudio = audio;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(err => {
        clearTimeout(guardTimer);
        console.warn("Mobile HTML5 Audio blocked, switching to Web Speech API:", err);
        triggerWebSpeechFallback();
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
    utterance.volume = volume;

    const zhVoices = this.getChineseVoices();
    if (zhVoices.length > 0) {
      if (voiceProfile?.gender === "male") {
        const maleVoice = zhVoices.find(v => 
          v.name.toLowerCase().includes("male") || 
          v.name.includes("Kangkang") || 
          v.name.includes("Danny") ||
          v.name.includes("Yun") ||
          v.name.includes("Zhiwei")
        );
        utterance.voice = maleVoice || zhVoices[0];
      } else {
        const femaleVoice = zhVoices.find(v => 
          v.name.toLowerCase().includes("female") || 
          v.name.includes("Huihui") || 
          v.name.includes("Yaoyao") || 
          v.name.includes("Xiao") ||
          v.name.includes("Ting-Ting")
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
    // Speak immediately! Zero delay (< 20ms)
    this.synth.speak(utterance);
  }

  stopSpeaking() {
    this.activeSpeechId++;
    if (this.activeAbortController) {
      try {
        this.activeAbortController.abort();
      } catch (e) {}
      this.activeAbortController = null;
    }
    if (this.syncRafId) {
      cancelAnimationFrame(this.syncRafId);
      this.syncRafId = null;
    }
    if (this.currentAudio) {
      this.currentAudio.onplay = null;
      this.currentAudio.ontimeupdate = null;
      this.currentAudio.onended = null;
      this.currentAudio.onerror = null;
      this.currentAudio.pause();
      this.currentAudio.src = "";
      this.currentAudio = null;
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

    if (this.isListening && this.recognition) {
      this.recognition.abort();
    }

    this.recognition = new SpeechRecognition();
    this.recognition.lang = lang;
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => {
      this.isListening = true;
    };

    this.recognition.onresult = event => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      if (onResult) {
        onResult({ interim, final });
      }
    };

    this.recognition.onerror = event => {
      this.isListening = false;
      if (onError) onError(event);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      if (onEnd) onEnd();
    };

    try {
      this.recognition.start();
    } catch (err) {
      console.warn("Recognition start error:", err);
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        // ignore
      }
      this.isListening = false;
    }
  }
}

export const speechService = new SpeechService();
