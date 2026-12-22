/**
 * Parental consent for users aged 12–15.
 *
 *   POST (JSON, user's access token)  { action: "request", parentEmail, locale }
 *        → creates a one-time token and a 6-digit code (only hashes are stored) and emails
 *          the parent the code (plus a link, when CONSENT_PAGE_URL is set).
 *   POST (JSON, user's access token)  { action: "verify_code", code }
 *        → the child types the code the parent gave them; a match records consent.
 *          At most MAX_CODE_ATTEMPTS wrong guesses per request.
 *   GET  ?token=…                      → page explaining what the parent agrees to, with
 *                                        Approve / Decline buttons. GET never changes
 *                                        anything (mail scanners open links automatically).
 *   POST (form or JSON)  { token, decision: "granted" | "denied" }
 *        → records the decision on the request and on the child's profile.
 *
 * Email is sent with Resend when RESEND_API_KEY and CONSENT_FROM_EMAIL are set; otherwise
 * the function returns { sent: false } and logs the link (for development only).
 *
 * The code works everywhere. The link is only included when CONSENT_PAGE_URL is set, because
 * the default *.supabase.co domain serves HTML as plain text: point it at a page on your own
 * website that shows the explanation and POSTs { token, decision } here (or at this function
 * on a custom domain).
 */
import { corsHeaders, error, json } from '../_shared/http.ts';
import { adminClient, getUser } from '../_shared/supabase.ts';

const MAX_REQUESTS_PER_DAY = 3;
const MAX_CODE_ATTEMPTS = 5;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function randomCode(): string {
  const b = new Uint32Array(1);
  crypto.getRandomValues(b);
  return String(100000 + (b[0] % 900000));
}
const codeHash = (userId: string, code: string) => sha256(`${userId}:${code}`);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const TEXT = {
  he: {
    dir: 'rtl',
    subject: 'בקשת אישור הורה — TT Coach',
    email: (code: string, link: string | null) =>
      `שלום,\n\nילדך/ילדתך נרשם/ה ל-TT Coach, אפליקציה לאימוני טניס שולחן, ומבקש/ת את אישורך להפעיל את התכונות המקוונות: גיבוי בענן, ניתוח תנועה בעזרת AI (נשלחות תמונות סטילס מהסרטון, הסרטון עצמו לא עולה), קישור למאמן ורכישת מנוי.\n\nאם את/ה מאשר/ת, מסור/י לילד/ה את קוד האישור:\n\n    ${code}\n\nהילד/ה מקליד/ה אותו באפליקציה.${link ? `\n\nאו לאישור או דחייה ישירות:\n${link}` : ''}\n\nאם אינך מאשר/ת, פשוט אל תמסור/י את הקוד. הקוד תקף ל-7 ימים. אפשר לבטל את האישור בכל עת בפנייה לתמיכה או במחיקת החשבון באפליקציה.`,
    title: 'אישור הורה',
    body: 'ילדך/ילדתך מבקש/ת להפעיל ב-TT Coach את התכונות המקוונות: גיבוי אימונים בענן, ניתוח תנועה בעזרת AI (נשלחות כמה תמונות סטילס מהסרטון; הסרטון עצמו לא עולה לשרת), קישור למאמן, ורכישת מנוי. ללא אישור, האפליקציה ממשיכה לעבוד במצב מקומי בלבד. אפשר לבטל את האישור בכל עת בפנייה לתמיכה או במחיקת החשבון באפליקציה.',
    privacy: 'מדיניות הפרטיות',
    approve: 'אני מאשר/ת',
    decline: 'לא מאשר/ת',
    granted: 'תודה! האישור נשמר. התכונות המקוונות זמינות עכשיו באפליקציה.',
    denied: 'הבחירה נשמרה. האפליקציה תמשיך לעבוד במצב מקומי בלבד.',
    invalid: 'הקישור אינו תקף או שפג תוקפו. אפשר לבקש קישור חדש מתוך האפליקציה.',
  },
  en: {
    dir: 'ltr',
    subject: 'Parental consent request — TT Coach',
    email: (code: string, link: string | null) =>
      `Hello,\n\nYour child signed up for TT Coach, a table tennis training app, and is asking for your consent to turn on the online features: cloud backup, AI technique analysis (a few still frames from a clip are sent; the video itself is not uploaded), linking to a coach, and buying a subscription.\n\nIf you approve, give your child this approval code:\n\n    ${code}\n\nThey type it in the app.${link ? `\n\nOr approve or decline directly:\n${link}` : ''}\n\nIf you don't approve, just don't share the code. It is valid for 7 days. You can withdraw consent at any time by contacting support or deleting the account in the app.`,
    title: 'Parental consent',
    body: 'Your child is asking to turn on the online features of TT Coach: cloud backup of workouts, AI technique analysis (a few still frames from a clip are sent; the video itself is never uploaded), linking to a coach, and buying a subscription. Without consent the app keeps working in local-only mode. You can withdraw consent at any time by contacting support or deleting the account in the app.',
    privacy: 'Privacy policy',
    approve: 'I approve',
    decline: 'I do not approve',
    granted: 'Thank you! Your consent was saved. The online features are now available in the app.',
    denied: 'Your choice was saved. The app will keep working in local-only mode.',
    invalid: 'This link is invalid or has expired. A new one can be requested from the app.',
  },
};
type Loc = keyof typeof TEXT;

