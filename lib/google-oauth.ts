import 'server-only';

const CALLBACK_PATH = '/api/auth/google/callback';

export function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth client credentials are not configured.');
  }

  const defaultRedirectUri =
    process.env.NODE_ENV === 'production'
      ? `https://araknet.tech${CALLBACK_PATH}`
      : `http://localhost:3000${CALLBACK_PATH}`;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || defaultRedirectUri;
  const parsedRedirectUri = new URL(redirectUri);

  if (
    parsedRedirectUri.pathname !== CALLBACK_PATH ||
    parsedRedirectUri.search ||
    parsedRedirectUri.hash ||
    parsedRedirectUri.username ||
    parsedRedirectUri.password ||
    (process.env.NODE_ENV === 'production' && parsedRedirectUri.protocol !== 'https:')
  ) {
    throw new Error('Google OAuth redirect URI is invalid.');
  }

  return { clientId, clientSecret, redirectUri: parsedRedirectUri.toString() };
}
