import { STROKES } from '../stroke/analyze';
import { he } from '@/lib/i18n/he';
import { en } from '@/lib/i18n/en';
import { BADGES } from '@/domain/gamification';
import { COMPARISON } from '@/domain/paywall';
import { CATEGORY_IDS, PROGRAM_GROUPS } from '@/domain/types';
import { FEATURE_REQUIREMENT } from '@/domain/entitlements';
import { SOLO_GROUPS } from '../solo';
import { VIEWS } from '../drills/rig';
test('dynamic keys exist', () => {
  const keys = [
    ...['progress','volumeUp','keep','regress','volumeDown','addWeakness'].map((k) => `adapt.${k}`),
    ...['stance','body','arm','moment1','moment2','moment3'].map((k) => `ai.${k}`),
    ...['good','ok','needs_work'].map((k) => `ai.rating.${k}`),
    ...['no_player','arm_hidden','no_stroke','other_hand'].flatMap((k) => [`ai.problem.${k}`, `ai.problem.${k}Title`]),
    ...['perm','video','model'].map((k) => `ai.fail.${k}`),
    ...BADGES.map((b) => `badge.${b.id}`),
    ...CATEGORY_IDS.flatMap((c) => [`cat.${c}`, `cat.short.${c}`]),
    ...COMPARISON.flatMap((r) => [`cmp.${r.key}`, ...[r.free, r.premium].filter((v) => typeof v === 'string')]),
    ...[0,1,2,3,4,5,6].map((d) => `day.short.${d}`),
    ...['league','serves','competition'].map((g) => `goal.${g}`),
    ...[1,2,3].map((l) => `level.${l}`),
    ...['solo','partner','robot'].map((m) => `mode.${m}`),
    ...['system','dark','light'].map((m) => `set.theme.${m}`),
    ...STROKES.map((s) => `stroke.${s}`),
    ...Object.keys(FEATURE_REQUIREMENT).map((f) => `pw.feature.${f}`),
    ...[1,2,3,4,5].map((i) => `sum.feel${i}`),
    ...['errFull','errCode','errInactive','errConsent','errTooMany','errGeneric'].map((k) => `join.${k}`),
    // Onboarding answers (also shown on the profile).
    ...['technique','serve','footwork','fitness','matches','fun'].map((g) => `onb.goal.${g}`),
    ...['new','club','advanced','league'].flatMap((l) => [`onb.level.${l}`, `onb.level.${l}Sub`]),
    ...['attack','defend','allround','unsure'].map((s) => `onb.style.${s}`),
    // Groups on the solo and programs screens.
    ...SOLO_GROUPS.flatMap((g) => [`solo.group.${g}`, `solo.group.${g}Sub`]),
    ...PROGRAM_GROUPS.flatMap((g) => [`progs.group.${g}`, `progs.groupSub.${g}`]),
    // Drill animation: camera views and shot order (the shot words are checked per drill in explain.test).
    ...VIEWS.map((v) => `anim.view.${v}`),
    ...['cycle','random'].map((o) => `anim.order.${o}`),
  ];
  const missing = keys.filter((k) => !(k in he) || !(k in en));
  expect(missing).toEqual([]);
  // placeholders match between languages
  for (const k of Object.keys(he) as (keyof typeof he)[]) {
    const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort().join();
    expect([k, ph(en[k])]).toEqual([k, ph(he[k])]);
  }
});
