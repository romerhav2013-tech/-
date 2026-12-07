import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button, Card, Chip, Gap, ModalHeader, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { DrillAnimation } from '@/components/DrillAnimation';
import { Icon } from '@/components/Icon';
import { LineChart } from '@/components/charts';
import { animFor } from '@/domain/drills/animSpecs';
import { successSeries } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { useStartWorkout } from '@/lib/plans';
import { radius, space, useTheme } from '@/lib/theme';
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

  return (
    <Screen>
      <ModalHeader onClose={() => router.back()} />
      <Txt v="h1">{L(drill.name)}</Txt>
      <Row gap={6} style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
        <Pill label={t(`cat.${drill.category}` as 'cat.fh')} />
        <Pill label={t(`level.${drill.level}` as 'level.1')} color={colors.textDim} />
        <Pill label={drill.reps ? t('common.reps', { n: drill.reps }) : t('common.minShort', { n: Math.round(drill.durationSec / 60) })} color={colors.textDim} icon="clock" />
        {drill.modes.map((m) => (
          <Pill key={m} label={t(`mode.${m}` as 'mode.solo')} color={colors.info} />
        ))}
      </Row>

      {/* Animated demo for every drill; a filmed video, once uploaded, can be shown instead. */}
      <View style={{ marginTop: space.lg, gap: space.sm }}>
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

      <Gap />
      <Txt v="bodyLg">{L(drill.description)}</Txt>

      <Section title={t('drill.tips')}>
        {drill.tips[settings.locale].map((tip) => (
          <Row key={tip} style={{ alignItems: 'flex-start', marginBottom: 8 }}>
            <Icon name="check" size={20} color={colors.success} />
            <Txt style={{ flex: 1 }}>{tip}</Txt>
          </Row>
        ))}
      </Section>
      <Section title={t('drill.mistakes')}>
        {drill.mistakes[settings.locale].map((m) => (
          <Row key={m} style={{ alignItems: 'flex-start', marginBottom: 8 }}>
            <Icon name="close" size={20} color={colors.danger} />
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

      <Gap h={space.xl} />
      <Button
        title={t('drill.start')}
        icon="play"
        onPress={() =>
          start({
            id: `drill:${drill.id}`,
            name: drill.name,
            source: 'custom',
            items: [{ drillId: drill.id, sec: drill.reps ? 0 : drill.durationSec, reps: drill.reps ?? 0, restSec: 0 }],
          })
        }
      />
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
      style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' }}
      nativeControls
      contentFit="contain"
    />
  );
}

