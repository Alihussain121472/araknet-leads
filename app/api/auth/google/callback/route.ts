import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';
import { getGoogleOAuthConfig } from '@/lib/google-oauth';
import { oauthStatesMatch } from '@/lib/oauth-state';
import { createUser, getUserByEmail } from '@/lib/storage';
import type { User } from '@/lib/types';

const STATE_COOKIE = 'araknet_google_state';
const VERIFIER_COOKIE = 'araknet_google_verifier';
const CALLBACK_PATH = '/api/auth/google/callback';

function clearOAuthCookies(response: NextResponse, request: NextRequest) {
  const options = {
    httpOnly: true,
    secure: request.nextUrl.protocol === 'https:',
    sameSite: 'lax' as const,
    path: CALLBACK_PATH,
    maxAge: 0,
  };
  response.cookies.set(STATE_COOKIE, '', options);
  response.cookies.set(VERIFIER_COOKIE, '', options);
}

function failedSignIn(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/login?error=google', request.url), 303);
  clearOAuthCookies(response, request);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function GET(request: NextRequest) {
  const state = request.nextUrl.searchParams.get('state') || '';
  const code = request.nextUrl.searchParams.get('code') || '';
  const expectedState = request.cookies.get(STATE_COOKIE)?.value || '';
  const verifier = request.cookies.get(VERIFIER_COOKIE)?.value || '';

  if (
    request.nextUrl.searchParams.has('error') ||
    !code ||
    code.length > 2048 ||
    !state ||
    state.length > 256 ||
    !expectedState ||
    !oauthStatesMatch(state, expectedState) ||
    !verifier
  ) {
    return failedSignIn(request);
  }

  try {
    const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig();
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: verifier,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    const tokenResult: unknown = await tokenResponse.json().catch(() => null);
    if (!tokenResponse.ok || !isRecord(tokenResult) || typeof tokenResult.access_token !== 'string') {
      return failedSignIn(request);
    }

    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenResult.access_token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    const profile: unknown = await profileResponse.json().catch(() => null);
    if (
      !profileResponse.ok ||
      !isRecord(profile) ||
      profile.email_verified !== true ||
      typeof profile.email !== 'string' ||
      typeof profile.sub !== 'string' ||
      !profile.sub ||
      profile.email.length > 254
    ) {
      return failedSignIn(request);
    }

    const email = profile.email.trim().toLowerCase();
    if (!email || /\s/.test(email) || !email.includes('@')) return failedSignIn(request);

    let user = await getUserByEmail(email);
    if (!user) {
      const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
      const newUser: User = {
        id: randomUUID(),
        email,
        password_hash: null,
        role: adminEmail && email === adminEmail ? 'admin' : 'user',
        created_at: new Date().toISOString(),
      };
      user = await createUser(newUser);
    }

    const token = await signToken({ sub: user.id, email: user.email, role: user.role });
    const response = NextResponse.redirect(new URL('/dashboard', request.url), 303);
    clearOAuthCookies(response, request);
    response.cookies.set('araknet_session', token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) {
    console.error('Google OAuth callback failed', error);
    return failedSignIn(request);
  }
}
