import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button, Card, CatTag, Chip, Gap, Notice, LevelBars, LevelTag, ModalHeader, Num, ProBadge, Row, Screen, Section, Txt } from '@/components/ui';
import { DrillAnimation, DrillStills } from '@/components/DrillAnimation';
import { Icon } from '@/components/Icon';
import { LineChart } from '@/components/charts';
import { animFor } from '@/domain/drills/animSpecs';
import { drillVideoFor } from '@/content/drillVideos';
import { successSeries } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { useStartWorkout } from '@/lib/plans';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function DrillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
    <Screen footer={<Button title={t('drill.start')} icon="play" onPress={startDrill} />}>
      <ModalHeader onClose={() => router.back()} />
      <CatTag label={t(`cat.${drill.category}` as 'cat.fh')} />
      <Txt v="h1">{L(drill.name)}</Txt>
      <Row gap={space.sm} style={{ marginTop: space.sm }}>
        {drill.premium ? <ProBadge /> : null}
        <LevelTag level={drill.level} />
      </Row>

      {/* The moment of this screen: the animated demo, full width. A filmed video can replace it. */}
      <View style={{ marginTop: space.xl, gap: space.sm }}>
        <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
          <Chip label={t('anim.title')} icon="play" active={tab === 'anim'} onPress={() => setTab('anim')} />
          <Chip label={t('drill.stills')} active={tab === 'stills'} onPress={() => setTab('stills')} />
          {video != null ? <Chip label={t('anim.video')} icon="video" active={tab === 'video'} onPress={() => setTab('video')} /> : null}
          <Chip label={t('drill.myVideo')} icon="video" active={tab === 'mine'} onPress={() => setTab('mine')} />
        </Row>
        {tab === 'anim' && (
          <>
            <DrillAnimation spec={animFor(drill)} lefty={settings.handedness === 'left'} />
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
                setMineError(e instanceof Error && e.message === 'permission' ? t('ai.permBody') : t('drill.myVideoError'));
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

      <Gap h={space.xl} />
      <Txt v="bodyLg" style={{ fontFamily: fonts.regular }}>
        {L(drill.description)}
      </Txt>

      <Section title={t('drill.tips')}>
        {drill.tips[settings.locale].map((tip, i) => (
          <Row key={tip} gap={space.md} style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
            <Num size={18} color={colors.textDim} style={{ width: 16, lineHeight: 24 }}>
              {i + 1}
            </Num>
            <Txt style={{ flex: 1 }}>{tip}</Txt>
          </Row>
        ))}
      </Section>
      <Section title={t('drill.mistakes')}>
        {drill.mistakes[settings.locale].map((m) => (
          <Row key={m} gap={space.md} style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
            <View style={{ width: 16, height: 24, justifyContent: 'center' }}>
              <Icon name="close" size={14} color={colors.danger} strokeWidth={2.4} />
            </View>
            <Txt style={{ flex: 1 }}>{m}</Txt>
          </Row>
        ))}
      </Section>

      {(drill.easierId || drill.harderId) && (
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

      {series.length > 1 && (
        <Section title={t('drill.yourProgress')}>
          <Card>
            <LineChart data={series.map((p) => ({ label: shortDate(p.date, settings.locale), value: p.pct }))} />
          </Card>
        </Section>
      )}
    </Screen>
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