function page(loc: Loc, inner: string): Response {
  const t = TEXT[loc];
  const html = `<!doctype html><html lang="${loc}" dir="${t.dir}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${t.title}</title>
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;background:#F4F3EF;color:#111214;line-height:1.6}
h1{color:#111214;font-weight:600}button{font-size:18px;padding:14px 22px;border-radius:12px;border:0;margin:8px 4px;cursor:pointer}
.ok{background:#111214;color:#F4F3EF}.no{background:#DDDAD2;color:#111214}a{color:#1D4FB8}</style></head>
<body><h1>${t.title}</h1>${inner}</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('CONSENT_FROM_EMAIL');
  if (!key || !from) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  if (!res.ok) console.error('Resend failed', res.status, await res.text());
  return res.ok;
}

async function handleRequest(req: Request): Promise<Response> {
  const admin = adminClient();
  const user = await getUser(req, admin);
  if (!user) return error('unauthorized', 401);

  const { parentEmail, locale } = await req.json();
  const loc: Loc = locale === 'en' ? 'en' : 'he';
  if (typeof parentEmail !== 'string' || !EMAIL.test(parentEmail.trim())) return error('invalid_email', 400);
  if (parentEmail.trim().toLowerCase() === user.email?.toLowerCase()) return error('same_email', 400);

  const { data: profile } = await admin.from('profiles').select('consent_status').eq('id', user.id).single();
  if (profile?.consent_status !== 'pending') return error('consent_not_required', 409);

  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await admin
    .from('parental_consents')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('created_at', since);
  if ((count ?? 0) >= MAX_REQUESTS_PER_DAY) return error('rate_limited', 429);

  const token = randomToken();
  const code = randomCode();
  const email = parentEmail.trim().toLowerCase();
  const { error: insErr } = await admin.from('parental_consents').insert({
    user_id: user.id,
    parent_email: email,
    token_hash: await sha256(token),
    code_hash: await codeHash(user.id, code),
  });
  if (insErr) throw insErr;
  await admin.from('profiles').update({ parent_email: email }).eq('id', user.id);

  const pageUrl = Deno.env.get('CONSENT_PAGE_URL');
  const link = pageUrl ? `${pageUrl}?token=${token}&lang=${loc}` : null;
  const sent = await sendEmail(email, TEXT[loc].subject, TEXT[loc].email(code, link));
  // Development only (no email provider): the code is in the function logs, never in the response.
  if (!sent) console.log(`[dev] consent code for ${user.id}: ${code}${link ? ` link: ${link}` : ''}`);
  return json({ ok: true, sent });
}

async function handleVerifyCode(req: Request, code: unknown): Promise<Response> {
  const admin = adminClient();
  const user = await getUser(req, admin);
  if (!user) return error('unauthorized', 401);
  if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) return error('wrong_code', 400);

  const { data: row } = await admin
    .from('parental_consents')
    .select('id, user_id, status, expires_at, code_hash, attempts')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!row || !row.code_hash || Date.parse(row.expires_at) < Date.now()) return error('no_request', 404);
  // Count the guess before checking it, in one atomic update, so parallel guesses are all counted.
  const { data: used, error: useErr } = await admin.rpc('use_consent_attempt', { req: row.id, max_attempts: MAX_CODE_ATTEMPTS });
  if (useErr) throw useErr;
  if (used === null) return error('too_many_attempts', 429);

  if ((await codeHash(user.id, code.trim())) !== row.code_hash) {
    return error((used as number) >= MAX_CODE_ATTEMPTS ? 'too_many_attempts' : 'wrong_code', 400);
  }
  await record(row, 'granted');
  return json({ ok: true });
}

async function findPending(token: string) {
  const admin = adminClient();
  const { data } = await admin
    .from('parental_consents')
    .select('id, user_id, status, expires_at')
    .eq('token_hash', await sha256(token))
    .maybeSingle();
  if (!data || data.status !== 'pending' || Date.parse(data.expires_at) < Date.now()) return null;
  return data;
}

async function decide(token: string, decision: string): Promise<boolean> {
  if (decision !== 'granted' && decision !== 'denied') return false;
  const row = await findPending(token);
  if (!row) return false;
  await record(row, decision);
  return true;
}

/** Store the decision on the request and on the child's profile. */
async function record(row: { id: string; user_id: string }, decision: 'granted' | 'denied') {
  const admin = adminClient();
  const now = new Date().toISOString();
  await admin.from('parental_consents').update({ status: decision, decided_at: now }).eq('id', row.id);
  // Older pending requests for the same child are no longer needed.
  await admin.from('parental_consents').update({ status: 'expired' })
    .eq('user_id', row.user_id).eq('status', 'pending');
  const { error: e } = await admin
    .from('profiles')
    .update({ consent_status: decision, consent_at: now })
    .eq('id', row.user_id);
  if (e) throw e;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = new URL(req.url);
  const loc: Loc = url.searchParams.get('lang') === 'en' ? 'en' : 'he';
  const t = TEXT[loc];

  try {
    if (req.method === 'GET') {
      const token = url.searchParams.get('token') ?? '';
      if (!token || !(await findPending(token))) return page(loc, `<p>${t.invalid}</p>`);
      const privacy = Deno.env.get('PRIVACY_URL');
      return page(
        loc,
        `<p>${t.body}</p>${privacy ? `<p><a href="${esc(privacy)}">${t.privacy}</a></p>` : ''}
<form method="post"><input type="hidden" name="token" value="${esc(token)}">
<button class="ok" name="decision" value="granted">${t.approve}</button>
<button class="no" name="decision" value="denied">${t.decline}</button></form>`,
      );
    }

    if (req.method === 'POST') {
      const type = req.headers.get('Content-Type') ?? '';
      if (type.includes('application/x-www-form-urlencoded')) {
        const form = await req.formData();
        const decision = String(form.get('decision') ?? '');
        const ok = await decide(String(form.get('token') ?? ''), decision);
        return page(loc, `<p>${ok ? (decision === 'granted' ? t.granted : t.denied) : t.invalid}</p>`);
      }
      // JSON: either the app asking to send a request, or an external consent page deciding.
      const clone = req.clone();
      const body = await clone.json().catch(() => ({}));
      if (body?.action === 'request') return await handleRequest(req);
      if (body?.action === 'verify_code') return await handleVerifyCode(req, body.code);
      if (body?.token) {
        const ok = await decide(String(body.token), String(body.decision));
        return ok ? json({ ok: true }) : error('invalid_token', 400);
      }
      return error('bad_request', 400);
    }
    return error('method_not_allowed', 405);
  } catch (e) {
    console.error('parental-consent failed', e);
    return error('server_error', 500);
  }
});
