
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { withCors } from '../middleware.js';

function handler(req: VercelRequest, res: VercelResponse) {
  const { GOOGLE_CLIENT_ID, APP_URL } = process.env;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!GOOGLE_CLIENT_ID) {
    res.status(500).json({ message: 'Google Client ID is not configured.' });
    return;
  }

  if (isProduction && !APP_URL) {
    res.status(500).json({ message: 'Configuration error: APP_URL environment variable must be set in production.' });
    return;
  }

  // Use the reliable APP_URL for production, fallback to a local URL for development.
  // This prevents the redirect_uri_mismatch error caused by Vercel's dynamic deployment URLs.
  const redirectUri = isProduction
    ? `${APP_URL}/api/auth/google/callback`
    : 'http://localhost:3000/api/auth/google/callback';

  const scope = [
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
  ].join(' ');

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    scope: scope,
    access_type: 'offline',
    prompt: 'consent',
  });

  const googleLoginUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  res.redirect(302, googleLoginUrl);
}

export default withCors(handler);