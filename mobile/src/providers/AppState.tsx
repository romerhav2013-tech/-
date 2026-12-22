import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { Locale, Plan, ProgramProgress, Session } from '@/domain/types';
import { DEFAULT_REMINDER_PREFS, type ReminderPrefs } from '@/domain/reminders';
import { newBadges, type BadgeDef } from '@/domain/gamification';
import { planDone, sessionCounts } from '@/domain/workoutEngine';
import { markSyncedIn, mergeRemoteIn } from '@/domain/syncRules';
import { sessionKey, getProgram, programCompletion } from '@/domain/programs';
import { applyDirection, deviceLocale, reloadApp, setI18nLocale } from '@/lib/i18n';
import { KEYS, loadJSON, saveJSON, clearAll } from '@/lib/storage';

/**
 * Local-first app state: settings and all training data live on the device
 * (AsyncStorage) and work offline and without an account. Cloud sync (premium /
 * coached athletes) copies sessions to Supabase in the background (lib/sync.ts).
 */

export type ThemeMode = 'system' | 'dark' | 'light';

export interface Settings {
  locale: Locale;
  themeMode: ThemeMode;
  voice: boolean;
  beeps: boolean;
  haptics: boolean;
  reminders: ReminderPrefs;
  onboarded: boolean;
  /** YYYY-MM-DD, collected at onboarding for the age gate. */
  birthDate: string | null;
  handedness: 'right' | 'left';
  /** Development only: pretend to be subscribed to explore premium screens. */
  devPremium: boolean;
  /**
   * Parental consent given on this device (builds without a server only). With a server,
   * consent is verified by email and stored on the profile instead.
   */
  parentConsent: { name: string; at: string } | null;
  /** Friends build only: the invite code that unlocked Premium on this device. */
  friendCode: string | null;
  /** Answers from sign-up. Kept on this device; used to pick the first plans. */
  profile: PlayerProfile | null;
  /** The player's own video per drill (a file in the app's storage), keyed by drill id. */
  drillVideos: Record<string, string>;
  /** The umpire calls the score aloud during a match (separate from the workout voice). */
  umpireVoice: boolean;
}

export interface PlayerProfile {
  name: string;
  email: string;
  grip: 'shake' | 'pen';
  level: 'new' | 'club' | 'advanced' | 'league';
  years: 'lt1' | '1to3' | '3to5' | 'gt5';
  style: 'attack' | 'defend' | 'allround' | 'unsure';
  goals: ('technique' | 'serve' | 'footwork' | 'fitness' | 'matches' | 'fun')[];
  perWeek: 1 | 2 | 3 | 4;
  minutes: 15 | 30 | 45 | 60;
}

export interface Data {
  sessions: Session[];
  programs: Record<string, ProgramProgress>;
  activeProgramId: string | null;
  badges: string[];
  /** The post-workout paywall is shown once. */
  paywallShown: boolean;
  aiAnalyses: number;
  lastPullAt: string | null;
}

interface Persisted {
  settings: Settings;
  data: Data;
}

const defaultSettings = (): Settings => ({
  locale: deviceLocale(),
  themeMode: 'system',
  voice: true,
  beeps: true,
  haptics: true,
  reminders: DEFAULT_REMINDER_PREFS,
  onboarded: false,
  birthDate: null,
  handedness: 'right',
  devPremium: false,
  parentConsent: null,
  friendCode: null,
  profile: null,
  drillVideos: {},
  umpireVoice: true,
});

const defaultData = (): Data => ({
  sessions: [],
  programs: {},
  activeProgramId: null,
  badges: [],
  paywallShown: false,
  aiAnalyses: 0,
  lastPullAt: null,
});

export interface WorkoutOutcome {
  badges: BadgeDef[];
  programFinished: boolean;
}

interface AppContextValue {
  ready: boolean;
  settings: Settings;
  data: Data;
  updateSettings: (patch: Partial<Settings>) => void;
  /** Switch language; reloads the app when the layout direction changes (RTL ↔ LTR). */
  changeLocale: (l: Locale) => Promise<void>;
  /** Save a finished workout; returns newly earned badges. */
  addSession: (s: Session) => WorkoutOutcome;
  updateSession: (id: string, patch: Partial<Session>) => void;
  /** Add sessions from other devices; `cursor` is the server time of the newest row seen. */
  mergeRemoteSessions: (remote: Session[], cursor: string | null) => void;
  /** Mark these uploaded sessions as synced, unless they changed while the upload ran. */
  markSynced: (uploaded: Session[]) => void;
  /** Remove the training data of the signed-in account from this device (on sign-out). */
  clearAccountData: () => void;
  startProgram: (programId: string) => void;
  stopProgram: () => void;
  markPaywallShown: () => void;
  incrementAi: () => void;
  completedWorkouts: number;
  /** Plan handed from a screen to the workout screen (kept in memory only). */
  pendingPlan: Plan | null;
  setPendingPlan: (p: Plan | null) => void;
  resetAll: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<Persisted>({ settings: defaultSettings(), data: defaultData() });
  const [pendingPlan, setPendingPlan] = useState<Plan | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load persisted state once.
  useEffect(() => {
    (async () => {
      const saved = await loadJSON<Persisted>(KEYS.state);
      if (saved) {
        setState({
          settings: { ...defaultSettings(), ...saved.settings, reminders: { ...DEFAULT_REMINDER_PREFS, ...saved.settings?.reminders } },
          data: { ...defaultData(), ...saved.data },
        });
      }
      // Make sure the layout direction matches the stored/device language (first launch on
      // native may need one reload; on web this just sets the document's dir).
      const locale = saved?.settings?.locale ?? defaultSettings().locale;
      // If the reload is unavailable we still continue (LTR) rather than hang on a blank screen.
      if (applyDirection(locale)) await reloadApp();
      setReady(true);
    })();
  }, []);

