import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button, Card, CatTag, Chip, Gap, LevelBars, ModalHeader, Num, Row, Screen, Section, TableLine, Txt } from '@/components/ui';
import { DrillAnimation } from '@/components/DrillAnimation';
import { Icon } from '@/components/Icon';
import { LineChart } from '@/components/charts';
import { animFor } from '@/domain/drills/animSpecs';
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
  const { data, settings } = useApp();
  const { getDrill, has, requireFeature } = useSubscription();
  const start = useStartWorkout();
  const drill = getDrill(id);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [showVideo, setShowVideo] = useState(true);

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
      <CatTag cat={drill.category} label={t(`cat.${drill.category}` as 'cat.fh')} />
      <Txt v="h1">{L(drill.name)}</Txt>
      <TableLine />

      {/* The moment of this screen: the animated demo, full width. A filmed video can replace it. */}
      <View style={{ marginTop: space.xl, gap: space.sm }}>
        {videoUrl && (
          <Row gap={space.sm}>
            <Chip label={t('anim.title')} icon="play" active={!showVideo} onPress={() => setShowVideo(false)} />
            <Chip label={t('anim.video')} icon="video" active={showVideo} onPress={() => setShowVideo(true)} />
          </Row>
        )}
        {videoUrl && showVideo ? <DrillVideo url={videoUrl} /> : <DrillAnimation spec={animFor(drill)} lefty={settings.handedness === 'left'} />}
        {!(videoUrl && showVideo) && (
          <Txt v="caption" dim>
            {t('anim.legend')}
          </Txt>
        )}
      </View>

      {/* Facts: volume, level, who you need */}
      <Row gap={0} style={{ marginTop: space.xl, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingVertical: space.md }}>
        <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <Num size={30}>{drill.reps ? drill.reps : Math.round(drill.durationSec / 60)}</Num>
          <Txt v="caption" dim>
            {drill.reps ? t('drill.repsUnit') : t('drill.minUnit')}
          </Txt>
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.border }} />
        <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <View style={{ height: 32, justifyContent: 'center' }}>
            <LevelBars level={drill.level} color={colors.text} />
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

function DrillVideo({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });
  return (
    <VideoView
      player={player}
      style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: 'black' }}
      nativeControls
      contentFit="contain"
    />
  );
}

