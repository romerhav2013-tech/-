import { Fragment, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Button, Card, Header, ListGroup, ListItem, Notice, Num, Row, Screen, Section, ToggleRow, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/i18n';
import { openManageSubscriptions } from '@/lib/purchases';
import { fonts, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';
import { ProCard } from '@/components/ProCard';

export default function Profile() {
  const { colors } = useTheme();
  const { settings, updateSettings, data } = useApp();
  const { user, isAnonymous, configured, signOut, ageStatus, consent } = useAuth();
  const { isPremium, isCoach, entitlements, managementURL, restore, requireFeature } = useSubscription();

  const me = settings.profile;
  const accountLabel = user && !isAnonymous ? user.email ?? '' : me?.name || (!user ? t('prof.guest') : t('prof.anonymous'));
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<'restored' | 'nothing' | 'error' | null>(null);
  const planLabel = isCoach ? t('prof.planCoach') : isPremium ? t('prof.planPremium') : t('prof.planFree');
  const initial = (me?.name || (user && !isAnonymous ? user.email : '') || '').trim().charAt(0).toUpperCase();

  return (
    <Screen>
      <Header title={t('prof.title')} />

      <Card>
        <Row gap={space.md}>
          {/* The initial of the name (or a figure when there is none), on the pale blue plate */}
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            {initial ? (
              <Txt style={{ fontFamily: fonts.heavy, fontSize: 24, lineHeight: 30 }} color={colors.accent}>
                {initial}
              </Txt>
            ) : (
              <Icon name="user" size={26} color={colors.accent} strokeWidth={2} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="title" numberOfLines={1}>
              {accountLabel}
            </Txt>
            <Txt v="caption" dim style={{ marginTop: 2 }} numberOfLines={1}>
              {me?.email && !(user && !isAnonymous) ? `${me.email} · ${planLabel}` : planLabel}
            </Txt>
            {me && (
              <Txt v="caption" dim style={{ marginTop: 2 }} numberOfLines={1}>
                {[t(`onb.level.${me.level}` as 'onb.level.new'), t(`onb.style.${me.style}` as 'onb.style.attack'), t(me.grip === 'pen' ? 'onb.grip.pen' : 'onb.grip.shake')].join(' · ')}
              </Txt>
            )}
          </View>
        </Row>
        {/* Career totals: three figures between hairlines */}
        <View style={{ flexDirection: 'row', marginTop: space.lg, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
          {[
            { v: data.sessions.length, l: t('prof.totalWorkouts') },
            { v: Math.round(data.sessions.reduce((m, x) => m + x.durationSec, 0) / 60), l: t('prof.totalMinutes') },
            { v: data.badges.length, l: t('prof.totalBadges') },
          ].map((f, k) => (
            <Fragment key={f.l}>
              {k ? <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.border }} /> : null}
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Num size={24} style={{ fontFamily: fonts.numHeavy, lineHeight: 28 }}>
                  {f.v}
                </Num>
                <Txt v="caption" dim>
                  {f.l}
                </Txt>
              </View>
            </Fragment>
          ))}
        </View>
        {configured && (!user || isAnonymous) && (
          <>
            <Txt v="caption" dim style={{ marginTop: space.md }}>
              {isAnonymous ? t('prof.secureHint') : t('prof.guestHint')}
            </Txt>
            <Button
              title={isAnonymous ? t('prof.secure') : t('prof.signIn')}
              variant="secondary"
              size="md"
              style={{ marginTop: space.md }}
              onPress={() => router.push({ pathname: '/auth', params: { mode: isAnonymous ? 'link' : 'signin' } })}
            />
          </>
        )}
      </Card>

      <View style={{ marginTop: space.md }}>
        <ProCard />
      </View>

      {ageStatus === 'needsConsent' && consent === 'granted' && (
        <Card style={{ marginTop: space.md }} onPress={() => router.push('/consent')}>
          <Row>
            <Icon name="shield" color={colors.success} strokeWidth={1.8} />
            <View style={{ flex: 1 }}>
              <Txt bold>{t('consent.title')}</Txt>
              <Txt v="caption" dim>
                {t('prof.consentGranted')}
              </Txt>
            </View>
            <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} />
          </Row>
        </Card>
      )}

      {ageStatus === 'needsConsent' && consent !== 'granted' && (
        <Card accent style={{ marginTop: space.md }} onPress={() => router.push('/consent')}>
          <Row>
            <Icon name="shield" color={colors.accent} strokeWidth={1.8} />
            <View style={{ flex: 1 }}>
              <Txt bold>{t('consent.title')}</Txt>
              <Txt v="caption" dim>
                {consent === 'denied' ? t('consent.denied') : t('prof.consentPending')}
              </Txt>
            </View>
          </Row>
        </Card>
      )}

      <Section title={t('prof.subscription')}>
        <ListGroup>
          {isPremium && (
            <ListItem title={t('prof.manage')} subtitle={entitlements.includes('coach') ? t('pw.coach') : t('pw.premium')} icon="settings" onPress={() => openManageSubscriptions(managementURL)} />
          )}
          <ListItem
            title={t('pw.restore')}
            icon="refresh"
            right={restoring ? <ActivityIndicator color={colors.textDim} /> : undefined}
            onPress={async () => {
              if (restoring) return;
              setRestoring(true);
              setRestoreResult(null);
              try {
                setRestoreResult((await restore()) ? 'restored' : 'nothing');
              } catch {
                setRestoreResult('error');
              } finally {
                setRestoring(false);
              }
            }}
          />
        </ListGroup>
        {restoreResult && (
          <View style={{ marginTop: space.sm }}>
            <Notice
              tone={restoreResult === 'restored' ? 'success' : restoreResult === 'error' ? 'error' : 'info'}
              title={restoreResult === 'restored' ? t('pw.restoredTitle') : restoreResult === 'error' ? t('pw.errorTitle') : t('pw.nothingTitle')}
              body={restoreResult === 'restored' ? t('pw.restoredBody') : restoreResult === 'error' ? t('pw.errorBody') : t('pw.nothingBody')}
            />
          </View>
        )}
      </Section>

      <Section title={t('prof.coaching')}>
        <ListGroup>
          <ListItem
            title={t('prof.coachMode')}
            subtitle={isCoach ? undefined : t('prof.coachModeLocked')}
            icon="users"
            onPress={() => requireFeature('coachMode') && router.push('/coach-mode')}
          />
          <ListItem title={t('prof.joinCoach')} icon="plus" onPress={() => router.push('/join-coach')} />
          <ListItem title={t('prof.programs')} icon="calendar" onPress={() => router.push('/programs')} />
        </ListGroup>
      </Section>

      <Section title={t('prof.app')}>
        <ListGroup>
          <ListItem title={t('set.title')} icon="settings" onPress={() => router.push('/settings')} />
          <ListItem title={t('week.title')} icon="chart" onPress={() => router.push('/weekly')} />
          <ListItem title={t('legal.terms')} icon="info" onPress={() => router.push('/legal/terms')} />
          <ListItem title={t('legal.privacy')} icon="shield" onPress={() => router.push('/legal/privacy')} />
        </ListGroup>
      </Section>

      <Section title={t('prof.account')}>
        <ListGroup>
          {user && !isAnonymous ? <ListItem
              title={t('prof.signOut')}
              icon="back"
              onPress={() =>
                Alert.alert(t('prof.signOut'), t('prof.signOutBody'), [
                  { text: t('common.cancel'), style: 'cancel' },
                  { text: t('prof.signOut'), style: 'destructive', onPress: () => signOut() },
                ])
              }
            /> : null}
          <ListItem title={user ? t('acct.title') : t('acct.titleLocal')} icon="trash" danger onPress={() => router.push('/account')} />
        </ListGroup>
      </Section>

      {__DEV__ && (
        <Section title="Developer">
          <ListGroup>
            <ToggleRow title={t('dev.simulate')} subtitle={t('dev.simulateSub')} value={settings.devPremium} onChange={(v) => updateSettings({ devPremium: v })} />
          </ListGroup>
        </Section>
      )}

      <Txt v="caption" faint center style={{ marginTop: space.xl }}>
        TT Coach {Constants.expoConfig?.version ?? ''}
      </Txt>
    </Screen>
  );
}
