import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button, Card, CatTag, LinkAction, Notice, LevelBars, LevelTag, ModalHeader, Num, ProBadge, Row, Screen, Section, Segmented, Txt } from '@/components/ui';
import { DrillAnimation, DrillStills } from '@/components/DrillAnimation';
import { Icon } from '@/components/Icon';
import { LineChart } from '@/components/charts';
import { InWorkout, openTerm, Steps, TermRows, TermText } from '@/components/terms';
import { animFor } from '@/domain/drills/animSpecs';
import { drillVideoFor } from '@/content/drillVideos';
import { successSeries } from '@/domain/stats';
import { linkTexts, mainTerm, termsIn } from '@/domain/terms';
import { L, t } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { useStartWorkout } from '@/lib/plans';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

const MAX_TERMS = 8;

export default function DrillDetail() {
  const { id, inWorkout } = useLocalSearchParams<{ id: string; inWorkout?: string }>();
  const { colors } = useTheme();
  const { data, settings, updateSettings } = useApp();
  const { getDrill, has, requireFeature } = useSubscription();
  const start = useStartWorkout();
  const drill = getDrill(id);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  // A filmed video from the server wins; otherwise the rendered animation video shipped with the app.
  const builtIn = drill ? drillVideoFor(drill.id) : null;
  const video = videoUrl ?? builtIn;
  const [tab, setTab] = useState<'anim' | 'stills' | 'video' | 'mine'>('anim');
  const [mineError, setMineError] = useState<string | null>(null);
  const loc = settings.locale;
  const main = useMemo(() => (drill ? mainTerm(drill, animFor(drill)) : null), [drill]);
  /** The screen's texts in reading order, each term linked where it first appears. */
  const text = useMemo(() => {
    const steps = drill?.steps?.[loc] ?? [];
    const how = main?.how?.[loc] ?? [];
    const tips = drill?.tips[loc] ?? [];
    const mistakes = drill?.mistakes[loc] ?? [];
    const all = linkTexts([drill?.description[loc] ?? '', ...steps, drill?.success?.[loc] ?? '', ...how, ...tips, ...mistakes], loc);
    const take = (n: number) => all.splice(0, n);
    return { description: take(1)[0], steps: take(steps.length), success: take(1)[0], how: take(how.length), tips: take(tips.length), mistakes: take(mistakes.length) };
  }, [drill, main, loc]);
  /** Terms the player meets here, the drill's own stroke first. */
  const terms = useMemo(
    () => (drill && main ? [...new Set([main.id, ...termsIn([drill.name[loc], drill.description[loc], ...(drill.steps?.[loc] ?? [])], loc)])].slice(0, MAX_TERMS) : []),
    [drill, main, loc],
  );
  useEffect(() => {
    if (videoUrl) setTab('video');
  }, [videoUrl]);

  useEffect(() => {
    if (!drill?.videoPath || !supabase || !has('videos')) return;
    supabase.storage
      .from('drill-videos')
      .createSignedUrl(drill.videoPath, 3600)
      .then(({ data: d }) => setVideoUrl(d?.signedUrl ?? null));
  }, [drill?.videoPath, has]);

  if (!drill) {
    return (
      <Screen>
        <ModalHeader onClose={() => router.back()} />
        <Txt dim>{t('drill.notFound')}</Txt>
      </Screen>
    );
  }

  const series = successSeries(data.sessions, drill.id).slice(-12);

  const startDrill = () =>
    start({
      id: `drill:${drill.id}`,
      name: drill.name,
      source: 'custom',
      items: [{ drillId: drill.id, sec: drill.reps ? 0 : drill.durationSec, reps: drill.reps ?? 0, restSec: 0 }],
    });

  return (
    <InWorkout.Provider value={!!inWorkout}>
      <Screen
        footer={
          // Opened from a running workout: reading only, and one way back to it.
          inWorkout ? <Button title={t('drill.backToWorkout')} icon="play" onPress={() => router.back()} /> : <Button title={t('drill.start')} icon="play" onPress={startDrill} />
        }
      >
        <ModalHeader onClose={() => router.back()} />
        <CatTag label={t(`cat.${drill.category}` as 'cat.fh')} />
        <Txt v="h1">{L(drill.name)}</Txt>
        <Row gap={space.sm} style={{ marginTop: space.sm }}>
          {drill.premium ? <ProBadge /> : null}
          <LevelTag level={drill.level} />
        </Row>

        {/* The moment of this screen: the animated demo, full width. A filmed video can replace it. */}
        <View style={{ marginTop: space.xl, gap: space.sm }}>
          <Segmented<typeof tab>
            options={[
              { value: 'anim', label: t('drill.tabDemo') },
              { value: 'stills', label: t('drill.stills') },
              ...(video != null ? [{ value: 'video' as const, label: t('anim.video') }] : []),
              { value: 'mine', label: t('drill.myVideo') },
            ]}
            value={tab}
            onChange={setTab}
          />
          {tab === 'anim' && (
            <>
              <DrillAnimation spec={animFor(drill)} lefty={settings.handedness === 'left'} steps={!drill.steps} />
              <Txt v="caption" dim>
                {t('anim.legend')}
              </Txt>
            </>
          )}
          {tab === 'stills' && (
            <>
              <DrillStills spec={animFor(drill)} lefty={settings.handedness === 'left'} />
              <Txt v="caption" dim>
                {t('drill.stillsHint')}
              </Txt>
            </>
          )}
          {tab === 'video' && video != null ? (
            videoUrl ? (
              <DrillVideo source={videoUrl} />
            ) : (
              <>
                <DrillVideo source={video} portrait />
                <Txt v="caption" dim>
                  {t('drill.videoHint')}
                </Txt>
              </>
            )
          ) : null}
          {tab === 'mine' && (
            <MyVideo
              uri={settings.drillVideos[drill.id] ?? null}
              error={mineError}
              onPick={async (source) => {
                setMineError(null);
                try {
                  const uri = await pickVideo(source, drill.id);
                  if (uri) updateSettings({ drillVideos: { ...settings.drillVideos, [drill.id]: uri } });
                } catch (e) {
                  setMineError(e instanceof Error && e.message === 'permission' ? t('common.permBody') : t('drill.myVideoError'));
                }
              }}
              onRemove={() => {
                const uri = settings.drillVideos[drill.id];
                const rest = { ...settings.drillVideos };
                delete rest[drill.id];
                updateSettings({ drillVideos: rest });
                if (uri && Platform.OS !== 'web') {
                  try {
                    new File(uri).delete();
                  } catch {
                    /* already gone */
                  }
                }
              }}
            />
          )}
        </View>

        {/* Facts: volume, level, who you need */}
        <Row gap={0} style={{ marginTop: space.xl, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingVertical: space.md }}>
          <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <Num size={28} style={{ fontFamily: fonts.numHeavy }}>{drill.reps ? drill.reps : Math.round(drill.durationSec / 60)}</Num>
            <Txt v="caption" dim>
              {drill.reps ? t('drill.repsUnit') : t('drill.minUnit')}
            </Txt>
          </View>
          <View style={{ width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.border }} />
          <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View style={{ height: 32, justifyContent: 'center' }}>
              <LevelBars level={drill.level} color={colors.accent} />
            </View>
            <Txt v="caption" dim>
              {t(`level.${drill.level}` as 'level.1')}
            </Txt>
          </View>
          <View style={{ width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.border }} />
          <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View style={{ height: 32, justifyContent: 'center' }}>
              <Icon name={drill.modes.includes('partner') ? 'users' : 'user'} size={22} color={colors.text} strokeWidth={1.8} />
            </View>
            <Txt v="caption" dim numberOfLines={1}>
              {drill.modes.map((m) => t(`mode.${m}` as 'mode.solo')).join(' · ')}
            </Txt>
          </View>
        </Row>

        <View style={{ marginTop: space.xl }}>
          <TermText parts={text.description} large />
        </View>

        {text.steps.length ? (
          <Section title={t('drill.steps')}>
            <Steps items={text.steps} />
          </Section>
        ) : null}

        {drill.success ? (
          <View style={{ marginTop: space.xl, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: space.xs }}>
            <Row gap={space.sm}>
              <Icon name="check" size={18} color={colors.success} strokeWidth={2.6} />
              <Txt style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 }}>{t('drill.success')}</Txt>
            </Row>
            <TermText parts={text.success} />
            <Txt v="caption" dim>
              {t('drill.successHint')}
            </Txt>
          </View>
        ) : null}

        {main?.how ? (
          <Section title={t('drill.howStroke', { name: L(main.name) })} action={<LinkAction label={t('drill.aboutTerm')} onPress={() => openTerm(main.id, !!inWorkout)} />}>
            <Steps items={text.how} />
          </Section>
        ) : null}

        <Section title={t('drill.tips')}>
          {text.tips.map((tip, i) => (
            <Row key={i} gap={space.md} style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
              <View style={{ width: 16, height: 24, justifyContent: 'center' }}>
                <Icon name="check" size={14} color={colors.success} strokeWidth={2.4} />
              </View>
              <View style={{ flex: 1 }}>
                <TermText parts={tip} />
              </View>
            </Row>
          ))}
        </Section>
        <Section title={t('drill.mistakes')}>
          {text.mistakes.map((m, i) => (
            <Row key={i} gap={space.md} style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
              <View style={{ width: 16, height: 24, justifyContent: 'center' }}>
                <Icon name="close" size={14} color={colors.danger} strokeWidth={2.4} />
              </View>
              <View style={{ flex: 1 }}>
                <TermText parts={m} />
              </View>
            </Row>
          ))}
        </Section>

        {terms.length ? (
          <Section title={t('drill.terms')} action={inWorkout ? undefined : <LinkAction label={t('drill.allTerms')} onPress={() => router.push('/glossary')} />}>
            <TermRows ids={terms} />
          </Section>
        ) : null}

        {!inWorkout && (drill.easierId || drill.harderId) && (
          <Section title={t('drill.progression')}>
            <Row>
              {drill.easierId && (
                <Button title={t('drill.easier')} variant="secondary" size="md" style={{ flex: 1 }} onPress={() => router.replace({ pathname: '/drill/[id]', params: { id: drill.easierId! } })} />
              )}
              {drill.harderId && (
                <Button title={t('drill.harder')} variant="secondary" size="md" style={{ flex: 1 }} onPress={() => (getDrill(drill.harderId!) ? router.replace({ pathname: '/drill/[id]', params: { id: drill.harderId! } }) : requireFeature('fullLibrary'))} />
              )}
            </Row>
          </Section>
        )}

        {!inWorkout && series.length > 1 && (
          <Section title={t('drill.yourProgress')}>
            <Card>
              <LineChart data={series.map((p) => ({ label: shortDate(p.date, settings.locale), value: p.pct }))} />
            </Card>
          </Section>
        )}
      </Screen>
    </InWorkout.Provider>
  );
}

