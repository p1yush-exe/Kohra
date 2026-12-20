import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { LanguageCode } from '../types';

/**
 * Cross-platform voice co-pilot (TTS) + authentic Walkie-Talkie PTT radio chirps.
 * On AWS v0.1, voice output can optionally stream Amazon Polly neural audio.
 */
let webAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  const ctx = webAudioCtx ?? new Ctx();
  webAudioCtx = ctx;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function playRadioChirp(kind: 'ptt_start' | 'ptt_end' | 'notify') {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'ptt_start') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(1520, now + 0.07);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (kind === 'ptt_end') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else {
      // Gentle calm double chime for talk request inbox
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.1);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.29);
    }
  } catch {
    // Audio playback optional
  }
}

const LOCALE_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  pa: 'pa-IN',
  mr: 'mr-IN',
};

export function speakAdvisory(text: string, lang: LanguageCode = 'en') {
  try {
    Speech.stop();
    Speech.speak(text, {
      language: LOCALE_MAP[lang] || 'en-IN',
      rate: 0.94,
      pitch: 1.0,
    });
  } catch {
    // Fallback silently if TTS unavailable
  }
}

export function stopSpeaking() {
  try {
    Speech.stop();
  } catch {
    // noop
  }
}
