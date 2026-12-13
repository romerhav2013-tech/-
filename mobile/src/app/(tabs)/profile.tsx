import { Alert, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Button, Card, Header, ListGroup, ListItem, Pill, Row, Screen, Section, Stat, ToggleRow, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/i18n';
import { openManageSubscriptions } from '@/lib/purchases';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';

export default function Profile() {
  const { colors } = useTheme();
  const { settings, updateSettings, data } = useApp();
  const { user, isAnonymous, configured, signOut, ageStatus, consent } = useAuth();
  const { isPremium, isCoach, entitlements, managementURL, restore, requireFeature } = useSubscription();

  const accountLabel = !user ? t('prof.guest') : isAnonymous ? t('prof.anonymous') : user.email ?? '';
  const planLabel = isCoach ? t('prof.planCoach') : isPremium ? t('prof.planPremium') : t('prof.planFree');

  return (
    <Screen>
      <Header title={t('prof.title')} />

      <Card>
        <Row>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: isPremium ? colors.gold : colors.surface3, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={isPremium ? 'star' : 'user'} color={isPremium ? '#4A2E05' : colors.text} size={26} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt bold numberOfLines={1}>
              {accountLabel}
            </Txt>
            <Pill label={planLabel} color={isPremium ? colors.gold : colors.textDim} icon={isPremium ? 'star' : undefined} />
          </View>
        </Row>
        <View style={{ flexDirection: 'row', marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.surface2 }}>
          <Stat value={data.sessions.length} label={t('prof.totalWorkouts')} />
          <Stat value={Math.round(data.sessions.reduce((m, x) => m + x.durationSec, 0) / 60)} label={t('prof.totalMinutes')} />
          <Stat value={data.badges.length} label={t('prof.totalBadges')} />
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

      {ageStatus === 'needsConsent' && consent === 'granted' && (
        <Card style={{ marginTop: space.md }} onPress={() => router.push('/consent')}>
          <Row>
            <Icon name="shield" color={colors.success} />
            <View style={{ flex: 1 }}>
              <Txt bold>{t('consent.title')}</Txt>
              <Txt v="caption" dim>
                {t('prof.consentGranted')}
              </Txt>
            </View>
            <Icon name="chevron" size={18} color={colors.textDim} />
          </Row>
        </Card>
      )}

      {ageStatus === 'needsConsent' && consent !== 'granted' && (
        <Card accent style={{ marginTop: space.md }} onPress={() => router.push('/consent')}>
          <Row>
            <Icon name="shield" color={colors.accent} />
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
          {!isPremium ? (
            <ListItem title={t('prof.upgrade')} iconColor={colors.gold} subtitle={t('prof.upgradeSub')} icon="star" onPress={() => router.push('/paywall')} />
          ) : (
            <ListItem title={t('prof.manage')} iconColor={colors.gold} subtitle={entitlements.includes('coach') ? t('pw.coach') : t('pw.premium')} icon="settings" onPress={() => openManageSubscriptions(managementURL)} />
          )}
          <ListItem
            title={t('pw.restore')} iconColor={colors.court}
            icon="refresh"
            onPress={async () => {
              try {
                const ok = await restore();
                Alert.alert(ok ? t('pw.restoredTitle') : t('pw.nothingTitle'), ok ? t('pw.restoredBody') : t('pw.nothingBody'));
              } catch {
                Alert.alert(t('pw.errorTitle'), t('pw.errorBody'));
              }
            }}
          />
        </ListGroup>
      </Section>

      <Section title={t('prof.coaching')}>
        <ListGroup>
          <ListItem
            title={t('prof.coachMode')} iconColor={colors.accent}
            subtitle={isCoach ? t('prof.coachModeSub') : t('prof.coachModeLocked')}
            icon="users"
            onPress={() => requireFeature('coachMode') && router.push('/coach-mode')}
          />
          <ListItem title={t('prof.joinCoach')} iconColor={colors.success} subtitle={t('prof.joinCoachSub')} icon="plus" onPress={() => router.push('/join-coach')} />
          <ListItem title={t('prof.programs')} iconColor={colors.court} icon="calendar" onPress={() => router.push('/programs')} />
        </ListGroup>
      </Section>

      <Section title={t('prof.app')}>
        <ListGroup>
          <ListItem title={t('set.title')} iconColor={colors.textDim} icon="settings" onPress={() => router.push('/settings')} />
          <ListItem title={t('week.title')} iconColor={colors.success} icon="chart" onPress={() => router.push('/weekly')} />
          <ListItem title={t('legal.terms')} icon="info" onPress={() => router.push('/legal/terms')} />
          <ListItem title={t('legal.privacy')} icon="shield" onPress={() => router.push('/legal/privacy')} />
        </ListGroup>
      </Section>

      <Section title={t('prof.account')}>
        <ListGroup>
          {user && !isAnonymous ? <ListItem title={t('prof.signOut')} icon="back" onPress={() => signOut()} /> : null}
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
