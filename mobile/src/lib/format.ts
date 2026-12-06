import type { Locale } from '@/domain/types';
import { intlLocale } from './i18n';

export function mmss(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const minutes = (sec: number) => Math.round(sec / 60);

export function shortDate(iso: string | Date, locale: Locale): string {
  return new Date(iso).toLocaleDateString(intlLocale(locale), { day: 'numeric', month: 'short' });
}

export function longDate(iso: string | Date, locale: Locale): string {
  return new Date(iso).toLocaleDateString(intlLocale(locale), { weekday: 'long', day: 'numeric', month: 'long' });
}

export const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

export function planMinutes(items: { sec: number; reps: number; restSec: number }[]): number {
  // Untimed items are estimated at 3 s per repetition.
  return Math.round(items.reduce((t, it) => t + (it.sec || it.reps * 3) + it.restSec, 0) / 60);
}