/** Rendered drill videos are 720 x 900. */
const DEMO_ASPECT = 720 / 900;

function DrillVideo({ source, sound, portrait }: { source: string | number; sound?: boolean; portrait?: boolean }) {
  const { colors } = useTheme();
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = !sound;
    if (portrait) p.play();
  });
  return (
    <VideoView
      player={player}
      style={
        portrait
          ? { width: '100%', maxWidth: 460, alignSelf: 'center', aspectRatio: DEMO_ASPECT, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.bg }
          : { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: 'black' }
      }
      nativeControls
      contentFit="contain"
    />
  );
}


/** Film or pick a clip and keep a copy in the app's own storage, so it survives cache cleanup. */
async function pickVideo(source: 'camera' | 'library', drillId: string): Promise<string | null> {
  const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('permission');
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: 'videos', videoMaxDuration: 60, quality: 0.7 };
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets[0]) return null;
  const src = res.assets[0].uri;
  if (Platform.OS === 'web') return src;
  const dir = new Directory(Paths.document, 'drill-videos');
  if (!dir.exists) dir.create();
  const ext = src.split('?')[0].split('.').pop()?.toLowerCase() || 'mp4';
  const dest = new File(dir, `${drillId}-${Date.now()}.${ext.length <= 4 ? ext : 'mp4'}`);
  new File(src).copy(dest);
  return dest.uri;
}

