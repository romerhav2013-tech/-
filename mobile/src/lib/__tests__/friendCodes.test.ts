import { createHash } from 'node:crypto';
import { sha256 } from '../sha256';
import { codeHash, isFriendCode, normalizeCode } from '../friendCodes';
import { FRIEND_CODE_HASHES } from '../friendCodes.data';

describe('sha256', () => {
  it('matches the standard test vectors', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('matches node crypto on long and non-ASCII input', () => {
    for (const s of ['x'.repeat(55), 'y'.repeat(56), 'z'.repeat(200), 'פורהנד טופספין 🏓']) {
      expect(sha256(s)).toBe(createHash('sha256').update(s, 'utf8').digest('hex'));
    }
  });
});

describe('friend codes', () => {
  it('normalizes the printed form', () => {
    expect(normalizeCode('tt-ab2c-de3f')).toBe('AB2CDE3F');
    expect(normalizeCode(' AB2C DE3F ')).toBe('AB2CDE3F');
  });
  it('accepts a listed code in any spelling and rejects others', () => {
    const hashes = [codeHash('AB2CDE3F')];
    expect(isFriendCode('tt-ab2c-de3f', hashes)).toBe(true);
    expect(isFriendCode('AB2CDE3G', hashes)).toBe(false);
    expect(isFriendCode('', hashes)).toBe(false);
  });
  it('ships fingerprints only', () => {
    expect(FRIEND_CODE_HASHES.length).toBeGreaterThan(0);
    for (const h of FRIEND_CODE_HASHES) expect(h).toMatch(/^[0-9a-f]{64}$/);
  });
});
