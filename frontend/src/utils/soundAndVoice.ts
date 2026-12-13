import { Language } from '../types';

export type VoiceClipKey =
  | 'welcome'
  | 'step1'
  | 'step2'
  | 'step3'
  | 'step4'
  | 'step5'
  | 'step6'
  | 'doctor_proud';

let audioCtx: AudioContext | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let currentAudioEl: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak = 0.055,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffset + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

/** Soothing calm 2-note chime played when tapping buttons or voice helper */
export function playGentleChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, 440, 0, 0.25, 0.045, 'sine'); // A4
    playTone(ctx, 554.37, 0.12, 0.35, 0.045, 'sine'); // C#5
  } catch {
    // Ignore if audio blocked by browser policy
  }
}

/** Joyful calm anime-style healing sparkle arpeggio on booking confirmation */
export function playAnimeFanfare() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((n, idx) => {
      playTone(ctx, n, idx * 0.12, 0.4, 0.055, 'sine');
    });
  } catch {
    // Ignore if audio blocked
  }
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    loadVoices();
  };
}

export function stopSpeaking() {
  if (currentAudioEl) {
    currentAudioEl.pause();
    currentAudioEl.currentTime = 0;
    currentAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function speakWithBrowserTts(params: {
  text: string;
  fallbackEnText?: string;
  lang: Language;
  onStart?: () => void;
  onEnd?: () => void;
}) {
  const { text, fallbackEnText, lang, onStart, onEnd } = params;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = loadVoices();

  let utterance: SpeechSynthesisUtterance;
  if (lang === 'ta') {
    const taVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ta'));
    if (taVoice) {
      utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = taVoice;
      utterance.lang = taVoice.lang;
    } else {
      const enInVoice =
        voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      utterance = new SpeechSynthesisUtterance(fallbackEnText || text);
      if (enInVoice) {
        utterance.voice = enInVoice;
        utterance.lang = enInVoice.lang;
      } else {
        utterance.lang = 'en-IN';
      }
    }
  } else {
    const enVoice =
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    utterance = new SpeechSynthesisUtterance(text);
    if (enVoice) {
      utterance.voice = enVoice;
      utterance.lang = enVoice.lang;
    } else {
      utterance.lang = 'en-IN';
    }
  }

  utterance.rate = 0.86;
  utterance.pitch = 0.98;
  utterance.volume = 0.92;
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  onStart?.();
  synth.speak(utterance);
}

export function speakInstruction(params: {
  text: string;
  fallbackEnText?: string;
  lang: Language;
  voiceKey?: VoiceClipKey;
  isAuto?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}) {
  const { text, fallbackEnText, lang, voiceKey, isAuto = false, onStart, onEnd } = params;
  stopSpeaking();
  if (!isAuto) {
    playGentleChime();
  }

  if (voiceKey && typeof Audio !== 'undefined') {
    const audio = new Audio(`/audio/${lang}/${voiceKey}.mp3`);
    audio.volume = 0.92;
    currentAudioEl = audio;
    audio.onended = () => {
      if (currentAudioEl === audio) currentAudioEl = null;
      onEnd?.();
    };
    audio.onerror = () => {
      if (currentAudioEl === audio) currentAudioEl = null;
      if (!isAuto) speakWithBrowserTts({ text, fallbackEnText, lang, onStart, onEnd });
    };

    setTimeout(() => {
      if (currentAudioEl !== audio) return;
      onStart?.();
      audio.play().catch((err) => {
        if (currentAudioEl === audio) currentAudioEl = null;
        onEnd?.();
        if (!isAuto && err?.name !== 'NotAllowedError') {
          speakWithBrowserTts({ text, fallbackEnText, lang, onStart, onEnd });
        }
      });
    }, isAuto ? 60 : 180);
    return;
  }

  setTimeout(() => {
    speakWithBrowserTts({ text, fallbackEnText, lang, onStart, onEnd });
  }, isAuto ? 60 : 180);
}
