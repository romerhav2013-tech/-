import { FRIENDS } from '@/lib/friendCodes';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, ProBadge, Row, Txt } from './ui';
import { Icon } from './Icon';
import { t } from '@/lib/i18n';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useSubscription } from '@/providers/Subscription';

/**
 * The one visible way into Premium. Free users see what it unlocks and a link to the plans;
 * subscribers see that it is active. Both open the paywall, which lists what is included.
 */
export function ProCard() {
  const { colors } = useTheme();
  const { isPremium, isCoach } = useSubscription();
  return (
    <Card accent={!isPremium} onPress={() => router.push('/paywall')}>
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 6 }}>
          <ProBadge />
          <Txt v="title">{isPremium ? t('pw.pro_activeTitle') : t('pw.pro_title')}</Txt>
          <Txt dim>{isPremium ? (isCoach ? t('pw.pro_activeCoach') : t('pw.pro_activeSub')) : t('pw.pro_sub')}</Txt>
          {!isPremium && (
            <View style={{ alignSelf: 'flex-start', marginTop: space.sm, minHeight: 40, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: colors.cta, justifyContent: 'center' }}>
              <Txt color={colors.onCta} style={{ fontFamily: fonts.bold, fontSize: 15 }}>
                {t(FRIENDS ? 'pw.pro_ctaCode' : 'pw.pro_cta')}
              </Txt>
            </View>
          )}
        </View>
        {isPremium ? <Icon name="chevron" size={18} color={colors.textFaint} strokeWidth={2} /> : null}
      </Row>
    </Card>
  );
}
