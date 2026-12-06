/**
 * Age gate. The app is for ages 12+. Users under 16 need verified parental consent
 * before any personal data leaves the device (cloud sync, AI coach, coach link,
 * purchases). Until then they can use the free features in local-only mode.
 */
export const MIN_AGE = 12;
export const CONSENT_AGE = 16;

export type AgeStatus = 'invalid' | 'tooYoung' | 'needsConsent' | 'adult';
export type ConsentStatus = 'not_required' | 'pending' | 'granted' | 'denied';

/** Whole years between a YYYY-MM-DD birth date and `now`. */
export function ageOn(birthDate: string, now: Date): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const check = new Date(y, mo - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== mo - 1 || check.getDate() !== d) return null;
  if (check.getTime() > now.getTime()) return null;
  let age = now.getFullYear() - y;
  if (now.getMonth() < mo - 1 || (now.getMonth() === mo - 1 && now.getDate() < d)) age--;
  return age;
}

export function ageStatus(birthDate: string, now: Date): AgeStatus {
  const age = ageOn(birthDate, now);
  if (age === null || age > 110) return 'invalid';
  if (age < MIN_AGE) return 'tooYoung';
  if (age < CONSENT_AGE) return 'needsConsent';
  return 'adult';
}

/** Can this user's data go to the cloud (sync, AI analysis, coach link, purchase)? */
export function cloudAllowed(status: AgeStatus, consent: ConsentStatus): boolean {
  if (status === 'adult') return true;
  if (status === 'needsConsent') return consent === 'granted';
  return false;
}

export const isValidEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
