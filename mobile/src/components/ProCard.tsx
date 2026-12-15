import { FRIENDS } from '@/lib/friendCodes';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, Row, Txt } from './ui';
import { Icon } from './Icon';
import { t } from '@/lib/i18n';
import { fonts, space, useTheme } from '@/lib/theme';
import { useSubscription } from '@/providers/Subscription';

/**
 * The one visible way into Premium. Free users see what it unlocks and a link to the plans;
 * subscribers see that it is active. Both open the paywall, which lists what is included.
 */
export function ProCard() {
  const { colors } = useTheme();
  const { isPremium, isCoach } = useSubscription();
  return (
    <Card onPress={() => router.push('/paywall')}>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.semibold, letterSpacing: 1.2 }}>
            PRO
          </Txt>
          <Txt v="title">{isPremium ? t('pw.pro_activeTitle') : t('pw.pro_title')}</Txt>
          <Txt dim>{isPremium ? (isCoach ? t('pw.pro_activeCoach') : t('pw.pro_activeSub')) : t('pw.pro_sub')}</Txt>
          {!isPremium && (
            <Txt bold color={colors.text} style={{ marginTop: space.xs, textDecorationLine: 'underline' }}>
              {t(FRIENDS ? 'pw.pro_ctaCode' : 'pw.pro_cta')}
            </Txt>
          )}
        </View>
        <Icon name="chevron" size={18} color={colors.textFaint} strokeWidth={2} />
      </Row>
    </Card>
  );
}
