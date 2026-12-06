import { router } from 'expo-router';
import { Alert } from 'react-native';
import { Card, Chip, Divider, ModalHeader, Row, Screen, Section, ToggleRow, Txt, Button } from '@/components/ui';
import { DEFAULT_HOUR } from '@/domain/reminders';
import { t } from '@/lib/i18n';
import { ensurePermission } from '@/lib/notifications';
import { space } from '@/lib/theme';
import { useApp, type ThemeMode } from '@/providers/AppState';

export default function Settings() {
  const { settings, updateSettings, changeLocale } = useApp();
  const r = settings.reminders;

  async function setReminders(patch: Partial<typeof r>) {
    const next = { ...r, ...patch };
    if ((patch.enabled || patch.weeklySummary) && !(await ensurePermission(true))) {
      Alert.alert(t('set.notifDeniedTitle'), t('set.notifDeniedBody'));
      return;
    }
    updateSettings({ reminders: next });
  }

  return (
    <Screen>
      <ModalHeader title={t('set.title')} onClose={() => router.back()} />

      <Section title={t('set.language')}>
        <Row>
          <Chip label="עברית" active={settings.locale === 'he'} onPress={() => changeLocale('he')} />
          <Chip label="English" active={settings.locale === 'en'} onPress={() => changeLocale('en')} />
        </Row>
      </Section>

      <Section title={t('set.theme')}>
        <Row>
          {(['system', 'dark', 'light'] as ThemeMode[]).map((m) => (
            <Chip key={m} label={t(`set.theme.${m}` as 'set.theme.dark')} active={settings.themeMode === m} onPress={() => updateSettings({ themeMode: m })} />
          ))}
        </Row>
      </Section>

      <Section title={t('set.workout')}>
        <Card style={{ paddingVertical: 0 }}>
          <ToggleRow title={t('set.voice')} subtitle={t('set.voiceSub')} value={settings.voice} onChange={(v) => updateSettings({ voice: v })} />
          <Divider />
          <ToggleRow title={t('set.beeps')} value={settings.beeps} onChange={(v) => updateSettings({ beeps: v })} />
          <Divider />
          <ToggleRow title={t('set.haptics')} value={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} />
        </Card>
        <Row style={{ marginTop: space.md }}>
          <Txt dim style={{ flex: 1 }}>
            {t('onb.handTitle')}
          </Txt>
          <Chip label={t('onb.right')} active={settings.handedness === 'right'} onPress={() => updateSettings({ handedness: 'right' })} />
          <Chip label={t('onb.left')} active={settings.handedness === 'left'} onPress={() => updateSettings({ handedness: 'left' })} />
        </Row>
      </Section>

      <Section title={t('set.notifications')}>
        <Card style={{ paddingVertical: 0 }}>
          <ToggleRow title={t('set.reminders')} subtitle={t('set.remindersSub')} value={r.enabled} onChange={(v) => setReminders({ enabled: v })} />
          <Divider />
          <ToggleRow title={t('set.weekly')} subtitle={t('set.weeklySub')} value={r.weeklySummary} onChange={(v) => setReminders({ weeklySummary: v })} />
        </Card>
        {r.enabled && (
          <>
            <Txt dim style={{ marginTop: space.md }}>
              {t('set.hour')}
            </Txt>
            <Row style={{ marginTop: space.sm }}>
              <Chip label={t('set.hourAuto')} active={r.hour === null} onPress={() => updateSettings({ reminders: { ...r, hour: null } })} />
              <Button title="−" variant="secondary" size="md" onPress={() => updateSettings({ reminders: { ...r, hour: Math.max(8, (r.hour ?? DEFAULT_HOUR) - 1) } })} />
              <Txt v="title">{`${String(r.hour ?? DEFAULT_HOUR).padStart(2, '0')}:00`}</Txt>
              <Button title="+" variant="secondary" size="md" onPress={() => updateSettings({ reminders: { ...r, hour: Math.min(21, (r.hour ?? DEFAULT_HOUR) + 1) } })} />
            </Row>
          </>
        )}
      </Section>
    </Screen>
  );
}
