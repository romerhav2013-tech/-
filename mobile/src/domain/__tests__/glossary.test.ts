import { FREE_DRILLS } from '../drills/free';
import { buildCatalog, filterDrills } from '../drills/catalog';
import { TERMS, TERM_GROUPS, termById } from '../glossary';
import { drillsForTerm, linkTexts, mainTerm, searchTerms, segment } from '../terms';
import type { Drill } from '../types';
import premiumJson from '../../../supabase/seed/drills.premium.json';

const ALL = [...buildCatalog(premiumJson as unknown as Drill[]).values()];
const linked = (text: string, l: 'he' | 'en' = 'he') => segment(text, l).filter((s) => s.term).map((s) => [s.text, s.term]);

describe('glossary data', () => {
  it('has unique ids, both languages everywhere and valid related terms', () => {
    expect(new Set(TERMS.map((x) => x.id)).size).toBe(TERMS.length);
    for (const x of TERMS) {
      expect(TERM_GROUPS).toContain(x.group);
      for (const v of [x.name, x.short, x.when, x.mistake]) if (v) for (const l of ['he', 'en'] as const) expect(v[l].trim().length).toBeGreaterThan(1);
      if (x.how) expect(x.how.he.length).toBe(x.how.en.length);
      for (const r of x.related) {
        expect(termById(r)).toBeDefined();
        expect(r).not.toBe(x.id);
      }
    }
  });

  it('explains every stroke with steps and a demo', () => {
    for (const x of TERMS.filter((y) => y.group === 'strokes')) {
      expect(x.how?.he.length).toBeGreaterThanOrEqual(3);
      expect(x.demo).toBeDefined();
    }
  });

  it('never gives two terms the same word', () => {
    for (const l of ['he', 'en'] as const) {
      const all = TERMS.flatMap((x) => x.words[l]);
      expect(all.filter((w, i) => all.indexOf(w) !== i)).toEqual([]);
    }
  });
});

describe('term linking', () => {
  it('finds a term with Hebrew prefix letters', () => {
    expect(linked('עונים בבלוק ובצ׳ופ')).toEqual([['בבלוק', 'block'], ['ובצ׳ופ', 'chop']]);
  });

  it('does not find a term inside another word', () => {
    expect(linked('טופספין')).toEqual([['טופספין', 'topspin']]);
    expect(linked('a blockade', 'en')).toEqual([]);
  });

  it('prefers the longest term', () => {
    expect(linked('צ׳ופ בלוק')).toEqual([['צ׳ופ בלוק', 'chopblock']]);
    expect(linked('Reverse pendulum serve', 'en')).toEqual([['Reverse pendulum serve', 'reverse']]);
  });

  it('leaves the body-diagonal phrase alone', () => {
    expect(linked('הגוף באלכסון לשולחן')).toEqual([]);
    expect(linked('פורהנד באלכסון').map((x) => x[1])).toEqual(['forehand', 'cross']);
  });

  it('links each term once with a shared set and never loses text', () => {
    const seen = new Set<string>();
    const a = segment('פוש ועוד פוש', 'he', seen);
    expect(a.filter((s) => s.term)).toHaveLength(1);
    expect(segment('שוב פוש', 'he', seen).some((s) => s.term)).toBe(false);
    for (const d of ALL) {
      for (const l of ['he', 'en'] as const) for (const x of d.steps![l]) expect(segment(x, l).map((s) => s.text).join('')).toBe(x);
    }
  });

  it('gives every drill a main term with instructions', () => {
    for (const d of ALL) {
      expect({ id: d.id, how: !!mainTerm(d).how }).toEqual({ id: d.id, how: true });
    }
  });

  it('links a term only where it first appears on a screen', () => {
    const [a, b] = linkTexts(['פוש קצר', 'עוד פוש ובלוק'], 'he');
    expect(a.map((s) => s.term).filter(Boolean)).toEqual(['push']);
    expect(b.map((s) => s.term).filter(Boolean)).toEqual(['block']);
  });

  it('picks the stroke a drill teaches', () => {
    const main = (id: string) => mainTerm(ALL.find((d) => d.id === id)!).id;
    expect(main('ch_push')).toBe('push');
    expect(main('ch_chop_basic')).toBe('chop');
    expect(main('ts_vs_chop')).toBe('topspin');
    expect(main('fh_cross')).toBe('drive');
    expect(main('sv_third')).toBe('serve');
    expect(main('fw_ladder')).toBe('footwork');
  });
});

describe('search', () => {
  it('finds a term by its other names', () => {
    expect(searchTerms('חיתוך').map((x) => x.id)).toEqual(expect.arrayContaining(['push', 'chop', 'backspin']));
    expect(searchTerms("צ'ופ").map((x) => x.id)).toContain('chop');
    expect(searchTerms('underspin').map((x) => x.id)).toEqual(['backspin']);
  });

  it('finds drills by a name players use', () => {
    expect(filterDrills(ALL, { query: 'חסימה' }).some((d) => d.id === 'bl_basic')).toBe(true);
    expect(filterDrills(ALL, { query: 'חיתוך' }).some((d) => d.id === 'ch_chop_basic')).toBe(true);
    expect(filterDrills(ALL, { query: 'zzz' })).toEqual([]);
  });

  it('lists drills for a term, those that teach it first', () => {
    expect(mainTerm(drillsForTerm('chop', ALL)[0]).id).toBe('chop');
    expect(drillsForTerm('block', FREE_DRILLS).map((d) => d.id)).toEqual(['bl_basic']);
  });
});

describe('drill instructions', () => {
  it('has four to five steps and a success rule in both languages', () => {
    for (const d of ALL) {
      expect({ id: d.id, n: d.steps?.he.length }).toEqual({ id: d.id, n: d.steps?.en.length });
      expect(d.steps!.he.length).toBeGreaterThanOrEqual(4);
      expect(d.success!.he.length).toBeGreaterThan(8);
      expect(d.success!.en.length).toBeGreaterThan(8);
    }
  });

  it('uses one vocabulary: no old names for push, chop, block or spin', () => {
    const old = /חיתוך|חתוכ|דחיפות|חסימ|סיבוב צד|סיבוב אחורי|סטופ/;
    for (const d of ALL) for (const x of [d.name.he, d.description.he, ...d.steps!.he, ...d.tips.he, ...d.mistakes.he, d.success!.he]) expect(x).not.toMatch(old);
  });

  it('puts the searched term itself first', () => {
    for (const x of TERMS) expect(searchTerms(x.name.he)[0].id).toBe(x.id);
    expect(searchTerms('צ׳ופ')[0].id).toBe('chop');
    expect(searchTerms('ספין')[0].id).toBe('spin');
  });
});
