import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Header, ListGroup, ModalHeader, Notice, Row, Screen, Section, Segmented, ToggleRow, Txt } from '@/components/ui';
import { DEFAULT_HOUR } from '@/domain/reminders';
import { t } from '@/lib/i18n';
import { ensurePermission } from '@/lib/notifications';
import { space } from '@/lib/theme';
import { useApp, type ThemeMode } from '@/providers/AppState';

export default function Settings() {
  const { settings, updateSettings, changeLocale } = useApp();
  const r = settings.reminders;
  const [denied, setDenied] = useState(false);

  async function setReminders(patch: Partial<typeof r>) {
    const next = { ...r, ...patch };
    if ((patch.enabled || patch.weeklySummary) && !(await ensurePermission(true))) {
      setDenied(true);
      return;
    }
    setDenied(false);
    updateSettings({ reminders: next });
  }

  return (
    <Screen>
      <ModalHeader onClose={() => router.back()} />
      <Header title={t('set.title')} />

      <Section title={t('set.language')}>
        <Segmented
          options={[
            { value: 'he', label: 'עברית' },
            { value: 'en', label: 'English' },
          ]}
          value={settings.locale}
          onChange={(v) => changeLocale(v)}
        />
      </Section>

      <Section title={t('set.theme')}>
        <Segmented<ThemeMode>
          options={(['system', 'dark', 'light'] as ThemeMode[]).map((m) => ({ value: m, label: t(`set.theme.${m}` as 'set.theme.dark') }))}
          value={settings.themeMode}
          onChange={(m) => updateSettings({ themeMode: m })}
        />
      </Section>

      <Section title={t('set.workout')}>
        <ListGroup>
          <ToggleRow title={t('set.voice')} subtitle={t('set.voiceSub')} value={settings.voice} onChange={(v) => updateSettings({ voice: v })} />
          <ToggleRow title={t('set.beeps')} value={settings.beeps} onChange={(v) => updateSettings({ beeps: v })} />
          <ToggleRow title={t('set.haptics')} value={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} />
        </ListGroup>
        <View style={{ marginTop: space.lg, gap: space.sm }}>
          <Txt v="eyebrow">{t('set.hand')}</Txt>
          <Segmented
            options={[
              { value: 'right', label: t('onb.right') },
              { value: 'left', label: t('onb.left') },
            ]}
            value={settings.handedness}
            onChange={(h) => updateSettings({ handedness: h })}
          />
        </View>
      </Section>

      <Section title={t('set.notifications')}>
        <ListGroup>
          <ToggleRow title={t('set.reminders')} subtitle={t('set.remindersSub')} value={r.enabled} onChange={(v) => setReminders({ enabled: v })} />
          <ToggleRow title={t('set.weekly')} subtitle={t('set.weeklySub')} value={r.weeklySummary} onChange={(v) => setReminders({ weeklySummary: v })} />
        </ListGroup>
        {denied && (
          <View style={{ marginTop: space.md }}>
            <Notice tone="error" title={t('set.notifDeniedTitle')} body={t('set.notifDeniedBody')} />
          </View>
        )}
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
