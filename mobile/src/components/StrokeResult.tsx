import { useState } from 'react';
import { Image, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { router } from 'expo-router';
import { Card, Chip, Eyebrow, Num, Pill, Row, Section, Txt } from './ui';
import { Ring } from './brand';
import { Icon } from './Icon';
import { AREA_OF, LM_SIZE, type Analysis, type AreaId, type Check, type Hand, type PoseFrame, type Rating } from '@/domain/stroke/analyze';
import { CHECKS, drillsFor, say } from '@/domain/stroke/feedback';
import { ARMS, BONES, cropAround, frameAt } from '@/domain/stroke/view';
import type { Still } from '@/lib/poseTypes';
import { L, t, type TKey } from '@/lib/i18n';
import { radius, space, useTheme } from '@/lib/theme';
import { useSubscription } from '@/providers/Subscription';

const AREAS: AreaId[] = ['stance', 'body', 'arm'];

/** What the coach measured in one clip: the pictures, the one thing to work on, then every check. */
export function StrokeResult({ analysis, pictures }: { analysis: Analysis; pictures?: { stills: Still[]; frames: PoseFrame[]; hand: Hand } }) {
  const { colors } = useTheme();
  const { nameOf, getDrill } = useSubscription();
  const rated = analysis.checks.filter((c) => c.rating);
  const good = rated.filter((c) => c.rating === 'good').length;
  const hidden = analysis.checks.filter((c) => !c.rating);
  const first = rated.find((c) => c.id === analysis.priority);
  const lines = first ? say(first, analysis.stroke) : null;
  const drills = drillsFor(analysis.stroke, analysis.priority).filter((id) => getDrill(id));

  return (
    <Section title={t(`stroke.${analysis.stroke}` as TKey)}>
      {pictures && pictures.stills.length > 0 && <Moments {...pictures} />}

      <Card>
        <Row gap={space.lg}>
          <Ring value={rated.length ? good / rated.length : 0} size={84} stroke={6}>
            <Num size={28}>{`${good}/${rated.length}`}</Num>
          </Ring>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt bold>{t('ai.inRange', { a: good, b: rated.length })}</Txt>
            <Txt v="caption" dim>
              {analysis.strokes === 1 ? t('ai.strokes1') : t('ai.strokesN', { n: analysis.strokes })}
            </Txt>
          </View>
        </Row>
        {analysis.otherSide && (
          <Txt v="caption" style={{ marginTop: space.md }}>
            {t('ai.otherSide')}
          </Txt>
        )}
      </Card>

      <Card style={{ marginTop: space.md }}>
        <Eyebrow>{lines ? t('ai.priority') : t('ai.allGood')}</Eyebrow>
        {lines ? (
          <>
            <Txt v="title" style={{ marginTop: 4 }}>
              {L(lines.name)}
            </Txt>
            <Txt style={{ marginTop: space.sm }}>{L(lines.saw)}</Txt>
            {lines.fix && <Fix text={L(lines.fix)} />}
          </>
        ) : (
          <Txt style={{ marginTop: 4 }}>{t('ai.allGoodBody')}</Txt>
        )}
        {drills.length > 0 && (
          <View style={{ marginTop: space.md, gap: 6 }}>
            <Eyebrow>{t('ai.recommended')}</Eyebrow>
            <Row style={{ flexWrap: 'wrap' }} gap={8}>
              {drills.map((id) => (
                <Chip key={id} label={L(nameOf(id))} icon="play" onPress={() => router.push({ pathname: '/drill/[id]', params: { id } })} />
              ))}
            </Row>
          </View>
        )}
      </Card>

      {AREAS.map((area) => {
        // The first thing to work on has its own card above.
        const checks = rated.filter((c) => AREA_OF[c.id] === area && c.id !== analysis.priority);
        return checks.length ? (
          <Card key={area} style={{ marginTop: space.md }}>
            <Txt v="title">{t(`ai.${area}` as TKey)}</Txt>
            {checks.map((c, i) => (
              <View key={c.id} style={{ marginTop: space.md, paddingTop: i ? space.md : 0, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <CheckLine check={c} stroke={analysis.stroke} />
              </View>
            ))}
          </Card>
        ) : null;
      })}

      {hidden.length > 0 && (
        <Txt v="caption" dim style={{ marginTop: space.md }}>
          {t('ai.notSeen', { list: hidden.map((c) => L(CHECKS[c.id].name)).join(', ') })}
        </Txt>
      )}
    </Section>
  );
}

function Fix({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <Row gap={space.sm} style={{ marginTop: space.sm, alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 3 }}>
        <Icon name="target" size={18} color={colors.textDim} strokeWidth={1.8} />
      </View>
      <Txt bold style={{ flex: 1 }}>
        {text}
      </Txt>
    </Row>
  );
}

function CheckLine({ check, stroke }: { check: Check; stroke: Analysis['stroke'] }) {
  const { colors } = useTheme();
  const lines = say(check, stroke);
  if (!lines || !check.rating) return null;
  const tone: Record<Rating, string> = { good: colors.success, ok: colors.warning, needs_work: colors.danger };
  return (
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt bold style={{ flex: 1 }}>
          {L(lines.name)}
        </Txt>
        <Pill label={t(`ai.rating.${check.rating}` as TKey)} color={tone[check.rating]} />
      </Row>
      <Txt style={{ marginTop: 4 }}>{L(lines.saw)}</Txt>
      {lines.fix && <Fix text={L(lines.fix)} />}
    </>
  );
}

const RATIO = 0.72;

/** Start, contact and finish of the clearest stroke, with the body the phone found drawn on them. */
function Moments({ stills, frames, hand }: { stills: Still[]; frames: PoseFrame[]; hand: Hand }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const bodies = stills.map((s) => frameAt(frames, s.t));
  const crop = cropAround(bodies.filter((b) => b !== null), stills[0].width, stills[0].height, RATIO);
  const w = (width - 2 * space.sm) / 3;
  const h = w / RATIO;
  const k = w / crop.w;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ marginBottom: space.md }}>
      {width > 0 && (
        <Row gap={space.sm} style={{ alignItems: 'flex-start' }}>
          {stills.map((s, i) => {
            const lm = bodies[i]?.lm;
            const at = (p: number): [number, number] => [(lm![p * LM_SIZE] * s.width - crop.x) * k, (lm![p * LM_SIZE + 1] * s.height - crop.y) * k];
            const line = (color: string, thick: number) =>
              function Bone([a, b]: [number, number]) {
                const [x1, y1] = at(a);
                const [x2, y2] = at(b);
                return <Line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={thick} strokeLinecap="round" />;
              };
            const label = t(`ai.moment${i + 1}` as TKey);
            return (
              <View key={s.uri} style={{ width: w }}>
                {/* Positions come from the picture, so they never mirror in Hebrew. */}
                <View style={{ direction: 'ltr', width: w, height: h, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.surface2 }}>
                  <Image
                    source={{ uri: s.uri }}
                    accessibilityLabel={label}
                    style={{ position: 'absolute', left: -crop.x * k, top: -crop.y * k, width: s.width * k, height: s.height * k }}
                  />
                  {lm && (
                    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
                      {BONES.map(line(colors.onInverse, 2))}
                      {ARMS[hand].map(line(colors.accent, 4))}
                    </Svg>
                  )}
                </View>
                <Txt v="caption" dim center style={{ marginTop: 4 }}>
                  {label}
                </Txt>
              </View>
            );
          })}
        </Row>
      )}
    </View>
  );
}
