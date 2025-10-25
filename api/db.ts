import { Pool } from 'pg';

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

// Create a connection pool. This is more efficient than creating a new client for every request.
// Vercel will automatically manage the lifecycle of this pool for serverless functions.
const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
  ssl: {
    // Vercel's environment requires SSL but doesn't need the certificate to be rejected if it's self-signed.
    // Neon uses SSL, so this is required.
    rejectUnauthorized: false,
  },
});

export default pool;
