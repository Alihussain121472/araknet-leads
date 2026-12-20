import { createHash, randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getGoogleOAuthConfig } from '@/lib/google-oauth';

const STATE_COOKIE = 'araknet_google_state';
const VERIFIER_COOKIE = 'araknet_google_verifier';
const CALLBACK_PATH = '/api/auth/google/callback';

export async function GET(request: NextRequest) {
  try {
    const { clientId, redirectUri } = getGoogleOAuthConfig();
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const authorizationUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');

    authorizationUrl.searchParams.set('client_id', clientId);
    authorizationUrl.searchParams.set('redirect_uri', redirectUri);
    authorizationUrl.searchParams.set('response_type', 'code');
    authorizationUrl.searchParams.set('scope', 'openid email profile');
    authorizationUrl.searchParams.set('state', state);
    authorizationUrl.searchParams.set('code_challenge', challenge);
    authorizationUrl.searchParams.set('code_challenge_method', 'S256');
    authorizationUrl.searchParams.set('prompt', 'select_account');

    const response = NextResponse.redirect(authorizationUrl);
    const cookieOptions = {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax' as const,
      path: CALLBACK_PATH,
      maxAge: 60 * 10,
    };

    response.cookies.set(STATE_COOKIE, state, cookieOptions);
    response.cookies.set(VERIFIER_COOKIE, verifier, cookieOptions);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) {
    console.error('Google OAuth start failed', error);
    return NextResponse.redirect(new URL('/login?error=google', request.url), 303);
  }
}
