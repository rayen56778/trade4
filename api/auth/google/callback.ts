import type { VercelRequest, VercelResponse } from '@vercel/node';
import db from '../../db.js';
import { createToken } from '../../utils.js';
import { withCors } from '../../middleware.js';

interface GoogleTokens {
  access_token: string;
  id_token: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
  token_type: 'Bearer';
}

interface GoogleUserProfile {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}

async function handler(req: VercelRequest, res: VercelResponse) {
  const { code } = req.query;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, APP_URL } = process.env;
  const isProduction = process.env.NODE_ENV === 'production';

  if (typeof code !== 'string') {
    res.status(400).json({ message: 'Authorization code is missing.' });
    return;
  }
  
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    res.status(500).json({ message: 'Google OAuth credentials are not configured.' });
    return;
  }

  if (isProduction && !APP_URL) {
    res.status(500).json({ message: 'Configuration error: APP_URL environment variable must be set in production.' });
    return;
  }

  const redirectUri = isProduction
    ? `${APP_URL}/api/auth/google/callback`
    : 'http://localhost:3000/api/auth/google/callback';
  const appRedirectUrl = isProduction ? APP_URL : 'http://localhost:3000';

  try {
    // 1. Exchange authorization code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      throw new Error(`Google token exchange failed: ${errorData.error_description}`);
    }

    const tokens: GoogleTokens = await tokenResponse.json();

    // 2. Fetch user profile from Google
    const profileResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    
    if (!profileResponse.ok) {
      throw new Error('Failed to fetch user profile from Google.');
    }

    const profile: GoogleUserProfile = await profileResponse.json();

    if (!profile.email) {
      throw new Error('Email not provided by Google profile.');
    }

    // 3. Find or create user in your database
    const client = await db.connect();
    try {
      // Check if user already exists
      let userResult;
      try {
        userResult = await client.query(
            'SELECT id, is_admin, tier FROM users WHERE email = $1',
            [profile.email]
        );
      } catch (e: any) {
          if (e.code === '42703') { // column 'tier' does not exist
              console.warn('Gracefully handling missing "tier" column in `users` table during Google auth.');
              userResult = await client.query(
                  'SELECT id, is_admin FROM users WHERE email = $1',
                  [profile.email]
              );
              if (userResult.rows.length > 0) {
                  userResult.rows[0].tier = 'free';
              }
          } else {
              throw e;
          }
      }
      
      let userId: number;
      let isAdmin: boolean = false;
      let tier: 'free' | 'pro' = 'free';

      if (userResult.rows.length > 0) {
        // User exists, get their ID and admin status
        userId = userResult.rows[0].id;
        isAdmin = userResult.rows[0].is_admin;
        tier = userResult.rows[0].tier || 'free';
      } else {
        // User does not exist, create a new one.
        const placeholderPhone = `google-oauth-${profile.id}`;
        const placeholderPasswordHash = 'google-oauth-user';
        
        let newUserResult;
        try {
            newUserResult = await client.query(
                "INSERT INTO users (name, email, phone, password_hash, tier) VALUES ($1, $2, $3, $4, 'free') RETURNING id, is_admin, tier",
                [profile.name, profile.email, placeholderPhone, placeholderPasswordHash]
            );
        } catch (e: any) {
            if (e.code === '42703') {
                newUserResult = await client.query(
                    'INSERT INTO users (name, email, phone, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, is_admin',
                    [profile.name, profile.email, placeholderPhone, placeholderPasswordHash]
                );
                if (newUserResult.rows.length > 0) {
                    newUserResult.rows[0].tier = 'free';
                }
            } else {
                throw e;
            }
        }
        userId = newUserResult.rows[0].id;
        isAdmin = newUserResult.rows[0].is_admin;
        tier = newUserResult.rows[0].tier || 'free';
      }

      // 4. Create a JWT for your application
      const appToken = createToken(userId);

      // 5. Redirect back to the frontend with the token
      const finalRedirectUrl = new URL(appRedirectUrl);
      finalRedirectUrl.searchParams.set('token', appToken);
      finalRedirectUrl.searchParams.set('isAdmin', String(isAdmin));
      finalRedirectUrl.searchParams.set('tier', tier);

      
      res.redirect(302, finalRedirectUrl.toString());

    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Google OAuth callback error:', error);
    res.redirect(302, `${appRedirectUrl}?error=auth_failed`);
  }
}

export default withCors(handler);