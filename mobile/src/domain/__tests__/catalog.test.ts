import { FREE_DRILLS, FREE_PLANS } from '../drills/free';
import { filterDrills } from '../drills/catalog';
import { PROGRAMS, programDrillIds } from '../programs';
import { CATEGORY_IDS } from '../types';
import { CATALOG, PREMIUM } from './helpers';
import TEASERS from '../drills/teasers.json';

describe('drill catalog', () => {
  it('has 10 free drills and unique ids', () => {
    expect(FREE_DRILLS).toHaveLength(10);
    expect(FREE_DRILLS.every((d) => !d.premium)).toBe(true);
    const ids = [...FREE_DRILLS, ...PREMIUM].map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('marks seeded drills as premium', () => {
    for (const d of PREMIUM) expect(CATALOG.get(d.id)!.premium).toBe(true);
  });

  it('every drill is bilingual and complete', () => {
    for (const d of CATALOG.values()) {
      expect(CATEGORY_IDS).toContain(d.category);
      for (const loc of ['he', 'en'] as const) {
        expect(d.name[loc].length).toBeGreaterThan(2);
        expect(d.description[loc].length).toBeGreaterThan(10);
        expect(d.tips[loc].length).toBeGreaterThan(0);
        expect(d.mistakes[loc].length).toBeGreaterThan(0);
      }
      expect(d.durationSec).toBeGreaterThan(0);
    }
  });

  it('progression links point to existing drills of the same category', () => {
    for (const d of CATALOG.values()) {
      for (const link of [d.easierId, d.harderId]) {
        if (!link) continue;
        const other = CATALOG.get(link);
        expect(other).toBeDefined();
        expect(other!.category).toBe(d.category);
      }
    }
  });

  it('every program and free plan references existing drills', () => {
    for (const p of PROGRAMS) for (const id of programDrillIds(p)) expect(CATALOG.has(id)).toBe(true);
    const freeIds = new Set(FREE_DRILLS.map((d) => d.id));
    for (const p of FREE_PLANS) for (const it of p.items) expect(freeIds.has(it.drillId)).toBe(true);
  });

  it('filters by category, level and bilingual search', () => {
    const all = [...CATALOG.values()];
    expect(filterDrills(all, { category: 'sv' }).every((d) => d.category === 'sv')).toBe(true);
    expect(filterDrills(all, { level: 1 }).every((d) => d.level === 1)).toBe(true);
    expect(filterDrills(all, { query: 'forehand' }).length).toBeGreaterThan(0);
    expect(filterDrills(all, { query: 'פורהנד' }).length).toBeGreaterThan(0);
  });

  it('bundles one teaser per premium drill, public columns only (run npm run seed:build after editing the seed)', () => {
    expect(TEASERS.map((t) => t.id)).toEqual(PREMIUM.map((d) => d.id));
    for (const t of TEASERS) {
      const d = PREMIUM.find((x) => x.id === t.id)!;
      expect(Object.keys(t).sort()).toEqual(['category', 'id', 'level', 'name']);
      expect(t).toEqual({ id: d.id, category: d.category, level: d.level, name: { he: d.name.he, en: d.name.en } });
    }
  });
});
