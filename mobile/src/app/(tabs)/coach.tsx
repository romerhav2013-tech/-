import { useCallback, useEffect, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Button, Card, Chip, Eyebrow, Gap, Header, ListGroup, ListItem, Notice, Num, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { Ring } from '@/components/brand';
import { Icon } from '@/components/Icon';
import { L, t, type TKey } from '@/lib/i18n';
import { extractFrames } from '@/lib/frames';
import { shortDate } from '@/lib/format';
import { callFunction, supabase } from '@/lib/supabase';
import { radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';

const STROKES = ['fh_drive', 'bh_drive', 'fh_loop', 'bh_loop', 'serve', 'push', 'flick', 'block'] as const;
type Stroke = (typeof STROKES)[number];

interface Area {
  rating: 'good' | 'ok' | 'needs_work';
  observation: string;
  fix: string;
}
interface Feedback {
  visibility: 'clear' | 'partial' | 'not_visible';
  overall: number;
  summary: string;
  stance: Area;
  grip: Area;
  arm: Area;
  priority: string;
  drills: string[];
}
interface HistoryItem {
  id: string;
  stroke: Stroke;
  created_at: string;
  result: Feedback;
}

/**
 * AI coach: film a 3–10 second clip of one stroke and get feedback on stance, grip and
 * arm motion. Only ~6 still frames are sent to the server; the video stays on the phone.
 */
export default function AiCoach() {
  const { colors } = useTheme();
  const { settings, incrementAi } = useApp();
  const { has, requireFeature, nameOf, getDrill } = useSubscription();
  const { configured, cloudOk, ensureUser, user } = useAuth();
  const [stroke, setStroke] = useState<Stroke>('fh_drive');
  const [clip, setClip] = useState<{ uri: string; duration: number | null } | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState<'frames' | 'analyze' | null>(null);
  const [result, setResult] = useState<Feedback | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const unlocked = has('aiCoach');
  // Errors are shown under the control that failed, not in a pop-up.
  const [error, setError] = useState<{ at: 'pick' | 'analyze'; title: string; body: string } | null>(null);

  const loadHistory = useCallback(async () => {
    if (!supabase || !user || !unlocked) return;
    const { data } = await supabase
      .from('ai_feedback')
      .select('id, stroke, created_at, result')
      .eq('status', 'ok')
      .order('created_at', { ascending: false })
      .limit(10);
    setHistory((data ?? []) as HistoryItem[]);
  }, [user, unlocked]);
  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory]),
  );

  useEffect(() => {
    setResult(null);
  }, [clip]);

  async function pick(source: 'camera' | 'library') {
    setError(null);
    if (!requireFeature('aiCoach')) return;
    if (!cloudOk) return router.push('/consent');
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setError({ at: 'pick', title: t('ai.permTitle'), body: t('ai.permBody') });
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: 'videos', videoMaxDuration: 10, quality: 0.7, allowsEditing: true };
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    if (asset.duration && asset.duration > 15000) return setError({ at: 'pick', title: t('ai.tooLongTitle'), body: t('ai.tooLongBody') });
    setClip({ uri: asset.uri, duration: asset.duration ?? null });
    setBusy('frames');
    try {
      const { previews: p } = await extractFrames(asset.uri, asset.duration);
      setPreviews(p);
    } catch {
      setError({ at: 'pick', title: t('ai.errorTitle'), body: t('ai.framesError') });
      setClip(null);
    } finally {
      setBusy(null);
    }
  }

  async function analyze() {
    if (!clip) return;
    setError(null);
    setBusy('analyze');
    try {
      await ensureUser();
      const { frames } = await extractFrames(clip.uri, clip.duration);
      const res = await callFunction<{ feedback: Feedback }>('ai-coach', {
        stroke,
        handedness: settings.handedness,
        locale: settings.locale,
        frames,
      });
      setResult(res.feedback);
      incrementAi();
      loadHistory();
    } catch (e) {
      const code = e instanceof Error ? e.message : 'network';
      const key = (['premium_required', 'consent_required', 'rate_limited', 'refused', 'not_configured'].includes(code) ? `ai.err.${code}` : 'ai.err.generic') as TKey;
      setError({ at: 'analyze', title: t('ai.errorTitle'), body: t(key) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <Header title={t('ai.title')} />
      <Txt dim style={{ marginTop: -space.sm }}>
        {t('ai.sub')}
      </Txt>

      {!configured && (
        <Card style={{ marginTop: space.lg }}>
          <Txt dim>{t('ai.err.not_configured')}</Txt>
        </Card>
      )}

      <Section title={t('ai.step1')}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {STROKES.map((s) => (
            <Chip key={s} label={t(`stroke.${s}` as TKey)} active={stroke === s} onPress={() => setStroke(s)} />
          ))}
        </ScrollView>
      </Section>

      <Section title={t('ai.step2')}>
        <Card>
          {[t('ai.tip1'), t('ai.tip2'), t('ai.tip3')].map((tip) => (
            <Row key={tip} gap={space.sm} style={{ alignItems: 'flex-start', marginBottom: space.sm }}>
              <Txt dim>•</Txt>
              <Txt style={{ flex: 1 }}>{tip}</Txt>
            </Row>
          ))}
          <Gap h={space.sm} />
          <Row>
            <Button title={t('ai.record')} icon="video" style={{ flex: 1 }} onPress={() => pick('camera')} />
            <Button title={t('ai.choose')} variant="secondary" style={{ flex: 1 }} onPress={() => pick('library')} />
          </Row>
          {error?.at === 'pick' && (
            <View style={{ marginTop: space.md }}>
              <Notice tone="error" title={error.title} body={error.body} />
            </View>
          )}
        </Card>
      </Section>

      {clip && (
        <Section title={t('ai.step3')}>
          {busy === 'frames' ? (
            <Txt dim>{t('ai.extracting')}</Txt>
          ) : (
            <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
              {previews.map((uri) => (
                <Image key={uri} source={{ uri }} style={{ width: 84, height: 120, borderRadius: radius.sm, backgroundColor: colors.surface2 }} />
              ))}
            </ScrollView>
          )}
          <Txt v="caption" dim style={{ marginTop: space.sm }}>
            {t('ai.privacy')}
          </Txt>
          <Gap h={space.md} />
          <Button title={busy === 'analyze' ? t('ai.analyzing') : t('ai.analyze')} onPress={analyze} loading={busy === 'analyze'} disabled={busy !== null} />
          {error?.at === 'analyze' && (
            <View style={{ marginTop: space.md }}>
              <Notice tone="error" title={error.title} body={error.body} />
            </View>
          )}
        </Section>
      )}

      {result && <FeedbackCard f={result} onDrill={(id) => (getDrill(id) ? router.push({ pathname: '/drill/[id]', params: { id } }) : null)} nameOf={(id) => L(nameOf(id))} />}

      {unlocked && history.length > 0 && (
        <Section title={t('ai.history')}>
          <ListGroup>
            {history.map((h) => (
              <ListItem
                key={h.id}
                title={t(`stroke.${h.stroke}` as TKey)}
                subtitle={shortDate(h.created_at, settings.locale)}
                onPress={() => setResult(h.result)}
                right={<Num size={24}>{`${h.result.overall}/10`}</Num>}
              />
            ))}
          </ListGroup>
        </Section>
      )}

      <Txt v="caption" dim center style={{ marginTop: space.xl }}>
        {t('ai.disclaimer')}
      </Txt>
    </Screen>
  );
}

function FeedbackCard({ f, onDrill, nameOf }: { f: Feedback; onDrill: (id: string) => void; nameOf: (id: string) => string }) {
  const { colors } = useTheme();
  const ratingColor = (r: Area['rating']) => (r === 'good' ? colors.success : r === 'ok' ? colors.warning : colors.danger);
  return (
    <Section title={t('ai.result')}>
      <Card>
        <Row gap={space.lg}>
          <Ring value={f.overall / 10} size={84} stroke={6}>
            <Num size={34}>{f.overall}</Num>
          </Ring>
          <Txt style={{ flex: 1 }}>{f.summary}</Txt>
        </Row>
        {f.visibility !== 'clear' && (
          <Txt v="caption" color={colors.warning} style={{ marginTop: space.sm }}>
            {f.visibility === 'partial' ? t('ai.partial') : t('ai.notVisible')}
          </Txt>
        )}
      </Card>
      {(['stance', 'grip', 'arm'] as const).map((k) => (
        <Card key={k} style={{ marginTop: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="title">{t(`ai.${k}` as TKey)}</Txt>
            <Pill label={t(`ai.rating.${f[k].rating}` as TKey)} color={ratingColor(f[k].rating)} />
          </Row>
          <Txt style={{ marginTop: space.sm }}>{f[k].observation}</Txt>
          <Row style={{ marginTop: space.sm, alignItems: 'flex-start' }}>
            <Icon name="target" size={18} color={colors.textDim} strokeWidth={1.8} />
            <Txt bold style={{ flex: 1 }}>
              {f[k].fix}
            </Txt>
          </Row>
        </Card>
      ))}
      <Card style={{ marginTop: space.md }}>
        <Eyebrow>{t('ai.priority')}</Eyebrow>
        <Txt v="bodyLg" bold style={{ marginTop: 4 }}>
          {f.priority}
        </Txt>
        {f.drills.length > 0 && (
          <>
            <View style={{ marginTop: space.md }}>
              <Eyebrow>{t('ai.recommended')}</Eyebrow>
            </View>
            <Row style={{ flexWrap: 'wrap', marginTop: 6 }} gap={8}>
              {f.drills.map((d) => (
                <Chip key={d} label={nameOf(d)} icon="play" onPress={() => onDrill(d)} />
              ))}
            </Row>
          </>
        )}
      </Card>
    </Section>
  );
}
