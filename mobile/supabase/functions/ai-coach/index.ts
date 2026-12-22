/**
 * AI coach — stroke feedback from a short clip.
 *
 * The phone extracts ~6 still frames from the athlete's clip (the video itself never
 * leaves the device) and sends them here as base64 JPEGs. This function:
 *   1. authenticates the user and checks the premium entitlement and the age gate,
 *   2. reserves one of the user's AI_DAILY_LIMIT analyses per 24 h (atomically, in SQL),
 *   3. asks Claude for structured feedback on stance, grip and arm motion,
 *   4. stores the result in ai_feedback and returns it.
 *
 * Secrets (set with `supabase secrets set`): ANTHROPIC_API_KEY.
 */
import Anthropic from 'npm:@anthropic-ai/sdk@1';
import { z } from 'npm:zod@3';
import { corsHeaders, env, error, json } from '../_shared/http.ts';
import { adminClient, getUser, rpcBool } from '../_shared/supabase.ts';

const MODEL = 'claude-opus-5-5';
const DAILY_LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') ?? '10');
const MAX_FRAMES = 8;
const MAX_FRAME_CHARS = 700_000; // ~500 KB JPEG per frame

const STROKES = ['fh_drive', 'bh_drive', 'fh_loop', 'bh_loop', 'serve', 'push', 'flick', 'block'] as const;

/** Drills the coach may recommend (ids exist in the app catalog). */
const RECOMMENDABLE: Record<(typeof STROKES)[number], string[]> = {
  fh_drive: ['fw_shadow', 'fh_cross', 'fh_line', 'fh_2pt'],
  bh_drive: ['fw_shadow', 'bh_cross', 'bh_line', 'bh_punch'],
  fh_loop: ['ts_basic', 'ts_vs_block', 'ts_loop', 'fw_pivot'],
  bh_loop: ['ts_bh', 'bh_cross', 'bh_fh_mix'],
  serve: ['sv_short', 'sv_target', 'sv_pendulum', 'sv_reverse'],
  push: ['ch_push', 'ch_short', 'ch_vary'],
  flick: ['rc_push', 'rc_flick', 'rc_banana'],
  block: ['bl_basic', 'bl_active', 'bl_chop'],
};

const Body = z.object({
  stroke: z.enum(STROKES),
  handedness: z.enum(['right', 'left']),
  locale: z.enum(['he', 'en']),
  frames: z.array(z.string().min(100).max(MAX_FRAME_CHARS)).min(2).max(MAX_FRAMES),
});

const Area = z.object({
  rating: z.enum(['good', 'ok', 'needs_work']),
  observation: z.string(),
  fix: z.string(),
});
const Feedback = z.object({
  visibility: z.enum(['clear', 'partial', 'not_visible']),
  overall: z.number().int(),
  summary: z.string(),
  stance: Area,
  grip: Area,
  arm: Area,
  priority: z.string(),
  drills: z.array(z.string()),
});
export type FeedbackResult = z.infer<typeof Feedback>;

const area = {
  type: 'object',
  additionalProperties: false,
  required: ['rating', 'observation', 'fix'],
  properties: {
    rating: { type: 'string', enum: ['good', 'ok', 'needs_work'] },
    observation: { type: 'string', description: 'What you can actually see in the frames.' },
    fix: { type: 'string', description: 'One concrete correction the player can try next session.' },
  },
};

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['visibility', 'overall', 'summary', 'stance', 'grip', 'arm', 'priority', 'drills'],
  properties: {
    visibility: {
      type: 'string',
      enum: ['clear', 'partial', 'not_visible'],
      description: 'How well the player and the stroke can be seen in the frames.',
    },
    overall: { type: 'integer', description: 'Overall technique score from 1 to 10.' },
    summary: { type: 'string', description: 'Two or three encouraging sentences.' },
    stance: area,
    grip: area,
    arm: area,
    priority: { type: 'string', description: 'The single most important thing to work on.' },
    drills: { type: 'array', items: { type: 'string' }, description: 'Up to 3 drill ids from the allowed list.' },
  },
};

const STROKE_NAMES: Record<string, string> = {
  fh_drive: 'forehand drive', bh_drive: 'backhand drive', fh_loop: 'forehand topspin loop',
  bh_loop: 'backhand topspin', serve: 'serve', push: 'push', flick: 'flick', block: 'block',
};

