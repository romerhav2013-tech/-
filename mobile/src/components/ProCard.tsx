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
  return (
    <Card onPress={() => router.push('/paywall')} style={{ borderWidth: 1.5, borderColor: colors.accent }}>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Row gap={space.sm}>
            <View style={{ backgroundColor: colors.accent, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Num size={16} color={colors.onAccent} style={{ lineHeight: 20, letterSpacing: 1 }}>
                PRO
              </Num>
            </View>
            <Txt v="title">{isPremium ? t('pw.pro_activeTitle') : t('pw.pro_title')}</Txt>
          </Row>
          <Txt dim>{isPremium ? (isCoach ? t('pw.pro_activeCoach') : t('pw.pro_activeSub')) : t('pw.pro_sub')}</Txt>
          {!isPremium && (
            <Txt bold color={colors.accent} style={{ marginTop: space.xs }}>
              {t(FRIENDS ? 'pw.pro_ctaCode' : 'pw.pro_cta')}
            </Txt>
          )}
        </View>
        <Icon name="chevron" size={18} color={colors.textFaint} strokeWidth={2} />
      </Row>
    </Card>
  );
}
