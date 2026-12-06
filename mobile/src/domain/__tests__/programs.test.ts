import { expandSession, getProgram, nextSession, programCompletion, PROGRAMS } from '../programs';

describe('programs', () => {
  it('ships the three programs with 4–12 weeks and full phase coverage', () => {
    expect(PROGRAMS.map((p) => p.id)).toEqual(['zero_to_league', 'winning_serves', 'competition_prep']);
    for (const p of PROGRAMS) {
      expect(p.weeks).toBeGreaterThanOrEqual(4);
      expect(p.weeks).toBeLessThanOrEqual(12);
      for (let w = 1; w <= p.weeks; w++) {
        const phases = p.phases.filter((ph) => w >= ph.fromWeek && w <= ph.toWeek);
        expect(phases).toHaveLength(1);
        expect(phases[0].sessions).toHaveLength(p.sessionsPerWeek);
      }
    }
  });

  it('expands sessions with weekly progression inside a phase', () => {
    const p = getProgram('zero_to_league')!;
    const w1 = expandSession(p, 1, 2);
    const w3 = expandSession(p, 3, 2);
    expect(w1.id).toBe('zero_to_league:w1d2');
    expect(w1.source).toBe('program');
    expect(w3.items[1].sec).toBeGreaterThan(w1.items[1].sec);
    for (const it of w3.items) {
      expect(it.sec % 15).toBe(0);
      expect(it.sec).toBeLessThanOrEqual(600);
    }
    expect(() => expandSession(p, 13, 1)).toThrow();
    expect(() => expandSession(p, 1, 4)).toThrow();
  });

  it('tracks next session and completion', () => {
    const p = getProgram('winning_serves')!;
    const prog = { programId: p.id, startedAt: '', completed: ['1-1', '1-2'] };
    expect(nextSession(p, prog)).toEqual({ week: 1, day: 3 });
    expect(programCompletion(p, prog)).toBeCloseTo(2 / 12);
    const all = [];
    for (let w = 1; w <= 4; w++) for (let d = 1; d <= 3; d++) all.push(`${w}-${d}`);
    expect(nextSession(p, { ...prog, completed: all })).toBeNull();
  });
});
