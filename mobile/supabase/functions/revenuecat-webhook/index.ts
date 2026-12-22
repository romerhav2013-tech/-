/**
 * Keeps public.entitlements in sync with RevenueCat.
 *
 * Two ways in:
 *   - RevenueCat webhook: Authorization header = "Bearer <REVENUECAT_WEBHOOK_SECRET>"
 *     (set the same value in RevenueCat → Integrations → Webhooks → Authorization header).
 *   - The app, right after a purchase/restore, with the user's Supabase access token,
 *     so premium content unlocks immediately without waiting for the webhook.
 *
 * Either way we never trust the payload: we re-fetch the subscriber from the
 * RevenueCat REST API and mirror its active entitlements.
 *
 * Secrets: REVENUECAT_WEBHOOK_SECRET, REVENUECAT_SECRET_API_KEY (a v1 secret key).
 * The RevenueCat app user id is the Supabase user id (see src/lib/purchases.ts).
 */
import { corsHeaders, env, error, json } from '../_shared/http.ts';
import { adminClient, getUser } from '../_shared/supabase.ts';

const ENTITLEMENTS = ['premium', 'coach'] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface RcEntitlement {
  expires_date: string | null;
  product_identifier: string;
}
interface RcSubscriber {
  entitlements: Record<string, RcEntitlement>;
  subscriptions: Record<string, { store?: string }>;
}

async function fetchSubscriber(appUserId: string): Promise<RcSubscriber> {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(appUserId)}`, {
    headers: { Authorization: `Bearer ${env('REVENUECAT_SECRET_API_KEY')}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`RevenueCat ${res.status}: ${await res.text()}`);
  const body = await res.json();
  return body.subscriber as RcSubscriber;
}

/** Mirror RevenueCat's view of one user into public.entitlements. Returns active ids. */
async function syncUser(userId: string): Promise<string[]> {
  const admin = adminClient();
  const sub = await fetchSubscriber(userId);
  const now = Date.now();
  const active: string[] = [];
  for (const id of ENTITLEMENTS) {
    const ent = sub.entitlements?.[id];
    const isActive = ent && (ent.expires_date === null || Date.parse(ent.expires_date) > now);
    if (isActive) {
      active.push(id);
      const { error: e } = await admin.from('entitlements').upsert({
        user_id: userId,
        entitlement: id,
        product_id: ent.product_identifier,
        store: sub.subscriptions?.[ent.product_identifier]?.store ?? null,
        expires_at: ent.expires_date,
        updated_at: new Date().toISOString(),
      });
      if (e) throw e;
    } else {
      const { error: e } = await admin.from('entitlements').delete().eq('user_id', userId).eq('entitlement', id);
      if (e) throw e;
    }
  }
  return active;
}

/** Constant-time string comparison for the webhook secret. */
function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let diff = 0;
  for (let i = 0; i < ea.length; i++) diff |= ea[i] ^ eb[i];
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return error('method_not_allowed', 405);

  const auth = req.headers.get('Authorization') ?? '';
  // Without the webhook secret the app's own sync below still works.
  const secret = env('REVENUECAT_WEBHOOK_SECRET', false);
  try {
    if (secret && safeEqual(auth, `Bearer ${secret}`)) {
      const { event } = await req.json();
      // TRANSFER events move purchases between users: refresh everyone involved.
      const ids = new Set<string>(
        [event?.app_user_id, event?.original_app_user_id, ...(event?.aliases ?? []),
         ...(event?.transferred_from ?? []), ...(event?.transferred_to ?? [])]
          .filter((id): id is string => typeof id === 'string' && UUID.test(id)),
      );
      for (const id of ids) await syncUser(id);
      return json({ ok: true, synced: ids.size });
    }

    // Called by the app for the signed-in user.
    const user = await getUser(req, adminClient());
    if (!user) return error('unauthorized', 401);
    const active = await syncUser(user.id);
    return json({ ok: true, entitlements: active });
  } catch (e) {
    console.error('revenuecat sync failed', e);
    // 5xx makes RevenueCat retry the webhook later.
    return error('sync_failed', 500);
  }
});
