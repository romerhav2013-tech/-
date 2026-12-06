import { he } from '@/lib/i18n/he';
import { en } from '@/lib/i18n/en';
import { BADGES } from '@/domain/gamification';
import { COMPARISON } from '@/domain/paywall';
import { CATEGORY_IDS } from '@/domain/types';
import { FEATURE_REQUIREMENT } from '@/domain/entitlements';
test('dynamic keys exist', () => {
  const keys = [
    ...['progress','volumeUp','keep','regress','volumeDown','addWeakness'].map((k) => `adapt.${k}`),
    ...['stance','grip','arm'].map((k) => `ai.${k}`),
    ...['good','ok','needs_work'].map((k) => `ai.rating.${k}`),
    ...['premium_required','consent_required','rate_limited','refused','not_configured','generic'].map((k) => `ai.err.${k}`),
    ...BADGES.map((b) => `badge.${b.id}`),
    ...CATEGORY_IDS.flatMap((c) => [`cat.${c}`, `cat.short.${c}`]),
    ...COMPARISON.flatMap((r) => [`cmp.${r.key}`, ...[r.free, r.premium].filter((v) => typeof v === 'string')]),
    ...[0,1,2,3,4,5,6].map((d) => `day.short.${d}`),
    ...['league','serves','competition'].map((g) => `goal.${g}`),
    ...[1,2,3].map((l) => `level.${l}`),
    ...['solo','partner','robot'].map((m) => `mode.${m}`),
    ...['system','dark','light'].map((m) => `set.theme.${m}`),
    ...['fh_drive','bh_drive','fh_loop','bh_loop','serve','push','flick','block'].map((s) => `stroke.${s}`),
    ...Object.keys(FEATURE_REQUIREMENT).map((f) => `pw.feature.${f}`),
    ...[1,2,3,4,5].map((i) => `sum.feel${i}`),
    ...['errFull','errCode','errInactive','errGeneric'].map((k) => `join.${k}`),
  ];
  const missing = keys.filter((k) => !(k in he) || !(k in en));
  expect(missing).toEqual([]);
  // placeholders match between languages
  for (const k of Object.keys(he) as (keyof typeof he)[]) {
    const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort().join();
    expect([k, ph(en[k])]).toEqual([k, ph(he[k])]);
  }
});
