import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Gap, Header, Input, ModalHeader, Screen, Txt } from '@/components/ui';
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
  const [failed, setFailed] = useState(false);
  const word = t('acct.confirmWord');

  async function del() {
    setBusy(true);
    setFailed(false);
    try {
      if (user) {
        await callFunction('delete-account', { confirm: 'DELETE' });
        if (purchasesReady()) await Purchases.logOut().catch(() => {});
        await signOut().catch(() => {});
      }
      await resetAll();
      // The fresh onboarding screen is the confirmation that everything is gone.
      router.replace('/onboarding');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ModalHeader onClose={() => router.back()} />
      <Header title={user ? t('acct.title') : t('acct.titleLocal')} />
      <Txt v="bodyLg">{user ? t('acct.body') : t('acct.bodyLocal')}</Txt>
      {user && (
        <Card style={{ marginTop: space.lg }}>
          {[t('acct.item1'), t('acct.item2'), t('acct.item3'), t('acct.item4')].map((i, k) => (
            <Txt key={i} dim style={{ marginTop: k ? space.sm : 0 }}>
              {i}
            </Txt>
          ))}
        </Card>
      )}
      {isPremium && (
        <Card style={{ marginTop: space.lg }}>
          <Txt bold>{t('acct.subTitle')}</Txt>
          <Txt dim style={{ marginTop: 4 }}>
            {user ? t('acct.subBody') : t('acct.subBodyLocal')}
          </Txt>
          <Button title={t('prof.manage')} variant="secondary" size="md" style={{ marginTop: space.md }} onPress={() => openManageSubscriptions(managementURL)} />
        </Card>
      )}
      <Gap h={space.xl} />
      <View style={{ gap: space.md }}>
        <Input label={t('acct.typeToConfirm', { word })} value={confirm} onChangeText={setConfirm} autoCapitalize="characters" />
        <Button title={user ? t('acct.delete') : t('acct.deleteLocal')} variant="danger" icon="trash" onPress={del} loading={busy} disabled={confirm.trim().toUpperCase() !== word.toUpperCase()} />
        {failed && <Txt color={colors.danger}>{t('acct.error')}</Txt>}
        <Txt v="caption" color={colors.textDim}>
          {t('acct.irreversible')}
        </Txt>
      </View>
    </Screen>
  );
}
