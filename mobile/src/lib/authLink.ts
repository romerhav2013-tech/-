/**
 * Links from Supabase emails (password reset, address confirmation) open the app at
 * ttcoach://auth-callback. Supabase puts the result after "#" (tokens) or "?" (a one-time
 * code, or an error). This reads them without touching the network.
 */
export const AUTH_CALLBACK_URL = 'ttcoach://auth-callback';

export type AuthLink =
  | { kind: 'tokens'; accessToken: string; refreshToken: string; type: string }
  | { kind: 'code'; code: string }
  | { kind: 'error'; message: string };

function params(part: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pair of part.split('&')) {
    if (!pair) continue;
    const i = pair.indexOf('=');
    const k = i < 0 ? pair : pair.slice(0, i);
    const v = i < 0 ? '' : pair.slice(i + 1);
    try {
      out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
    } catch {
      /* skip a malformed pair */
    }
  }
  return out;
}

export function parseAuthLink(url: string | null | undefined): AuthLink | null {
  if (!url) return null;
  const hashAt = url.indexOf('#');
  const hash = hashAt >= 0 ? params(url.slice(hashAt + 1)) : {};
  const beforeHash = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const qAt = beforeHash.indexOf('?');
  const query = qAt >= 0 ? params(beforeHash.slice(qAt + 1)) : {};
  const all = { ...query, ...hash };
  if (all.error || all.error_code) return { kind: 'error', message: all.error_description || all.error || all.error_code };
  if (all.access_token && all.refresh_token) {
    return { kind: 'tokens', accessToken: all.access_token, refreshToken: all.refresh_token, type: all.type || 'signup' };
  }
  if (query.code) return { kind: 'code', code: query.code };
  return null;
}
