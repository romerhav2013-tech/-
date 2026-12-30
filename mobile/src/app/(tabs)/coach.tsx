import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Button, Card, Chip, Gap, Header, LinkAction, ListGroup, ListItem, Notice, Num, ProgressBar, Row, Screen, Section, Segmented, Txt } from '@/components/ui';
import { StrokeResult } from '@/components/StrokeResult';
import { analyzeStroke, STROKES, type Hand, type PoseFrame, type Problem, type Stroke } from '@/domain/stroke/analyze';
import { t, type TKey } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { cancelPose, poseAvailable, PoseFailed, poseStills, trackPose, type Still } from '@/lib/pose';
import { loadChecks, saveCheck, type SavedCheck } from '@/lib/strokeHistory';
import { space } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

const AWAKE = 'stroke-check';

/** A clip whose body positions were read. Another stroke or hand is checked on the same positions, at once. */
interface Clip {
  id: string;
  uri: string;
  frames: PoseFrame[];
}
type Failure = 'perm' | 'video' | 'model';

/**
 * The AI coach: a short clip of one stroke, and feedback on stance, body and arm. The phone
 * finds the body in the clip (src/lib/pose) and measures the stroke (src/domain/stroke);
 * neither the clip nor the result leaves it.
 */
export default function AiCoach() {
  const { settings, updateSettings, incrementAi } = useApp();
  const { has, requireFeature } = useSubscription();
  const [stroke, setStroke] = useState<Stroke>('fh_drive');
  const [progress, setProgress] = useState<number | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const [stills, setStills] = useState<{ key: string; list: Still[] } | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [history, setHistory] = useState<SavedCheck[]>([]);
  const [past, setPast] = useState<SavedCheck | null>(null);
  const hand: Hand = settings.handedness;
  const unlocked = has('aiCoach');
  const busy = progress !== null;

  const result = useMemo(() => (clip ? analyzeStroke(clip.frames, stroke, hand) : null), [clip, stroke, hand]);
  const key = clip ? `${clip.id}:${stroke}:${hand}` : '';

  useFocusEffect(
    useCallback(() => {
      loadChecks().then(setHistory);
    }, []),
  );

  useEffect(() => {
    if (!clip || !result?.ok) return;
    let live = true;
    const { start, hit, end } = result.analysis.moments;
    poseStills(clip.uri, [start, hit, end]).then((list) => live && setStills({ key, list }));
    saveCheck({ id: clip.id, date: new Date().toISOString(), analysis: result.analysis }).then((all) => live && setHistory(all));
    return () => {
      live = false;
    };
  }, [clip, result, key]);

  const read = useCallback(
    async (uri: string) => {
      setFailure(null);
      setPast(null);
      setClip(null);
      setProgress(0);
      activateKeepAwakeAsync(AWAKE).catch(() => {});
      try {
        const frames = await trackPose(uri, setProgress);
        setClip({ id: String(Date.now()), uri, frames });
        incrementAi();
      } catch (e) {
        const code = e instanceof PoseFailed ? e.code : 'model';
        if (code !== 'cancelled') setFailure(code === 'video' ? 'video' : 'model');
      } finally {
        setProgress(null);
        deactivateKeepAwake(AWAKE).catch(() => {});
      }
    },
    [incrementAi],
  );

  // Android may close the app while the camera is open; the clip is then waiting here.
  const checkedPending = useRef(false);
  useEffect(() => {
    if (checkedPending.current || Platform.OS !== 'android' || !unlocked || !poseAvailable) return;
    checkedPending.current = true;
    ImagePicker.getPendingResultAsync()
      .then((r) => {
        if (r && 'assets' in r && r.assets?.[0]?.type === 'video') read(r.assets[0].uri);
      })
      .catch(() => {});
  }, [unlocked, read]);

  async function pick(source: 'camera' | 'library') {
    setFailure(null);
    if (!requireFeature('aiCoach')) return;
    // Choosing from the gallery needs no permission: the system's own picker hands over one clip.
    if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setFailure('perm');
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: 'videos', videoMaxDuration: 10, quality: 1 };
    let res: ImagePicker.ImagePickerResult;
    try {
      res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    } catch {
      return setFailure('video');
    }
    if (!res.canceled && res.assets[0]) await read(res.assets[0].uri);
  }

  const problem: Problem | null = result && !result.ok ? result.problem : null;

  return (
    <Screen>
      <Header title={t('ai.title')} />
      <Txt dim style={{ marginTop: -space.sm }}>
        {t('ai.sub')}
      </Txt>

      {!poseAvailable && (
        <View style={{ marginTop: space.lg }}>
          <Notice title={t('ai.unsupportedTitle')} body={t('ai.unsupported')} />
        </View>
      )}

      <Section title={t('ai.step1')}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {STROKES.map((s) => (
            <Chip key={s} label={t(`stroke.${s}` as TKey)} active={stroke === s} onPress={() => setStroke(s)} />
          ))}
        </ScrollView>
        <Gap h={space.md} />
        <Txt v="caption" dim style={{ marginBottom: space.sm }}>
          {t('ai.hand')}
        </Txt>
        <Segmented
          options={[
            { value: 'right', label: t('onb.right') },
            { value: 'left', label: t('onb.left') },
          ]}
          value={hand}
          onChange={(h) => updateSettings({ handedness: h })}
        />
      </Section>

      <Section title={t('ai.step2')}>
        {/* What went wrong comes first: under the tips it would sit below the edge of the screen. */}
        {failure && (
          <View style={{ marginBottom: space.md }}>
            <Notice tone="error" title={t(failure === 'perm' ? 'ai.permTitle' : 'ai.errorTitle')} body={t(`ai.fail.${failure}` as TKey)} />
          </View>
        )}
        {problem && (
          <View style={{ marginBottom: space.md }}>
            <Notice
              tone="error"
              title={t(`ai.problem.${problem}Title` as TKey)}
              body={t(`ai.problem.${problem}` as TKey)}
              action={problem === 'other_hand' ? <LinkAction label={t('ai.switchHand')} onPress={() => updateSettings({ handedness: hand === 'right' ? 'left' : 'right' })} /> : undefined}
            />
          </View>
        )}
        <Card>
          {busy ? (
            <View accessibilityLiveRegion="polite">
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt bold>{t('ai.reading')}</Txt>
                <Num size={24}>{`${Math.round(progress * 100)}%`}</Num>
              </Row>
              <Gap h={space.sm} />
              <ProgressBar value={progress} />
              <Txt v="caption" dim style={{ marginTop: space.sm }}>
                {t('ai.readingBody')}
              </Txt>
              <Gap h={space.md} />
              <Button title={t('common.cancel')} variant="secondary" onPress={cancelPose} />
            </View>
          ) : (
            <>
              {/* With a result on screen the tips step aside, so it shows without scrolling. */}
              {!result?.ok && !past && (
                <View style={{ gap: space.sm, marginBottom: space.lg }}>
                  {[t('ai.tip1'), t('ai.tip2'), t('ai.tip3')].map((tip) => (
                    <Row key={tip} gap={space.sm} style={{ alignItems: 'flex-start' }}>
                      <Txt dim>•</Txt>
                      <Txt style={{ flex: 1 }}>{tip}</Txt>
                    </Row>
                  ))}
                </View>
              )}
              <Row>
                <Button title={t('ai.record')} icon="video" style={{ flex: 1 }} onPress={() => pick('camera')} disabled={!poseAvailable} />
                <Button title={t('ai.choose')} variant="secondary" style={{ flex: 1 }} onPress={() => pick('library')} disabled={!poseAvailable} />
              </Row>
              <Txt v="caption" dim style={{ marginTop: space.md }}>
                {t('ai.privacy')}
              </Txt>
            </>
          )}
        </Card>
      </Section>

      {past ? (
        <StrokeResult analysis={past.analysis} />
      ) : (
        clip && result?.ok && <StrokeResult analysis={result.analysis} pictures={stills?.key === key ? { stills: stills.list, frames: clip.frames, hand } : undefined} />
      )}

      {unlocked && history.length > 0 && (
        <Section title={t('ai.history')}>
          <ListGroup>
            {history.map((h) => {
              const rated = h.analysis.checks.filter((c) => c.rating);
              return (
                <ListItem
                  key={h.id}
                  title={t(`stroke.${h.analysis.stroke}` as TKey)}
                  subtitle={shortDate(h.date, settings.locale)}
                  onPress={() => setPast(h.id === clip?.id ? null : h)}
                  right={<Num size={24}>{`${rated.filter((c) => c.rating === 'good').length}/${rated.length}`}</Num>}
                />
              );
            })}
          </ListGroup>
        </Section>
      )}

      <Txt v="caption" dim center style={{ marginTop: space.xl }}>
        {t('ai.scope')}
      </Txt>
    </Screen>
  );
}
