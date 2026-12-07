import { useCallback, useState } from 'react';
import { Alert, Share, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Button, Card, Empty, ModalHeader, Pill, Row, Screen, Section, Txt, Gap } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { COACH_MAX_ATHLETES } from '@/domain/entitlements';
import type { DrillResult } from '@/domain/types';
import { pct } from '@/domain/stats';
import { t } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';

interface AthleteRow {
  id: string;
  name: string;
  lastAt: string | null;
  week: number;
  pct: number | null;
}

/** Coach dashboard: up to 30 athletes, invite codes, activity at a glance. */
export default function CoachMode() {
  const { colors } = useTheme();
  const { settings } = useApp();
  const { user } = useAuth();
  const { isCoach } = useSubscription();
  const [athletes, setAthletes] = useState<AthleteRow[]>([]);
  const [codes, setCodes] = useState<{ code: string; expires_at: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!supabase || !user) return setLoading(false);
    setLoading(true);
    const [{ data: links }, { data: inv }] = await Promise.all([
      supabase.from('coach_links').select('athlete_id, created_at').eq('coach_id', user.id),
      supabase.from('coach_invites').select('code, expires_at').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }),
    ]);
    setCodes(inv ?? []);
    const ids = (links ?? []).map((l) => l.athlete_id as string);
    if (!ids.length) {
      setAthletes([]);
      return setLoading(false);
    }
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const weekAgo = Date.now() - 7 * 86_400_000;
    const [{ data: profiles }, { data: sessions }] = await Promise.all([
      supabase.from('profiles').select('id, display_name').in('id', ids),
      supabase.from('sessions').select('user_id, started_at, results').in('user_id', ids).gte('started_at', since),
    ]);
    const rows: AthleteRow[] = ids.map((id) => {
      const mine = (sessions ?? []).filter((s) => s.user_id === id);
      let s = 0,
        m = 0;
      for (const se of mine) for (const r of (se.results ?? []) as DrillResult[]) {
        s += r.success;
        m += r.miss;
      }
      const last = mine.map((x) => x.started_at as string).sort().pop() ?? null;
      return {
        id,
        name: profiles?.find((p) => p.id === id)?.display_name || t('coach.unnamed'),
        lastAt: last,
        week: mine.filter((x) => Date.parse(x.started_at) >= weekAgo).length,
        pct: pct(s, m),
      };
    });
    rows.sort((a, b) => (b.lastAt ?? '').localeCompare(a.lastAt ?? ''));
    setAthletes(rows);
    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function createCode() {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('create_coach_invite');
    if (error) return Alert.alert(t('pw.errorTitle'), t('coach.codeError'));
    load();
    Share.share({ message: t('coach.shareMsg', { code: data as string }) }).catch(() => {});
  }

  if (!isCoach) {
    return (
      <Screen>
        <ModalHeader title={t('prof.coachMode')} onClose={() => router.back()} />
        <Icon name="users" size={48} color={colors.accent} />
        <Gap h={space.md} />
        <Txt v="bodyLg">{t('prof.coachModeLocked')}</Txt>
        <Txt dim style={{ marginTop: space.sm }}>
          {t('pw.coachSub')}
        </Txt>
        <Gap />
        <Button title={t('prof.upgrade')} onPress={() => router.replace({ pathname: '/paywall', params: { feature: 'coachMode' } })} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ModalHeader title={t('prof.coachMode')} onClose={() => router.back()} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt dim>{t('coach.count', { n: athletes.length, max: COACH_MAX_ATHLETES })}</Txt>
        <Pill label={t('pw.coach')} icon="star" />
      </Row>
      {!supabase && (
        <Card style={{ marginTop: space.md }}>
          <Row>
            <Icon name="info" color={colors.textDim} />
            <Txt dim style={{ flex: 1 }}>
              {t('ai.err.not_configured')}
            </Txt>
          </Row>
        </Card>
      )}

      <Section title={t('coach.invite')}>
        <Card>
          <Txt dim>{t('coach.inviteSub')}</Txt>
          {codes.slice(0, 3).map((c) => (
            <Row key={c.code} style={{ justifyContent: 'space-between', marginTop: space.md }}>
              <Txt v="h1" style={{ letterSpacing: 4 }}>
                {c.code}
              </Txt>
              <Button title={t('coach.share')} variant="secondary" size="md" onPress={() => Share.share({ message: t('coach.shareMsg', { code: c.code }) })} />
            </Row>
          ))}
          <Button title={t('coach.newCode')} icon="plus" size="md" style={{ marginTop: space.md }} onPress={createCode} disabled={!supabase || athletes.length >= COACH_MAX_ATHLETES} />
        </Card>
      </Section>

      <Section title={t('coach.athletes')}>
        {loading ? (
          <Txt dim>{t('common.loading')}</Txt>
        ) : athletes.length === 0 ? (
          <Empty icon="users" text={t('coach.none')} />
        ) : (
          <View style={{ gap: space.sm }}>
            {athletes.map((a) => (
              <Card key={a.id} onPress={() => router.push({ pathname: '/coach-mode/[athleteId]', params: { athleteId: a.id, name: a.name } })}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Txt bold>{a.name}</Txt>
                    <Txt v="caption" dim>
                      {a.lastAt ? t('coach.last', { date: shortDate(a.lastAt, settings.locale) }) : t('coach.noActivity')} · {t('coach.thisWeek', { n: a.week })}
                    </Txt>
                  </View>
                  {a.pct !== null && <Pill label={`${a.pct}%`} />}
                  <Icon name="chevron" size={18} color={colors.textDim} />
                </Row>
              </Card>
            ))}
          </View>
        )}
      </Section>
    </Screen>
  );
}