function systemPrompt(locale: 'he' | 'en') {
  return [
    'You are an experienced, encouraging table tennis coach reviewing a player through an app.',
    'You receive still frames taken in order from a short phone video of one stroke.',
    'Judge stance (feet, knees, balance, distance from the table), grip (shakehand or penhold, how the fingers sit on the blade, tension) and arm motion (backswing, contact point, follow-through, use of body rotation).',
    'Only describe what is visible. If an aspect cannot be seen (for example the grip is hidden or the frames are blurry), say so in the observation, rate it "ok", and suggest how to film it better.',
    'If the frames do not show a person playing table tennis, set visibility to "not_visible", score 1, and explain how to record a usable clip.',
    'Keep it short and practical: one observation and one fix per area, in plain words for amateurs aged 12 to 60.',
    'Never comment on the player\'s body, appearance, age or identity — only on technique.',
    locale === 'he'
      ? 'Write every text field in Hebrew.'
      : 'Write every text field in English.',
  ].join('\n');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return error('method_not_allowed', 405);

  const admin = adminClient();
  const user = await getUser(req, admin);
  if (!user) return error('unauthorized', 401);

  // Entitlement and age gate are checked server-side; the client check is only UX.
  if (!(await rpcBool(admin, 'has_premium', { uid: user.id }))) return error('premium_required', 403);
  if (!(await rpcBool(admin, 'cloud_allowed', { uid: user.id }))) return error('consent_required', 403);

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    return error('bad_request', 400, e instanceof Error ? e.message : 'invalid body');
  }

  // Reserve today's slot before calling the model, in one locked step (reserve_ai_slot),
  // so parallel requests cannot pass the limit. The row is filled in below.
  const { data: slot, error: slotError } = await admin.rpc('reserve_ai_slot', {
    uid: user.id,
    stroke: body.stroke,
    daily_limit: DAILY_LIMIT,
  });
  if (slotError) {
    console.error('reserve_ai_slot failed', slotError);
    return error('server_error', 500);
  }
  if (!slot) return error('rate_limited', 429, `Daily limit of ${DAILY_LIMIT} analyses reached`);
  const finish = (patch: Record<string, unknown>) => admin.from('ai_feedback').update(patch).eq('id', slot as string);

  const allowed = RECOMMENDABLE[body.stroke];
  const anthropic = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });

  const content: Anthropic.Beta.BetaContentBlockParam[] = body.frames.map((data) => ({
    type: 'image',
    source: { type: 'base64', media_type: 'image/jpeg', data: data.replace(/^data:image\/\w+;base64,/, '') },
  }));
  content.push({
    type: 'text',
    text:
      `These ${body.frames.length} frames show a ${body.handedness}-handed player performing a ${STROKE_NAMES[body.stroke]}, in time order.\n` +
      `Give your feedback. For "drills", choose up to 3 ids from this list only: ${allowed.join(', ')}.`,
  });

  let feedback: FeedbackResult;
  try {
    const response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      // If the primary model declines, the API retries on Anthropic's recommended fallback.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: systemPrompt(body.locale),
      messages: [{ role: 'user', content }],
    });

    if (response.stop_reason === 'refusal') {
      await finish({ status: 'refused' });
      return error('refused', 422, 'The analysis could not be completed for this clip.');
    }
    if (response.stop_reason === 'max_tokens') throw new Error('response truncated');

    const text = response.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') throw new Error('no text block in response');
    feedback = Feedback.parse(JSON.parse(text.text));
  } catch (e) {
    console.error('ai-coach failed', e);
    await finish({ status: 'error' });
    return error('analysis_failed', 502, 'The analysis failed. Please try again.');
  }

  // Keep the output within the contract even if the model strays.
  feedback.overall = Math.min(10, Math.max(1, Math.round(feedback.overall)));
  feedback.drills = feedback.drills.filter((d) => allowed.includes(d)).slice(0, 3);

  const { data, error: saveError } = await finish({ result: feedback, status: 'ok' }).select('id, created_at').single();
  if (saveError) console.error('ai_feedback update failed', saveError);

  return json({ id: data?.id ?? null, createdAt: data?.created_at ?? new Date().toISOString(), stroke: body.stroke, feedback });
});
