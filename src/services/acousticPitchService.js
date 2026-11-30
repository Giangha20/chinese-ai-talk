// Real Acoustic & Tone Pitch Contour DSP Engine
// Web Audio API Autocorrelation Pitch Tracker & Chinese Phonetic Assessment

import { TONE_DETAILS } from "../data/pinyinData.js";
import { analyzeChineseSentence } from "./pinyinService.js";

/**
 * Autocorrelation algorithm to detect fundamental frequency f0 (Hz) from PCM audio frame.
 * @param {Float32Array} buffer - PCM samples
 * @param {number} sampleRate - audio sample rate (e.g., 44100 or 48000)
 * @returns {number} pitch in Hz, or -1 if unvoiced / silence
 */
export function autoCorrelate(buffer, sampleRate) {
  const SIZE = buffer.length;
  let rms = 0;

  for (let i = 0; i < SIZE; i++) {
    const val = buffer[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / SIZE);

  // If signal is too quiet, it's silence/unvoiced
  if (rms < 0.015) {
    return -1;
  }

  // Trim silence from ends
  let r1 = 0;
  let r2 = SIZE - 1;
  const thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buffer[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buffer[SIZE - i]) < thres) {
      r2 = SIZE - i;
      break;
    }
  }

  const trimmed = buffer.slice(r1, r2);
  const c = new Float32Array(trimmed.length);

  // Autocorrelation computation
  for (let i = 0; i < trimmed.length; i++) {
    for (let j = 0; j < trimmed.length - i; j++) {
      c[i] = c[i] + trimmed[j] * trimmed[j + i];
    }
  }

  // Find first dip
  let d = 0;
  while (c[d] > c[d + 1]) {
    d++;
  }

  // Find peak after dip
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < trimmed.length; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }

  let T0 = maxpos;

  // Parabolic interpolation for sub-sample peak precision
  if (T0 > 0 && T0 < trimmed.length - 1) {
    const x1 = c[T0 - 1];
    const x2 = c[T0];
    const x3 = c[T0 + 1];
    const a = (x1 + x3 - 2 * x2) / 2;
    const b = (x3 - x1) / 2;
    if (a) {
      T0 = T0 - b / (2 * a);
    }
  }

  const pitch = sampleRate / T0;
  // Human vocal range: roughly 65 Hz to 500 Hz
  if (pitch >= 65 && pitch <= 500) {
    return pitch;
  }
  return -1;
}

/**
 * Calculate Zero Crossing Rate (ZCR) - detects fricatives like zh, ch, sh, z, c, s
 */
export function calculateZCR(buffer) {
  let count = 0;
  for (let i = 1; i < buffer.length; i++) {
    if ((buffer[i] >= 0 && buffer[i - 1] < 0) || (buffer[i] < 0 && buffer[i - 1] >= 0)) {
      count++;
    }
  }
  return count / buffer.length;
}

/**
 * Calculate RMS volume
 */
export function calculateRMS(buffer) {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.sqrt(sum / buffer.length);
}

/**
 * Analyze an recorded audio buffer against a target Chinese text.
 * Calculates real pitch contours, tone correlation, initial/final clarity, and feedback.
 * 
 * @param {AudioBuffer} audioBuffer - recorded audio
 * @param {string} targetText - Chinese sentence, e.g. "你好，我想学习中文。"
 * @returns {object} Assessment result with character breakdown, overall score, pitch contours
 */
