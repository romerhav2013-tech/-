/**
 * Finds glossary terms inside drill texts, so a word like "צ׳ופ" can open its explanation.
 * Pure text work: no React here.
 */
import type { AnimSpec, Kind } from './drills/anim';
import { ANIM_SPECS } from './drills/animSpecs';
import { myKinds } from './drills/explain';
import { TERMS, termById, type Term } from './glossary';
import type { Drill, Locale } from './types';

export interface Segment {
  text: string;
  /** Set when this piece of the text is a term to link. */
  term?: string;
}

/** Phrases that contain a term's word but mean something else: they stay plain text. */
const PLAIN: Record<Locale, string[]> = {
  he: ['הגוף באלכסון', 'גוף באלכסון', 'באלכסון לשולחן', 'לאלכסון לשולחן'],
  en: ['loop drive', 'spin the ball'],
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One apostrophe form, so typed ' and ’ match the Hebrew geresh in the data. */
const norm = (s: string) => s.toLowerCase().replace(/['’`]/g, '׳');

function build(locale: Locale) {
  const ids = new Map<string, string | null>();
  for (const p of PLAIN[locale]) ids.set(norm(p), null);
  for (const x of TERMS) for (const w of x.words[locale]) if (!ids.has(norm(w))) ids.set(norm(w), x.id);
  const alts = [...ids.keys()].sort((a, b) => b.length - a.length).map(esc).join('|');
  // Hebrew glues up to three prefix letters to a word (ובפורהנד). The character before is
  // captured rather than looked behind, because older engines have no lookbehind.
  const re =
    locale === 'he'
      ? new RegExp(`(^|[^א-ת׳״])([ובלכמשה]{0,3})(${alts})(?![א-ת׳])`, 'g')
      : new RegExp(`(^|[^a-z0-9׳-])()(${alts})(?![a-z0-9-])`, 'g');
  return { ids, re };
}

const cache: Partial<Record<Locale, ReturnType<typeof build>>> = {};
const matcher = (l: Locale) => (cache[l] ??= build(l));

/**
 * Splits a text into plain pieces and terms. With `seen`, a term already in the set stays
 * plain and new ones are added, so each term is linked once per screen.
 */
export function segment(text: string, locale: Locale, seen?: Set<string>): Segment[] {
  const { ids, re } = matcher(locale);
  const hay = norm(text);
  const out: Segment[] = [];
  let from = 0;
  re.lastIndex = 0;
  for (let m = re.exec(hay); m; m = re.exec(hay)) {
    const id = ids.get(m[3]);
    const start = m.index + m[1].length;
    const end = start + m[2].length + m[3].length;
    if (!id || seen?.has(id)) continue;
    seen?.add(id);
    if (start > from) out.push({ text: text.slice(from, start) });
    out.push({ text: text.slice(start, end), term: id });
    from = end;
  }
  if (from < text.length) out.push({ text: text.slice(from) });
  return out;
}

/** The texts of one screen, each term linked only where it first appears. */
export function linkTexts(texts: string[], locale: Locale): Segment[][] {
  const seen = new Set<string>();
  return texts.map((x) => segment(x, locale, seen));
}

/** Every term in the texts, in order of appearance. */
export function termsIn(texts: string[], locale: Locale): string[] {
  const seen = new Set<string>();
  for (const x of texts) segment(x, locale, seen);
  return [...seen];
}

const KIND_TERM: Record<Kind, string> = {
  drive: 'drive',
  counter: 'counter',
  top: 'topspin',
  loop: 'loop',
  power: 'topspin',
  block: 'block',
  punch: 'punch',
  push: 'push',
  drop: 'drop',
  chop: 'chop',
  flick: 'flick',
  smash: 'smash',
  lob: 'lob',
  serve: 'serve',
};

/** Terms that name a stroke, a serve or a step: one of them is the subject of a drill. */
const SUBJECTS = new Set([
  ...TERMS.filter((x) => x.group === 'strokes').map((x) => x.id),
  'short', 'halflong', 'long', 'pendulum', 'reverse', 'tomahawk', 'bhserve', 'ghost',
  'split', 'sidestep', 'crossover', 'pivot', 'falkenberg',
]);

type Named = Pick<Drill, 'id' | 'category' | 'name'>;

/** The stroke or step a drill teaches: what its name says, otherwise what the demo shows. */
export function mainTerm(drill: Named, spec: AnimSpec | undefined = ANIM_SPECS[drill.id]): Term {
  const named = termsIn([drill.name.he], 'he').find((id) => SUBJECTS.has(id));
  const kinds = spec && !spec.moves?.length ? myKinds(spec) : [];
  // Three-ball drills start with a serve but teach the stroke after it.
  const kind = drill.category === 'sv' ? kinds[0] : (kinds.find((k) => k !== 'serve') ?? kinds[0]);
  const id = named ?? (drill.category === 'fw' || !kind ? 'footwork' : KIND_TERM[kind]);
  return termById(id)!;
}

/** Drills that practise a term: those that teach it, then those that name it, then those whose demo plays it. */
export function drillsForTerm<T extends Named & { level: number }>(termId: string, drills: T[]): T[] {
  const score = (d: T) => {
    if (mainTerm(d).id === termId) return 3;
    if (termsIn([d.name.he], 'he').includes(termId)) return 2;
    const spec = ANIM_SPECS[d.id];
    return spec && !spec.moves?.length && myKinds(spec).some((k) => KIND_TERM[k] === termId) ? 1 : 0;
  };
  return drills
    .map((d) => ({ d, s: score(d) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.d.level - b.d.level)
    .map((x) => x.d);
}

const names = (x: Term) => [x.name.he, x.name.en, ...(x.also?.he ?? []), ...(x.also?.en ?? []), ...x.words.he, ...x.words.en].map(norm);

/** Glossary search: by name, by any other name for it, then inside the explanation. */
export function searchTerms(query: string): Term[] {
  const q = norm(query.trim());
  if (!q) return TERMS;
  // The term itself first ("chop" before "push", which some call a short chop), then other full names.
  const rank = (x: Term) => (norm(x.name.he) === q || norm(x.name.en) === q ? 0 : names(x).includes(q) ? 1 : names(x).some((n) => n.startsWith(q)) ? 2 : 3);
  const byName = TERMS.filter((x) => names(x).some((n) => n.includes(q))).sort((a, b) => rank(a) - rank(b));
  return byName.length ? byName : TERMS.filter((x) => norm(`${x.short.he} ${x.short.en}`).includes(q));
}

/** Drill search that knows other names for a term ("חיתוך" also finds push and chop drills). */
export function matchesByTerm(name: Drill['name'], query: string): boolean {
  const q = norm(query.trim());
  if (q.length < 2) return false;
  const ids = TERMS.filter((x) => names(x).some((n) => n === q || n.startsWith(`${q} `) || (q.length > 2 && n.startsWith(q)))).map((x) => x.id);
  if (!ids.length) return false;
  const inName = termsIn([name.he], 'he');
  return ids.some((id) => inName.includes(id));
}

