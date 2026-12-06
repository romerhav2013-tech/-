import * as Speech from 'expo-speech';
import type { Locale } from '@/domain/types';
import { speechLanguage } from './i18n';

/** Voice announcements during workouts. Silently does nothing if TTS is unavailable. */
export function say(text: string, locale: Locale, enabled = true) {
  if (!enabled || !text) return;
  try {
    Speech.stop();
    Speech.speak(text, { language: speechLanguage(locale), rate: 1.0, pitch: 1.0 });
  } catch {
    /* no TTS engine */
  }
}

export function stopSpeech() {
  try {
    Speech.stop();
  } catch {
    /* ignore */
  }
}
