/**
 * In-app account deletion (required by Apple and Google).
 *
 * Deletes the auth user; every table references auth.users with ON DELETE CASCADE,
 * so profile, sessions, plans, AI results, coach links and consent records go with it.
 * Also asks RevenueCat to delete the customer's data. Store subscriptions can only be
 * cancelled by the user in the App Store / Google Play — the app tells them how.
 *
 * Body: { "confirm": "DELETE" }
 */
import { corsHeaders, error, json } from '../_shared/http.ts';
import { adminClient, getUser } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return error('method_not_allowed', 405);

  const admin = adminClient();
  const user = await getUser(req, admin);
  if (!user) return error('unauthorized', 401);

  const body = await req.json().catch(() => ({}));
  if (body?.confirm !== 'DELETE') return error('confirmation_required', 400);

  // Best effort: remove the customer from RevenueCat (purchase history stays with the stores).
  const rcKey = Deno.env.get('REVENUECAT_SECRET_API_KEY');
  if (rcKey) {
    const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${rcKey}` },
    }).catch((e) => {
      console.error('RevenueCat delete failed', e);
      return null;
    });
    if (res && !res.ok && res.status !== 404) console.error('RevenueCat delete failed', res.status);
  }

  const { error: delError } = await admin.auth.admin.deleteUser(user.id);
  if (delError) {
    console.error('deleteUser failed', delError);
    return error('delete_failed', 500);
  }
  return json({ ok: true });
});
