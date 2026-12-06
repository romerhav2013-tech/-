import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Gap, Input, ModalHeader, Screen, Txt } from '@/components/ui';
import { t } from '@/lib/i18n';
import { callFunction } from '@/lib/supabase';
import { openManageSubscriptions, Purchases, purchasesReady } from '@/lib/purchases';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';

/**
 * Account deletion, available in-app as Apple and Google require. Deletes the server
 * account and all its data, then everything stored on this device.
 */
export default function Account() {
  const { colors } = useTheme();
  const { resetAll } = useApp();
  const { user, signOut } = useAuth();
  const { isPremium, managementURL } = useSubscription();
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const word = t('acct.confirmWord');

  async function del() {
    setBusy(true);
    try {
      if (user) {
        await callFunction('delete-account', { confirm: 'DELETE' });
        if (purchasesReady()) await Purchases.logOut().catch(() => {});
        await signOut().catch(() => {});
      }
      await resetAll();
      Alert.alert(t('acct.doneTitle'), t('acct.doneBody'));
      router.replace('/onboarding');
    } catch {
      Alert.alert(t('pw.errorTitle'), t('acct.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ModalHeader title={user ? t('acct.title') : t('acct.titleLocal')} onClose={() => router.back()} />
      <Txt v="bodyLg">{user ? t('acct.body') : t('acct.bodyLocal')}</Txt>
      {user && (
        <Card style={{ marginTop: space.lg }}>
          {[t('acct.item1'), t('acct.item2'), t('acct.item3'), t('acct.item4')].map((i) => (
            <Txt key={i} dim style={{ marginTop: 4 }}>
              • {i}
            </Txt>
          ))}
        </Card>
      )}
      {isPremium && (
        <Card accent style={{ marginTop: space.lg }}>
          <Txt bold>{t('acct.subTitle')}</Txt>
          <Txt dim style={{ marginTop: 4 }}>
            {t('acct.subBody')}
          </Txt>
          <Button title={t('prof.manage')} variant="secondary" size="md" style={{ marginTop: space.md }} onPress={() => openManageSubscriptions(managementURL)} />
        </Card>
      )}
      <Gap h={space.xl} />
      <View style={{ gap: space.md }}>
        <Input label={t('acct.typeToConfirm', { word })} value={confirm} onChangeText={setConfirm} autoCapitalize="characters" />
        <Button title={user ? t('acct.delete') : t('acct.deleteLocal')} variant="danger" icon="trash" onPress={del} loading={busy} disabled={confirm.trim().toUpperCase() !== word.toUpperCase()} />
        <Txt v="caption" color={colors.textDim}>
          {t('acct.irreversible')}
        </Txt>
      </View>
    </Screen>
  );
}
