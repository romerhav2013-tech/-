import { FRIENDS } from '@/lib/friendCodes';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, Num, Row, Txt } from './ui';
import { Icon } from './Icon';
import { t } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';
import { useSubscription } from '@/providers/Subscription';

/**
 * The one visible way into Premium. Free users see what it unlocks and a link to the plans;
 * subscribers see that it is active. Both open the paywall, which lists what is included.
 */
export function ProCard() {
  const { colors } = useTheme();
  const { isPremium, isCoach } = useSubscription();
  const W = '#FFFFFF';
  return (
    <Card onPress={() => router.push('/paywall')} style={{ backgroundColor: colors.pro, overflow: 'hidden' }}>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Row gap={space.sm}>
            <View style={{ backgroundColor: colors.ball, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Num size={16} color="#1A1405" style={{ lineHeight: 20, letterSpacing: 1 }}>
                PRO
              </Num>
            </View>
            <Txt v="title" color={W}>{isPremium ? t('pw.pro_activeTitle') : t('pw.pro_title')}</Txt>
          </Row>
          <Txt color="rgba(255,255,255,0.85)">{isPremium ? (isCoach ? t('pw.pro_activeCoach') : t('pw.pro_activeSub')) : t('pw.pro_sub')}</Txt>
          {!isPremium && (
            <Row gap={6} style={{ marginTop: space.sm }}>
              <Txt bold color={W}>
                {t(FRIENDS ? 'pw.pro_ctaCode' : 'pw.pro_cta')}
              </Txt>
              <Icon name="chevron" size={16} color={W} strokeWidth={2.4} />
            </Row>
          )}
        </View>
        {/* a yellow ball */}
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ball, marginTop: 2 }} />
      </Row>
    </Card>
  );
}
