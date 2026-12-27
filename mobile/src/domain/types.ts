/**
 * Core domain types shared by the app, the adaptive engine and the Supabase layer.
 * Everything in src/domain is pure TypeScript (no React Native imports) so it can be
 * unit-tested with Jest and reused by scripts.
 */

export type Locale = 'he' | 'en';

/** A string in both supported languages. */
export interface Bilingual {
  he: string;
  en: string;
}
export interface BilingualList {
  he: string[];
  en: string[];
}

export type CategoryId = 'fh' | 'bh' | 'sv' | 'rc' | 'fw' | 'ts' | 'ch' | 'bl';
export const CATEGORY_IDS: CategoryId[] = ['fh', 'bh', 'sv', 'rc', 'fw', 'ts', 'ch', 'bl'];

export type Level = 1 | 2 | 3;

/** Who/what the player needs for a drill. */
export type TrainingMode = 'solo' | 'partner' | 'robot';

export interface Drill {
  id: string;
  category: CategoryId;
  level: Level;
  /** Recommended work time in seconds. */
  durationSec: number;
  /** Optional repetition target (e.g. 30 serves). */
  reps?: number;
  modes: TrainingMode[];
  /** Footwork drills that use random rhythm beeps. */
  rhythm?: boolean;
  /** Free drills ship inside the app; premium drills are served by Supabase behind RLS. */
  premium: boolean;
  name: Bilingual;
  description: Bilingual;
  /** What to do, in order. Missing only in a list cached before this field existed. */
  steps?: BilingualList;
  /** What counts as a success in this drill (the check button in a workout). */
  success?: Bilingual;
  tips: BilingualList;
  mistakes: BilingualList;
  /** Path inside the private `drill-videos` storage bucket (premium only). */
  videoPath?: string | null;
  /** Easier drill in the same progression chain (used by the adaptive engine). */
  easierId?: string | null;
  /** Harder drill in the same progression chain. */
  harderId?: string | null;
}

export interface PlanItem {
  drillId: string;
  /** Work time in seconds. 0 = untimed, finishes when reps are reached. */
  sec: number;
  reps: number;
  restSec: number;
}

export type PlanSource = 'free' | 'program' | 'adaptive' | 'coach' | 'custom';

export interface Plan {
  id: string;
  name: Bilingual;
  source: PlanSource;
  items: PlanItem[];
  /** For program sessions: which program/week/day this plan belongs to. */
  programId?: string;
  week?: number;
  day?: number;
  /** Optional coach note for assigned plans. */
  note?: string;
}

export interface DrillResult {
  drillId: string;
  category: CategoryId;
  plannedSec: number;
  actualSec: number;
  success: number;
  miss: number;
  completed: boolean;
}

export interface SessionNotes {
  good: string;
  improve: string;
}

export interface Session {
  id: string;
  /** ISO timestamp of when the workout started. */
  startedAt: string;
  durationSec: number;
  planId: string;
  planName: Bilingual;
  source: PlanSource;
  programId?: string;
  week?: number;
  day?: number;
  results: DrillResult[];
  /** How many items the plan had (to tell a finished plan from a short try). */
  plannedItems?: number;
  notes?: SessionNotes;
  /** 1 (exhausted) … 5 (great). 0 = not rated. */
  feeling: number;
  /** True once the session was written to Supabase. */
  synced?: boolean;
}

export type Entitlement = 'premium' | 'coach';

/** Features that can be locked behind the paywall. */
export type PremiumFeature =
  | 'fullLibrary'
  | 'videos'
  | 'programs'
  | 'aiCoach'
  | 'adaptive'
  | 'advancedStats'
  | 'fullHistory'
  | 'cloudSync'
  | 'soloPlans'
  | 'coachMode';

export interface Program {
  id: string;
  name: Bilingual;
  tagline: Bilingual;
  goal: 'league' | 'serves' | 'competition' | 'solo' | 'footwork' | 'attack' | 'defense' | 'basics' | 'receive' | 'backhand' | 'shortGame' | 'robot' | 'matchPlay';
  level: Level;
  weeks: number;
  sessionsPerWeek: number;
  /** The drill whose picture stands for the program (one of its own drills). */
  cover: string;
  /** Where the program sits in the list: a first program, one stroke in depth, movement and match play, or no partner. */
  group: ProgramGroup;
  /** Phases cover consecutive week ranges; each phase lists session templates. */
  phases: ProgramPhase[];
}

export const PROGRAM_GROUPS = ['start', 'skills', 'game', 'alone'] as const;
export type ProgramGroup = (typeof PROGRAM_GROUPS)[number];

export interface ProgramPhase {
  /** Inclusive week range, 1-based. */
  fromWeek: number;
  toWeek: number;
  focus: Bilingual;
  /** One entry per session in the week (length === sessionsPerWeek). */
  sessions: PlanItem[][];
}

export interface ProgramProgress {
  programId: string;
  startedAt: string;
  /** Keys like "3-2" (week 3, day 2) of completed sessions. */
  completed: string[];
}