export async function assessPronunciationFromAudio(audioBuffer, targetText) {
  const targetTokens = analyzeChineseSentence(targetText).filter(t => t.isHanzi);
  if (targetTokens.length === 0) {
    return {
      overallScore: 0,
      fluency: 0,
      clarity: 0,
      accuracy: 0,
      speed: 0,
      characters: []
    };
  }

  const sampleRate = audioBuffer.sampleRate;
  const channelData = audioBuffer.getChannelData(0);
  const totalDuration = audioBuffer.duration;

  // Extract pitch track over time (windows of 2048 samples, hop 512)
  const windowSize = 2048;
  const hopSize = 512;
  const rawPitches = [];
  const zcrList = [];
  const rmsList = [];

  for (let offset = 0; offset + windowSize < channelData.length; offset += hopSize) {
    const frame = channelData.slice(offset, offset + windowSize);
    const p = autoCorrelate(frame, sampleRate);
    const z = calculateZCR(frame);
    const r = calculateRMS(frame);

    rawPitches.push(p);
    zcrList.push(z);
    rmsList.push(r);
  }

  // Filter out silence frames and find active speech boundaries
  const activeFrames = [];
  for (let i = 0; i < rawPitches.length; i++) {
    if (rmsList[i] > 0.012) {
      activeFrames.push({
        index: i,
        time: (i * hopSize) / sampleRate,
        pitch: rawPitches[i],
        zcr: zcrList[i],
        rms: rmsList[i]
      });
    }
  }

  // Segment speech into chunks for each target character
  const numChars = targetTokens.length;
  const framesPerChar = Math.max(1, Math.floor(activeFrames.length / numChars));

  const charResults = [];
  let totalScoreSum = 0;
  let totalToneAccuracySum = 0;
  let totalClaritySum = 0;

  for (let i = 0; i < numChars; i++) {
    const token = targetTokens[i];
    const targetTone = token.tone || 5;
    const toneInfo = TONE_DETAILS[targetTone] || TONE_DETAILS[1];

    const startIdx = i * framesPerChar;
    const endIdx = Math.min(activeFrames.length, (i + 1) * framesPerChar);
    const charFrames = activeFrames.slice(startIdx, endIdx);

    // Extract valid pitch values in this segment
    const validPitches = charFrames.map(f => f.pitch).filter(p => p > 65);
    const meanZcr = charFrames.reduce((acc, f) => acc + f.zcr, 0) / Math.max(1, charFrames.length);
    const meanRms = charFrames.reduce((acc, f) => acc + f.rms, 0) / Math.max(1, charFrames.length);

    // Normalize pitch contour into 5 discrete points (0.0 to 1.0)
    let userContour = [0.5, 0.5, 0.5, 0.5, 0.5];
    let toneScore = 70;
    let diagnosticMistake = null;
    let phoneticAdvice = null;

    if (validPitches.length >= 2) {
      const minP = Math.min(...validPitches);
      const maxP = Math.max(...validPitches);
      const range = maxP - minP || 1;

      // Sample 5 points along valid pitches
      userContour = [0, 1, 2, 3, 4].map(idx => {
        const pIdx = Math.floor((idx / 4) * (validPitches.length - 1));
        const val = validPitches[pIdx];
        return Math.max(0.1, Math.min(1.0, (val - minP) / range));
      });

      // Calculate Pearson correlation / distance with target Tone pitchProfile
      const targetProfile = toneInfo.pitchProfile;
      let diffSum = 0;
      for (let k = 0; k < 5; k++) {
        diffSum += Math.abs(userContour[k] - targetProfile[k]);
      }
      const avgDiff = diffSum / 5;
      toneScore = Math.round(Math.max(35, Math.min(98, 100 - avgDiff * 65)));
    } else {
      // Voice unvoiced or too soft
      userContour = [0.4, 0.4, 0.4, 0.4, 0.4];
      toneScore = 55;
    }

    // Evaluate Initial & Final clarity based on spectral properties
    let clarityScore = 80;
    const isFricative = ["zh", "ch", "sh", "z", "c", "s", "x", "q", "j"].includes(token.initial);
    if (isFricative) {
      // Expect higher ZCR for affricates/fricatives
      if (meanZcr > 0.08) {
        clarityScore = Math.min(95, 78 + Math.round(meanZcr * 150));
      } else {
        clarityScore = 62;
        diagnosticMistake = `Âm đầu '${token.initial}' chưa đủ luồng ma sát`;
        phoneticAdvice = `Khẩu hình cho âm '${token.initial}': chú ý vị trí đặt đầu lưỡi và bật luồng hơi ra khe răng.`;
      }
    } else {
      clarityScore = Math.min(95, Math.max(65, 75 + Math.round(meanRms * 120)));
    }

    // Diagnostic based on tone
    if (toneScore < 75 && !diagnosticMistake) {
      if (targetTone === 1) {
        diagnosticMistake = "Thanh 1 bị hạ giọng ở cuối";
        phoneticAdvice = "Giữ cao độ 5-5 bằng phẳng như nốt Sol, không hạ giọng giống tiếng Việt.";
      } else if (targetTone === 2) {
        diagnosticMistake = "Thanh 2 chưa vút đủ cao";
        phoneticAdvice = "Vút từ mức 3 lên 5 thật thanh thoát, giống tiếng 'Hả?' ngạc nhiên.";
      } else if (targetTone === 3) {
        diagnosticMistake = "Thanh 3 chưa hạ đủ sâu xuống đáy giọng";
        phoneticAdvice = "Hạ giọng xuống thật trầm ở giữa âm rồi mới vút nhẹ lên.";
      } else if (targetTone === 4) {
        diagnosticMistake = "Thanh 4 chưa rơi dứt khoát 5-1";
        phoneticAdvice = "Giật mạnh dứt khoát từ trên cao rơi xuống vực, không nghẹn lại trong họng.";
      } else {
        diagnosticMistake = "Thanh nhẹ đọc quá nặng";
        phoneticAdvice = "Thanh nhẹ cần đọc thật ngắn, nhẹ và lướt qua.";
      }
    }

    // Total character score
    const finalCharScore = Math.round(0.55 * toneScore + 0.35 * clarityScore + 0.10 * 85);
    let rating = "Tốt";
    let statusColor = "green"; // green, yellow, red

    if (finalCharScore >= 80) {
      rating = "Tốt";
      statusColor = "green";
    } else if (finalCharScore >= 60) {
      rating = "Cần luyện";
      statusColor = "yellow";
    } else {
      rating = "Chưa rõ";
      statusColor = "red";
    }

    totalScoreSum += finalCharScore;
    totalToneAccuracySum += toneScore;
    totalClaritySum += clarityScore;

    charResults.push({
      char: token.char,
      pinyin: token.pinyin,
      tone: targetTone,
      toneName: toneInfo.name,
      initial: token.initial,
      final: token.final,
      score: finalCharScore,
      toneScore,
      clarityScore,
      rating,
      statusColor,
      diagnosticMistake,
      phoneticAdvice: phoneticAdvice || toneInfo.technique,
      userContour,
      targetContour: toneInfo.pitchProfile
    });
  }

  const overallScore = Math.round(totalScoreSum / numChars);
  const toneAccuracy = Math.round(totalToneAccuracySum / numChars);
  const clarity = Math.round(totalClaritySum / numChars);
  const speechRate = totalDuration > 0 ? (numChars / totalDuration) * 60 : 120; // chars per min
  const fluency = Math.min(98, Math.max(50, Math.round(85 - Math.abs(speechRate - 150) * 0.15)));

  return {
    overallScore,
    accuracy: toneAccuracy,
    clarity,
    fluency,
    speechRate: Math.round(speechRate),
    duration: totalDuration.toFixed(1),
    characters: charResults
  };
}

/**
 * Record audio stream from microphone and return both AudioBuffer and Blob
 */
export async function recordMicSnippet(durationMs = 4000) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });

  const mediaRecorder = new MediaRecorder(stream);
  const audioChunks = [];

  return new Promise((resolve, reject) => {
    mediaRecorder.ondataavailable = e => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      // Stop all tracks
      stream.getTracks().forEach(t => t.stop());

      const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
      const arrayBuffer = await audioBlob.arrayBuffer();

      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      try {
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        audioCtx.close();
        resolve({ audioBlob, audioBuffer });
      } catch (err) {
        audioCtx.close();
        reject(err);
      }
    };

    mediaRecorder.start();
    setTimeout(() => {
      if (mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
    }, durationMs);
  });
}
