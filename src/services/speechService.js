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
   * Speak Chinese text with distinct AI Voice (Instant 0ms latency by default, no delay)
   */
  speak({
    text,
    voiceProfile = null,
    rate = 1.0,
    volume = 1.0,
    onBoundary = null,
    onEnd = null,
    onError = null,
    preferInstant = true
  }) {
    if (!text || !text.trim()) {
      if (onEnd) onEnd();
      return;
    }

    // Stop any existing speech
    this.stopSpeaking();
    this.isSpeaking = true;

    // Check user preference (Default: Instant 0ms delay engine)
    const ttsMode = typeof window !== "undefined" 
      ? localStorage.getItem("chinese_ai_tts_mode") || "instant"
      : "instant";

    if (preferInstant && ttsMode !== "cloud_only") {
      // Instant 0ms speech using device/browser neural synthesizers
      this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onBoundary, onEnd, onError });
      return;
    }

    // Otherwise Cloud Neural TTS via /api/tts with low-latency 500ms safety guard
    const voiceKey = voiceProfile?.neuralVoiceId || voiceProfile?.id || "female_teacher";
    const ttsUrl = `/api/tts?text=${encodeURIComponent(text.trim())}&voice=${encodeURIComponent(voiceKey)}&rate=${rate}`;

    const audio = new Audio(ttsUrl);
    audio.volume = Math.max(0, Math.min(1.0, volume));
    this.currentAudio = audio;

    let hasStartedPlaying = false;

    // Safety guard: If cloud TTS takes > 550ms to buffer/stream, switch immediately to Instant 0ms engine!
    const delayGuardTimer = setTimeout(() => {
      if (!hasStartedPlaying && this.isSpeaking) {
        console.log("Cloud TTS network delay detected (>550ms), switching to Instant 0ms Engine");
        audio.pause();
        audio.src = "";
        this.currentAudio = null;
        this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onBoundary, onEnd, onError });
      }
    }, 550);

    // Estimate character boundary highlight during streaming
    const totalChars = Array.from(text.trim()).length;
    let timerStarted = false;

    audio.onplay = () => {
      hasStartedPlaying = true;
      clearTimeout(delayGuardTimer);
      this.isSpeaking = true;
      if (onBoundary && !timerStarted) {
        timerStarted = true;
        let charIndex = 0;
        const estimatedCharDuration = (audio.duration && audio.duration > 0) 
          ? (audio.duration * 1000) / totalChars 
          : (240 / rate);

        this.highlightInterval = setInterval(() => {
          if (!this.isSpeaking) {
            clearInterval(this.highlightInterval);
            return;
          }
          if (charIndex < totalChars) {
            onBoundary(charIndex);
            charIndex++;
          }
        }, estimatedCharDuration);
      }
    };

    audio.onended = () => {
      clearTimeout(delayGuardTimer);
      this.isSpeaking = false;
      this.currentAudio = null;
      if (this.highlightInterval) clearInterval(this.highlightInterval);
      if (onBoundary) onBoundary(-1);
      if (onEnd) onEnd();
    };

    audio.onerror = (err) => {
      clearTimeout(delayGuardTimer);
      console.warn("Neural TTS streaming network error, falling back to Web Speech API:", err);
      if (this.highlightInterval) clearInterval(this.highlightInterval);
      this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onBoundary, onEnd, onError });
    };

    audio.play().catch(playErr => {
      clearTimeout(delayGuardTimer);
      console.warn("Audio autoplay blocked or error, falling back to Web Speech API:", playErr);
      if (this.highlightInterval) clearInterval(this.highlightInterval);
      this.speakFallbackWebSpeech({ text, voiceProfile, rate, volume, onBoundary, onEnd, onError });
    });
  }

  /**
   * High-Performance Instant Speech Engine (0ms Delay, 12 Distinct Acoustically Calibrated Voices)
   */
  speakFallbackWebSpeech({
    text,
    voiceProfile,
    rate = 1.0,
    volume = 1.0,
    onBoundary,
    onEnd,
    onError
  }) {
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

    utterance.onboundary = event => {
      if (onBoundary && event.charIndex !== undefined) {
        onBoundary(event.charIndex);
      }
    };

    utterance.onstart = () => {
      this.isSpeaking = true;
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (onBoundary) onBoundary(-1);
      if (onEnd) onEnd();
    };

    utterance.onerror = (err) => {
      console.warn("Speech synthesis error:", err);
      this.isSpeaking = false;
      this.currentUtterance = null;
      if (onBoundary) onBoundary(-1);
      if (onError) onError(err);
      else if (onEnd) onEnd();
    };

    this.currentUtterance = utterance;
    // Speak immediately! Zero delay (< 20ms)
    this.synth.speak(utterance);
  }

  stopSpeaking() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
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
