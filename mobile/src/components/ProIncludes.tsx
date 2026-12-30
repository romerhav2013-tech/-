import { StyleSheet, View } from 'react-native';
import { Row, Txt } from './ui';
import { Icon, type IconName } from './Icon';
import { ADAPTIVE } from '@/domain/adaptive';
import { FREE_DRILLS } from '@/domain/drills/free';
import { COMPARISON } from '@/domain/paywall';
import { PROGRAMS } from '@/domain/programs';
import { SOLO_PLANS } from '@/domain/solo';
import { FREE_HISTORY_DAYS } from '@/domain/stats';
import { L, t, type TKey } from '@/lib/i18n';
import { poseAvailable } from '@/lib/pose';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';

/** Solo workouts in each setup, the free one (at the table) included. */
const SOLO_TOTAL = SOLO_PLANS.length + 1;
const soloIn = (g: 'home' | 'table' | 'robot') => SOLO_PLANS.filter((p) => p.group === g).length + (g === 'table' ? 1 : 0);
const pct = (x: number) => Math.round(x * 100);

/**
 * What Premium includes, in detail. Every number comes from the code that does the work
 * (catalog, solo plans, programs, adaptive rules, history limit), so the copy cannot drift
 * from what the app does. Features that need the server say so when it is not configured.
 */
export function ProIncludes({ compare = true }: { compare?: boolean }) {
  const { colors } = useTheme();
  const { teasers } = useSubscription();
  const { configured } = useAuth();
  const total = new Set([...FREE_DRILLS.map((d) => d.id), ...teasers.map((d) => d.id)]).size;
  const drills = total > FREE_DRILLS.length ? String(total) : '150+';

  const weeks = PROGRAMS.map((p) => p.weeks);
  const perWeek = PROGRAMS.map((p) => p.sessionsPerWeek);
  const blocks: { icon: IconName; title: string; body: string; chips?: string[]; server?: boolean }[] = [
    { icon: 'grid', title: t('pw.incl.libraryTitle', { n: drills, free: FREE_DRILLS.length }), body: t('pw.incl.libraryBody') },
    {
      icon: 'paddle',
      title: t('pw.incl.soloTitle', { n: SOLO_TOTAL }),
      body: t('pw.incl.soloBody', { home: soloIn('home'), table: soloIn('table'), robot: soloIn('robot') }),
    },
    {
      icon: 'calendar',
      title: t('pw.incl.programsTitle', { n: PROGRAMS.length }),
      chips: PROGRAMS.map((p) => L(p.name)),
      body: `${t('pw.incl.programsRange', { a: Math.min(...weeks), b: Math.max(...weeks), p: Math.min(...perWeek), q: Math.max(...perWeek) })} ${t('pw.incl.programsBody')}`,
    },
    {
      icon: 'refresh',
      title: t('pw.incl.adaptiveTitle'),
      body: t('pw.incl.adaptiveBody', { n: ADAPTIVE.lookbackSessions, up: pct(ADAPTIVE.progressAt), down: pct(ADAPTIVE.keepAt), mid: pct(ADAPTIVE.volumeUpAt), min: ADAPTIVE.minAttempts }),
    },
    // Only where the phone can really do it (not on iOS yet).
    ...(poseAvailable ? [{ icon: 'video' as const, title: t('pw.incl.aiTitle'), body: t('pw.incl.aiBody') }] : []),
    { icon: 'chart', title: t('pw.incl.statsTitle'), body: t('pw.incl.statsBody', { n: FREE_HISTORY_DAYS }) },
    { icon: 'shield', title: t('pw.incl.syncTitle'), body: t('pw.incl.syncBody'), server: true },
  ];

  return (
    <View>
      <Txt v="title">{t('pw.incl.title')}</Txt>
      <View style={{ marginTop: space.sm }}>
        {blocks.map((b, i) => (
          <Row key={b.icon} gap={space.md} style={{ alignItems: 'flex-start', paddingVertical: space.md, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.border }}>
            <View style={{ paddingTop: 2 }}>
              <Icon name={b.icon} size={20} color={colors.accent} strokeWidth={2} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 }}>{b.title}</Txt>
              {b.chips ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 }}>
                  {b.chips.map((c) => (
                    <View key={c} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.surface2 }}>
                      <Txt v="caption" style={{ fontFamily: fonts.semibold, lineHeight: 17 }}>
                        {c}
                      </Txt>
                    </View>
                  ))}
                </View>
              ) : null}
              <Txt v="caption" dim style={{ lineHeight: 20 }}>
                {b.body}
              </Txt>
              {b.server && !configured ? (
                <Txt v="caption" color={colors.textFaint} style={{ lineHeight: 20 }}>
                  {t('pw.incl.needsServer')}
                </Txt>
              ) : null}
            </View>
          </Row>
        ))}
      </View>

      {compare && (
        <View style={{ marginTop: space.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' }}>
          <Row gap={0} style={{ paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: colors.surface2 }}>
            <Txt v="caption" style={{ flex: 1, fontFamily: fonts.bold }}>
              {t('pw.incl.compare')}
            </Txt>
            <Txt v="caption" dim center style={{ width: 64, fontFamily: fonts.semibold }}>
              {t('pw.free')}
            </Txt>
            <Txt v="caption" center style={{ width: 72, fontFamily: fonts.bold }}>
              {t('pw.premium')}
            </Txt>
          </Row>
          {COMPARISON.filter((r) => r.key !== 'aiCoach' || poseAvailable).map((r) => (
            <Row key={r.key} gap={0} style={{ paddingHorizontal: space.md, minHeight: 40, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
              <Txt v="caption" style={{ flex: 1, paddingVertical: 8 }}>
                {t(`cmp.${r.key}` as TKey)}
              </Txt>
              <Cell value={r.free} width={64} dim />
              <Cell value={r.key === 'drills' ? { text: drills } : r.premium} width={72} />
            </Row>
          ))}
        </View>
      )}
    </View>
  );
}

function Cell({ value, width, dim }: { value: string | boolean | { text: string }; width: number; dim?: boolean }) {
  const { colors } = useTheme();
  const text = typeof value === 'object' ? value.text : typeof value === 'string' ? t(value as TKey, { n: SOLO_TOTAL }) : null;
  return (
    <View style={{ width, alignItems: 'center' }}>
      {text !== null ? (
        <Txt v="caption" color={dim ? colors.textDim : colors.text} style={{ fontFamily: fonts.bold }}>
          {/^[\d+]+$/.test(text) ? `\u2066${text}\u2069` : text}
        </Txt>
      ) : value ? (
        <Icon name="check" size={18} color={dim ? colors.textDim : colors.accent} strokeWidth={2.4} />
      ) : (
        <View accessibilityLabel={t('pw.incl.no')} style={{ width: 10, height: 2, borderRadius: 1, backgroundColor: colors.textFaint }} />
      )}
    </View>
  );
}
