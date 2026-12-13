import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button, Card, Chip, Eyebrow, Gap, LevelBars, ModalHeader, Num, Row, Screen, Section, Txt } from '@/components/ui';
import { DrillAnimation } from '@/components/DrillAnimation';
import { Icon } from '@/components/Icon';
import { LineChart } from '@/components/charts';
import { animFor } from '@/domain/drills/animSpecs';
import { successSeries } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { useStartWorkout } from '@/lib/plans';
import { CATEGORY_COLORS, fonts, radius, space, useTheme } from '@/lib/theme';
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
      <Eyebrow color={CATEGORY_COLORS[drill.category] ?? colors.accent}>{t(`cat.${drill.category}` as 'cat.fh')}</Eyebrow>
      <Txt v="h1" style={{ marginTop: 2 }}>
        {L(drill.name)}
      </Txt>
      <Row gap={0} style={{ marginTop: space.lg, backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: space.md }}>
        <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <View style={{ height: 28, justifyContent: 'flex-end' }}>
            <LevelBars level={drill.level} color={colors.text} />
          </View>
          <Txt v="caption" dim>
            {t(`level.${drill.level}` as 'level.1')}
          </Txt>
        </View>
        <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: colors.surface2 }} />
        <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <Num size={28}>{drill.reps ? drill.reps : Math.round(drill.durationSec / 60)}</Num>
          <Txt v="caption" dim>
            {drill.reps ? t('drill.repsUnit') : t('drill.minUnit')}
          </Txt>
        </View>
        <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: colors.surface2 }} />
        <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <View style={{ height: 28, justifyContent: 'center' }}>
            <Icon name={drill.modes.includes('partner') ? 'users' : 'user'} size={22} color={colors.text} />
          </View>
          <Txt v="caption" dim numberOfLines={1}>
            {drill.modes.map((m) => t(`mode.${m}` as 'mode.solo')).join(' · ')}
          </Txt>
        </View>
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
        <Card>
          {drill.tips[settings.locale].map((tip, i) => (
            <Row key={tip} style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.success + '26', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Txt style={{ fontFamily: fonts.numHeavy, fontSize: 13 }} color={colors.success}>
                  {i + 1}
                </Txt>
              </View>
              <Txt style={{ flex: 1 }}>{tip}</Txt>
            </Row>
          ))}
        </Card>
      </Section>
      <Section title={t('drill.mistakes')}>
        <Card>
          {drill.mistakes[settings.locale].map((m) => (
            <Row key={m} style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.danger + '26', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Icon name="close" size={12} color={colors.danger} strokeWidth={3} />
              </View>
              <Txt style={{ flex: 1 }}>{m}</Txt>
            </Row>
          ))}
        </Card>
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

