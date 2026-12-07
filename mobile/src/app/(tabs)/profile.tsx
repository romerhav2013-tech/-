import { Alert, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Button, Card, Divider, ListItem, Pill, Row, Screen, Section, ToggleRow, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { t } from '@/lib/i18n';
import { openManageSubscriptions } from '@/lib/purchases';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';

export default function Profile() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useApp();
  const { user, isAnonymous, configured, signOut, ageStatus, consent } = useAuth();
  const { isPremium, isCoach, entitlements, managementURL, restore, requireFeature } = useSubscription();

  const accountLabel = !user ? t('prof.guest') : isAnonymous ? t('prof.anonymous') : user.email ?? '';
  const planLabel = isCoach ? t('prof.planCoach') : isPremium ? t('prof.planPremium') : t('prof.planFree');

  return (
    <Screen>
      <Txt v="h1">{t('prof.title')}</Txt>

      <Card style={{ marginTop: space.lg }}>
        <Row>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="user" color={colors.textDim} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt bold numberOfLines={1}>
              {accountLabel}
            </Txt>
            <Pill label={planLabel} color={isPremium ? colors.accent : colors.textDim} icon={isPremium ? 'star' : undefined} />
          </View>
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
        <Card style={{ paddingVertical: 0 }}>
          {!isPremium ? (
            <ListItem title={t('prof.upgrade')} subtitle={t('prof.upgradeSub')} icon="star" onPress={() => router.push('/paywall')} />
          ) : (
            <ListItem title={t('prof.manage')} subtitle={entitlements.includes('coach') ? t('pw.coach') : t('pw.premium')} icon="settings" onPress={() => openManageSubscriptions(managementURL)} />
          )}
          <Divider />
          <ListItem
            title={t('pw.restore')}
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
        </Card>
      </Section>

      <Section title={t('prof.coaching')}>
        <Card style={{ paddingVertical: 0 }}>
          <ListItem
            title={t('prof.coachMode')}
            subtitle={isCoach ? t('prof.coachModeSub') : t('prof.coachModeLocked')}
            icon="users"
            onPress={() => requireFeature('coachMode') && router.push('/coach-mode')}
          />
          <Divider />
          <ListItem title={t('prof.joinCoach')} subtitle={t('prof.joinCoachSub')} icon="plus" onPress={() => router.push('/join-coach')} />
          <Divider />
          <ListItem title={t('prof.programs')} icon="calendar" onPress={() => router.push('/programs')} />
        </Card>
      </Section>

      <Section title={t('prof.app')}>
        <Card style={{ paddingVertical: 0 }}>
          <ListItem title={t('set.title')} icon="settings" onPress={() => router.push('/settings')} />
          <Divider />
          <ListItem title={t('week.title')} icon="chart" onPress={() => router.push('/weekly')} />
          <Divider />
          <ListItem title={t('legal.terms')} icon="info" onPress={() => router.push('/legal/terms')} />
          <Divider />
          <ListItem title={t('legal.privacy')} icon="shield" onPress={() => router.push('/legal/privacy')} />
        </Card>
      </Section>

      <Section title={t('prof.account')}>
        <Card style={{ paddingVertical: 0 }}>
          {user && !isAnonymous && (
            <>
              <ListItem title={t('prof.signOut')} icon="back" onPress={() => signOut()} />
              <Divider />
            </>
          )}
          <ListItem title={user ? t('acct.title') : t('acct.titleLocal')} icon="trash" danger onPress={() => router.push('/account')} />
        </Card>
      </Section>

      {__DEV__ && (
        <Section title="Developer">
          <Card style={{ paddingVertical: 0 }}>
            <ToggleRow title={t('dev.simulate')} subtitle={t('dev.simulateSub')} value={settings.devPremium} onChange={(v) => updateSettings({ devPremium: v })} />
          </Card>
        </Section>
      )}

      <Txt v="caption" dim center style={{ marginTop: space.xl }}>
        TT Coach {Constants.expoConfig?.version ?? ''}
      </Txt>
    </Screen>
  );
}
