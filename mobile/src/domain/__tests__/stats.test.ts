import { monthComparison, strengthsAndWeaknesses, successSeries, visibleHistory, weeklySummary } from '../stats';
import { currentStreak, longestStreak, newBadges } from '../gamification';
import { result, session } from './helpers';

const now = new Date('2026-12-06T12:00:00');

describe('stats', () => {
  const sessions = [
    session('2026-11-10T18:00', [result('fh_cross', 30, 20)]),
    session('2026-12-02T18:00', [result('fh_cross', 40, 10), result('sv_short', 10, 20)]),
    session('2026-12-05T18:00', [result('fh_cross', 45, 5), result('sv_short', 12, 18)]),
  ];

  it('limits free history to 7 days, newest first', () => {
    expect(visibleHistory(sessions, false, now).map((s) => s.startedAt.slice(0, 10))).toHaveLength(2);
    expect(visibleHistory(sessions, true, now)).toHaveLength(3);
    expect(visibleHistory(sessions, true, now)[0].id).toBe(sessions[2].id);
  });

  it('builds a success series per drill', () => {
    expect(successSeries(sessions, 'fh_cross').map((p) => p.pct)).toEqual([60, 80, 90]);
  });

  it('ranks strengths and weaknesses', () => {
    const r = strengthsAndWeaknesses(sessions, now);
    expect(r.strengths[0].category).toBe('fh');
    expect(r.weaknesses[0].category).toBe('sv');
  });

  it('compares this month to last month', () => {
    const r = monthComparison(sessions, now);
    expect(r.current.sessions).toBe(2);
    expect(r.previous.sessions).toBe(1);
    expect(r.previous.pct).toBe(60);
    expect(r.delta.sessions).toBe(1);
  });

  it('summarises the last 7 days', () => {
    const w = weeklySummary(sessions, now);
    expect(w.sessions).toBe(2);
    expect(w.minutes).toBe(40);
    expect(w.bestDrillId).toBe('fh_cross');
  });
});

describe('streaks & badges', () => {
  const days = (list: string[]) => list.map((d) => session(`${d}T18:00`, [result('fh_cross', 10, 2)]));

  it('counts the current streak, alive until the end of today', () => {
    expect(currentStreak(days(['2026-12-03', '2026-12-04', '2026-12-05']), now)).toBe(3);
    expect(currentStreak(days(['2026-12-04', '2026-12-05', '2026-12-06']), now)).toBe(3);
    expect(currentStreak(days(['2026-12-01', '2026-12-04']), now)).toBe(0);
    expect(currentStreak([], now)).toBe(0);
  });

  it('finds the longest streak across month boundaries', () => {
    expect(longestStreak(days(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-03']))).toBe(3);
  });

  it('awards badges once', () => {
    const s = days(['2026-12-03', '2026-12-04', '2026-12-05']);
    const ids = newBadges(s, [], { aiAnalyses: 0, programsCompleted: 0 }).map((b) => b.id);
    expect(ids).toEqual(expect.arrayContaining(['first_workout', 'streak_3']));
    expect(ids).not.toContain('streak_7');
    expect(newBadges(s, ids, { aiAnalyses: 1, programsCompleted: 0 }).map((b) => b.id)).toEqual(['ai_first']);
  });
});
