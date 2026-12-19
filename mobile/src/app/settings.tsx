import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Header, ListGroup, ListItem, ModalHeader, Notice, Num, Row, Screen, Section, Segmented, ToggleRow, useHaptic } from '@/components/ui';
import { clampHour, preferredHour } from '@/domain/reminders';
import { t } from '@/lib/i18n';
import { ensurePermission } from '@/lib/notifications';
import { space, useTheme } from '@/lib/theme';
import { useApp, type ThemeMode } from '@/providers/AppState';

const hhmm = (h: number) => `${String(h).padStart(2, '0')}:00`;

export default function Settings() {
  const { settings, updateSettings, changeLocale, data } = useApp();
  const r = settings.reminders;
  const [denied, setDenied] = useState(false);
  const autoHour = preferredHour(data.sessions);
  const hour = r.hour === null ? autoHour : clampHour(r.hour);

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

      <Section title={t('set.hand')}>
        <Segmented
          options={[
            { value: 'right', label: t('onb.right') },
            { value: 'left', label: t('onb.left') },
          ]}
          value={settings.handedness}
          onChange={(h) => updateSettings({ handedness: h })}
        />
      </Section>

      <Section title={t('set.workout')}>
        <ListGroup>
          <ToggleRow title={t('set.voice')} subtitle={t('set.voiceSub')} value={settings.voice} onChange={(v) => updateSettings({ voice: v })} />
          <ToggleRow title={t('set.beeps')} value={settings.beeps} onChange={(v) => updateSettings({ beeps: v })} />
          <ToggleRow title={t('set.haptics')} value={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} />
        </ListGroup>
      </Section>

      <Section title={t('set.notifications')}>
        <ListGroup>
          <ToggleRow title={t('set.reminders')} subtitle={t('set.remindersSub')} value={r.enabled} onChange={(v) => setReminders({ enabled: v })} />
          {r.enabled && (
            <ToggleRow
              title={t('set.hourAuto')}
              subtitle={t('set.hourAutoSub')}
              value={r.hour === null}
              onChange={(v) => updateSettings({ reminders: { ...r, hour: v ? null : autoHour } })}
            />
          )}
          {r.enabled && (
            <ListItem
              title={t('set.hour')}
              right={
                r.hour === null ? (
                  <Num size={20}>
                    {hhmm(hour)}
                  </Num>
                ) : (
                  <Row gap={space.sm}>
                    <StepButton icon="minus" label={t('set.hourEarlier')} disabled={hour <= 8} onPress={() => updateSettings({ reminders: { ...r, hour: clampHour(hour - 1) } })} />
                    <Num size={20} style={{ minWidth: 60, textAlign: 'center' }}>
                      {hhmm(hour)}
                    </Num>
                    <StepButton icon="plus" label={t('set.hourLater')} disabled={hour >= 21} onPress={() => updateSettings({ reminders: { ...r, hour: clampHour(hour + 1) } })} />
                  </Row>
                )
              }
            />
          )}
          <ToggleRow title={t('set.weekly')} subtitle={t('set.weeklySub')} value={r.weeklySummary} onChange={(v) => setReminders({ weeklySummary: v })} />
        </ListGroup>
        {denied && (
          <View style={{ marginTop: space.md }}>
            <Notice tone="error" title={t('set.notifDeniedTitle')} body={t('set.notifDeniedBody')} />
          </View>
        )}
      </Section>
    </Screen>
  );
}

/** A 40 pt round step button: the reminder hour is the only stepper in the app. */
function StepButton({ icon, label, disabled, onPress }: { icon: 'minus' | 'plus'; label: string; disabled?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const haptic = useHaptic();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={() => {
        haptic('light');
        onPress();
      }}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.accentSoft,
        opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={18} color={colors.accent} strokeWidth={2.2} />
    </Pressable>
  );
}
