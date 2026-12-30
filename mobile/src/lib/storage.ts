import AsyncStorage from '@react-native-async-storage/async-storage';

/** JSON helpers over AsyncStorage. All app data is stored locally first (offline-first). */
export const KEYS = {
  state: 'ttcoach:state:v1',
  teasers: 'ttcoach:teasers:v1',
  premiumDrills: 'ttcoach:premium-drills:v1',
  /** The umpire: the match being played, and the last finished ones. */
  matchLive: 'ttcoach:match-live:v1',
  matches: 'ttcoach:matches:v1',
  /** Stroke checks made on the phone. */
  strokeChecks: 'ttcoach:stroke-checks:v1',
} as const;

export async function loadJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function saveJSON(key: string, value: unknown) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function clearAll() {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}
