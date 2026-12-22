import { parseAuthLink } from '../authLink';

describe('parseAuthLink: links from account emails', () => {
  it('reads a password-reset link (tokens after #)', () => {
    expect(parseAuthLink('ttcoach://auth-callback#access_token=a.b.c&expires_in=3600&refresh_token=r1&token_type=bearer&type=recovery')).toEqual({
      kind: 'tokens',
      accessToken: 'a.b.c',
      refreshToken: 'r1',
      type: 'recovery',
    });
  });

  it('reads a sign-up confirmation', () => {
    expect(parseAuthLink('ttcoach://auth-callback#access_token=x&refresh_token=y&type=signup')).toMatchObject({ kind: 'tokens', type: 'signup' });
  });

  it('reads a one-time code (PKCE)', () => {
    expect(parseAuthLink('ttcoach://auth-callback?code=1234-abcd')).toEqual({ kind: 'code', code: '1234-abcd' });
  });

  it('reads an expired link as an error', () => {
    expect(parseAuthLink('ttcoach://auth-callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')).toEqual({
      kind: 'error',
      message: 'Email link is invalid or has expired',
    });
  });

  it('ignores links with nothing in them', () => {
    expect(parseAuthLink(null)).toBeNull();
    expect(parseAuthLink('ttcoach://auth-callback')).toBeNull();
    expect(parseAuthLink('ttcoach://auth-callback#access_token=only')).toBeNull();
    expect(parseAuthLink('ttcoach://auth-callback#%E0%A4%A=1')).toBeNull();
  });
});
