import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Button, Card, Header, ListGroup, ListItem, Notice, Num, Row, Screen, Section, ToggleRow, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/i18n';
import { openManageSubscriptions } from '@/lib/purchases';
import { hues, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';
import { ProCard } from '@/components/ProCard';

export default function Profile() {
  const { colors } = useTheme();
  const { settings, updateSettings, data } = useApp();
  const { user, isAnonymous, configured, signOut, ageStatus, consent } = useAuth();
  const { isPremium, isCoach, entitlements, managementURL, restore, requireFeature } = useSubscription();

  const accountLabel = !user ? t('prof.guest') : isAnonymous ? t('prof.anonymous') : user.email ?? '';
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<'restored' | 'nothing' | 'error' | null>(null);
  const planLabel = isCoach ? t('prof.planCoach') : isPremium ? t('prof.planPremium') : t('prof.planFree');

  return (
    <Screen>
      <Header title={t('prof.title')} />

      <Card>
        <Txt v="title" numberOfLines={1}>
          {accountLabel}
        </Txt>
        <Txt v="caption" dim style={{ marginTop: 2 }}>
          {planLabel}
        </Txt>
        {/* Career totals, as one quiet line of figures */}
        <Row gap={6} style={{ marginTop: space.md, flexWrap: 'wrap' }}>
          <Num size={20} style={{ lineHeight: 24 }}>
            {data.sessions.length}
          </Num>
          <Txt dim>{t('prof.totalWorkouts')}</Txt>
          <Txt faint>·</Txt>
          <Num size={20} style={{ lineHeight: 24 }}>
            {Math.round(data.sessions.reduce((m, x) => m + x.durationSec, 0) / 60)}
          </Num>
          <Txt dim>{t('prof.totalMinutes')}</Txt>
          <Txt faint>·</Txt>
          <Num size={20} style={{ lineHeight: 24 }}>
            {data.badges.length}
          </Num>
          <Txt dim>{t('prof.totalBadges')}</Txt>
        </Row>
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
            <ListItem title={t('prof.manage')} subtitle={entitlements.includes('coach') ? t('pw.coach') : t('pw.premium')} tint={hues[3]} icon="settings" onPress={() => openManageSubscriptions(managementURL)} />
          )}
          <ListItem
            title={t('pw.restore')}
            tint={hues[5]} icon="refresh"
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
            tint={hues[0]} icon="users"
            onPress={() => requireFeature('coachMode') && router.push('/coach-mode')}
          />
          <ListItem title={t('prof.joinCoach')} tint={hues[2]} icon="plus" onPress={() => router.push('/join-coach')} />
          <ListItem title={t('prof.programs')} tint={hues[1]} icon="calendar" onPress={() => router.push('/programs')} />
        </ListGroup>
      </Section>

      <Section title={t('prof.app')}>
        <ListGroup>
          <ListItem title={t('set.title')} tint={colors.textDim} icon="settings" onPress={() => router.push('/settings')} />
          <ListItem title={t('week.title')} tint={hues[4]} icon="chart" onPress={() => router.push('/weekly')} />
          <ListItem title={t('legal.terms')} tint={hues[5]} icon="info" onPress={() => router.push('/legal/terms')} />
          <ListItem title={t('legal.privacy')} tint={hues[2]} icon="shield" onPress={() => router.push('/legal/privacy')} />
        </ListGroup>
      </Section>

      <Section title={t('prof.account')}>
        <ListGroup>
          {user && !isAnonymous ? <ListItem title={t('prof.signOut')} tint={colors.textDim} icon="back" onPress={() => signOut()} /> : null}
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
