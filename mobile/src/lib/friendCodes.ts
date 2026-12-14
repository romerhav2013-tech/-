import { sha256 } from './sha256';
import { FRIEND_CODE_HASHES } from './friendCodes.data';

/**
 * Friends build (EXPO_PUBLIC_FRIENDS=1): Premium is locked, and a code from the owner unlocks it
 * on that device. The app ships only SHA-256 fingerprints of the codes, never the codes, so the
 * codes cannot be read out of the APK. Without a server a code is not tied to one person: a
 * friend who passes their code on shares it. Never set this flag for the store build (Google
 * Play requires its own billing and promo codes there).
 */
export const FRIENDS = process.env.EXPO_PUBLIC_FRIENDS === '1';

const SALT = 'ttcoach-friends-v1:';
/** Unambiguous code alphabet (no 0/O, 1/I/L). */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** "tt-ab3k 9xqz" → "AB3K9XQZ": case, spaces, dashes and the TT prefix don't matter. */
export function normalizeCode(input: string): string {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.startsWith('TT') && s.length === 10 ? s.slice(2) : s;
}

export function codeHash(code: string): string {
  return sha256(SALT + normalizeCode(code));
}

export function isFriendCode(input: string | null | undefined, hashes: readonly string[] = FRIEND_CODE_HASHES): boolean {
  if (!input) return false;
  const c = normalizeCode(input);
  if (c.length !== 8) return false;
  return hashes.includes(codeHash(c));
}
