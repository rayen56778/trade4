import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Prioritize JWT_SECRET if it exists, otherwise fall back to DATABASE_URL.
// This leverages the existing DATABASE_URL to avoid needing a separate env var.
const JWT_SECRET = process.env.JWT_SECRET || process.env.DATABASE_URL;
const SALT_ROUNDS = 10;

if (!JWT_SECRET) {
  throw new Error('Either JWT_SECRET or DATABASE_URL environment variable must be set');
}

/**
 * Hashes a plaintext password using bcrypt.
 * @param password The plaintext password to hash.
 * @returns A promise that resolves to the hashed password.
 */
export const hashPassword = (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

/**
 * Compares a plaintext password with a hashed password.
 * @param password The plaintext password.
 * @param hash The hashed password to compare against.
 * @returns A promise that resolves to true if the passwords match, false otherwise.
 */
export const comparePassword = (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

/**
 * Creates a JSON Web Token (JWT) for a user.
 * @param userId The user's ID to include in the token payload.
 * @returns The signed JWT string.
 */
export const createToken = (userId: number): string => {
  const payload = { userId };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};

/**
 * Verifies a JWT from an Authorization header.
 * @param authHeader The 'Authorization' header string (e.g., "Bearer <token>").
 * @returns The decoded token payload if valid, otherwise null.
 */
export const verifyToken = (authHeader?: string): { userId: number } | null => {
  if (!authHeader) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  if (!token) {
    return null;
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded as { userId: number };
  } catch (error) {
    return null;
  }
};