function MyVideo({ uri, error, onPick, onRemove }: { uri: string | null; error: string | null; onPick: (s: 'camera' | 'library') => void; onRemove: () => void }) {
  return (
    <View style={{ gap: space.sm }}>
      {uri ? (
        <>
          <DrillVideo source={uri} sound />
          <Row gap={space.sm}>
            <Button title={t('drill.myVideoReplace')} variant="secondary" size="md" style={{ flex: 1 }} onPress={() => onPick('library')} />
            <Button title={t('drill.myVideoRemove')} variant="ghost" size="md" onPress={onRemove} />
          </Row>
        </>
      ) : (
        <Card style={{ gap: space.md }}>
          <Txt dim>{t('drill.myVideoBody')}</Txt>
          <Row gap={space.sm}>
            {Platform.OS !== 'web' && <Button title={t('drill.myVideoFilm')} icon="video" size="md" style={{ flex: 1 }} onPress={() => onPick('camera')} />}
            <Button title={t('drill.myVideoPick')} variant="secondary" size="md" style={{ flex: 1 }} onPress={() => onPick('library')} />
          </Row>
        </Card>
      )}
      {error && <Notice tone="error" body={error} />}
      <Txt v="caption" dim>
        {t('drill.myVideoPrivacy')}
      </Txt>
    </View>
  );
}
