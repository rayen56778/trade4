import type { VercelRequest, VercelResponse } from '@vercel/node';
import db from './db.js';
import { comparePassword, createToken, hashPassword } from './utils.js';
import { withCors } from './middleware.js';

async function handleLogin(req: VercelRequest, res: VercelResponse) {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    res.status(400).json({ message: 'Email/Phone and password are required.' });
    return;
  }

  try {
    const client = await db.connect();
    try {
      const isEmail = identifier.includes('@');
      let user = null;

      const queryColumns = 'id, password_hash, is_admin';
      const queryTable = 'users';
      const queryCondition = isEmail ? 'email = $1' : "phone LIKE '%' || $1";
      const queryParams = [isEmail ? identifier : identifier.replace(/[^0-9]/g, '')];

      try {
          const result = await client.query(`SELECT ${queryColumns}, tier FROM ${queryTable} WHERE ${queryCondition}`, queryParams);
          if (!isEmail && result.rows.length > 1) { 
              res.status(409).json({ message: 'Ambiguous phone number. Please log in using your full phone number including the country code (e.g., +1...)' });
              return;
           }
          if (result.rows.length === 1) user = result.rows[0];
      } catch (e: any) {
          if (e.code === '42703') { // column 'tier' does not exist
              console.warn('Gracefully handling missing "tier" column in `users` table during login.');
              const result = await client.query(`SELECT ${queryColumns} FROM ${queryTable} WHERE ${queryCondition}`, queryParams);
              if (!isEmail && result.rows.length > 1) {
                  res.status(409).json({ message: 'Ambiguous phone number. Please log in using your full phone number including the country code (e.g., +1...)' });
                  return;
              }
              if (result.rows.length === 1) {
                  user = result.rows[0];
                  (user as any).tier = 'free';
              }
          } else {
              throw e;
          }
      }
      
      if (!user) {
        res.status(401).json({ message: 'Invalid credentials.' });
        return;
      }

      const passwordMatch = await comparePassword(password, (user as any).password_hash);
      if (!passwordMatch) {
        res.status(401).json({ message: 'Invalid credentials.' });
        return;
      }

      const token = createToken((user as any).id);
      res.status(200).json({ token, isAdmin: (user as any).is_admin, tier: (user as any).tier });
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
}

async function handleSignup(req: VercelRequest, res: VercelResponse) {
  const { name, email, phone, password } = req.body;

  if (!name || !email || !phone || !password) {
    res.status(400).json({ message: 'All fields are required.' });
    return;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    res.status(400).json({ message: 'Please provide a valid email address.' });
    return;
  }
  const phoneRegex = /^\+\d{8,15}$/;
  if (!phoneRegex.test(phone)) {
      res.status(400).json({ message: 'Please provide a valid, complete phone number including country code.' });
      return;
  }
  if (password.length < 6) {
    res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    return;
  }

  try {
    const client = await db.connect();
    try {
      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1 OR phone = $2',
        [email, phone]
      );
      if (existingUser.rows.length > 0) {
        res.status(409).json({ message: 'An account with this email or phone already exists.' });
        return;
      }
      const passwordHash = await hashPassword(password);
      
      let result;
      try {
        result = await client.query(
            "INSERT INTO users (name, email, phone, password_hash, tier) VALUES ($1, $2, $3, $4, 'free') RETURNING id, is_admin, tier",
            [name, email, phone, passwordHash]
        );
      } catch (e: any) {
          if (e.code === '42703') { // column 'tier' does not exist
              console.warn('Gracefully handling missing "tier" column in `users` table during signup.');
              result = await client.query(
                  'INSERT INTO users (name, email, phone, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, is_admin',
                  [name, email, phone, passwordHash]
              );
              if (result.rows[0]) {
                  result.rows[0].tier = 'free'; // Manually add default tier
              }
          } else {
              throw e; // Re-throw other errors
          }
      }

      const newUser = result.rows[0];
      const token = createToken(newUser.id);
      res.status(201).json({ token, isAdmin: newUser.is_admin, tier: newUser.tier });
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Signup Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
}


async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    res.status(405).json({ message: 'Method Not Allowed' });
    return;
  }

  const { action } = req.query;

  if (action === 'login') {
    return handleLogin(req, res);
  } else if (action === 'signup') {
    return handleSignup(req, res);
  } else {
    res.status(400).json({ message: 'Invalid action specified. Use ?action=login or ?action=signup' });
  }
}

export default withCors(handler);