  // Keep the i18n module in sync before children render.
  setI18nLocale(state.settings.locale);
  if (Platform.OS === 'web') applyDirection(state.settings.locale);

  // Persist (debounced).
  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveJSON(KEYS.state, state), 300);
  }, [state, ready]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const changeLocale = useCallback(
    async (l: Locale) => {
      const next = { ...state, settings: { ...state.settings, locale: l } };
      await saveJSON(KEYS.state, next); // persist before a possible reload
      setState(next);
      if (applyDirection(l)) await reloadApp();
    },
    [state],
  );

  const addSession = useCallback(
    (session: Session): WorkoutOutcome => {
      const cur = state.data;
      const sessions = [...cur.sessions, session];
      let programs = cur.programs;
      let programFinished = false;
      let programsCompleted = Object.values(cur.programs).filter((p) => {
        const prog = getProgram(p.programId);
        return prog && programCompletion(prog, p) >= 1;
      }).length;

      if (session.programId && session.week && session.day && cur.programs[session.programId] && planDone(session)) {
        const p = cur.programs[session.programId];
        const key = sessionKey(session.week, session.day);
        const updated = { ...p, completed: p.completed.includes(key) ? p.completed : [...p.completed, key] };
        programs = { ...cur.programs, [session.programId]: updated };
        const prog = getProgram(session.programId);
        if (prog && programCompletion(prog, updated) >= 1 && programCompletion(prog, p) < 1) {
          programFinished = true;
          programsCompleted++;
        }
      }
      const earned = newBadges(sessions, cur.badges, { aiAnalyses: cur.aiAnalyses, programsCompleted });
      setState((s) => ({
        ...s,
        data: { ...s.data, sessions, programs, badges: [...s.data.badges, ...earned.map((b) => b.id)] },
      }));
      return { badges: earned, programFinished };
    },
    [state.data],
  );

  const updateSession = useCallback((id: string, patch: Partial<Session>) => {
    setState((s) => ({
      ...s,
      data: { ...s.data, sessions: s.data.sessions.map((x) => (x.id === id ? { ...x, ...patch, synced: false } : x)) },
    }));
  }, []);

  const mergeRemoteSessions = useCallback((remote: Session[], cursor: string | null) => {
    setState((s) => ({
      ...s,
      data: { ...s.data, sessions: mergeRemoteIn(s.data.sessions, remote), lastPullAt: cursor ?? s.data.lastPullAt },
    }));
  }, []);

  const markSynced = useCallback((uploaded: Session[]) => {
    setState((s) => ({ ...s, data: { ...s.data, sessions: markSyncedIn(s.data.sessions, uploaded) } }));
  }, []);

  const clearAccountData = useCallback(() => {
    setState((s) => ({ ...s, data: defaultData() }));
  }, []);

  const startProgram = useCallback((programId: string) => {
    setState((s) => ({
      ...s,
      data: {
        ...s.data,
        activeProgramId: programId,
        programs: s.data.programs[programId]
          ? s.data.programs
          : { ...s.data.programs, [programId]: { programId, startedAt: new Date().toISOString(), completed: [] } },
      },
    }));
  }, []);

  const stopProgram = useCallback(() => setState((s) => ({ ...s, data: { ...s.data, activeProgramId: null } })), []);
  const markPaywallShown = useCallback(() => setState((s) => ({ ...s, data: { ...s.data, paywallShown: true } })), []);
  const incrementAi = useCallback(
    () => setState((s) => ({ ...s, data: { ...s.data, aiAnalyses: s.data.aiAnalyses + 1 } })),
    [],
  );

  const resetAll = useCallback(async () => {
    await clearAll();
    setState((s) => ({ settings: { ...defaultSettings(), locale: s.settings.locale }, data: defaultData() }));
  }, []);

  const completedWorkouts = useMemo(() => state.data.sessions.filter(sessionCounts).length, [state.data.sessions]);

  const value: AppContextValue = {
    ready,
    settings: state.settings,
    data: state.data,
    updateSettings,
    changeLocale,
    addSession,
    updateSession,
    mergeRemoteSessions,
    markSynced,
    clearAccountData,
    startProgram,
    stopProgram,
    markPaywallShown,
    incrementAi,
    completedWorkouts,
    pendingPlan,
    setPendingPlan,
    resetAll,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

/** Re-renders when the language changes; returns the active locale. */
export function useLocale(): Locale {
  return useApp().settings.locale;
}
