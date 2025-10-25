


import type { VercelRequest, VercelResponse } from '@vercel/node';
import db from './db.js';
import { verifyToken, hashPassword } from './utils.js';
import { withCors } from './middleware.js';
import { GoogleGenAI } from '@google/genai';

async function handler(req: VercelRequest, res: VercelResponse) {
  const payload = verifyToken(req.headers.authorization);
  if (!payload) {
    res.status(401).json({ message: 'Unauthorized: Invalid or missing token.' });
    return;
  }
  
  const client = await db.connect();
  try {
    const adminCheck = await client.query('SELECT is_admin FROM users WHERE id = $1', [payload.userId]);
    if (adminCheck.rows.length === 0 || !adminCheck.rows[0].is_admin) {
      res.status(403).json({ message: 'Forbidden: Access denied.' });
      return;
    }
    
    const { action, service } = req.query;

    if (!action) {
        // Handle User Management (no action query param)
        if (req.method === 'GET') {
            // FIX: Safely handle query params which can be string or string[]
            const { page: pageQuery = '1', limit: limitQuery = '10', search: searchQuery = '', sortBy: sortByQuery = 'created_at', sortDirection: sortDirectionQuery = 'desc' } = req.query;
            
            const page = Array.isArray(pageQuery) ? pageQuery[0] : pageQuery;
            const limit = Array.isArray(limitQuery) ? limitQuery[0] : limitQuery;
            const search = Array.isArray(searchQuery) ? searchQuery[0] : searchQuery;
            const sortBy = Array.isArray(sortByQuery) ? sortByQuery[0] : sortByQuery;
            const sortDirection = Array.isArray(sortDirectionQuery) ? sortDirectionQuery[0] : sortDirectionQuery;

            const pageNum = parseInt(page, 10);
            const limitNum = parseInt(limit, 10);
            const offset = (pageNum - 1) * limitNum;
            const searchTerm = `%${search.toLowerCase()}%`;

            // Whitelist sortable columns and directions to prevent SQL injection
            const validSortColumns = ['id', 'name', 'email', 'phone', 'is_admin', 'tier', 'created_at', 'last_active', 'analyses_24h', 'total_analyses'];
            const validSortDirections = ['asc', 'desc'];
            const finalSortBy = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
            const finalSortDirection = validSortDirections.includes(sortDirection) ? sortDirection : 'desc';

            try {
                // Query for total count with filtering
                const totalResult = await client.query(
                    `SELECT COUNT(*) FROM users WHERE LOWER(name) ILIKE $1 OR LOWER(email) ILIKE $1 OR phone ILIKE $1`,
                    [searchTerm]
                );
                const totalUsers = parseInt(totalResult.rows[0].count, 10);
                
                // Query for paginated, sorted, and filtered users
                const usersResult = await client.query(`
                    SELECT
                        u.id, u.name, u.email, u.phone, u.created_at, u.is_admin, u.tier,
                        COALESCE(stats.total_analyses, 0)::int AS total_analyses,
                        COALESCE(stats.analyses_24h, 0)::int AS analyses_24h,
                        stats.last_active
                    FROM users u
                    LEFT JOIN (
                        SELECT
                            user_id,
                            COUNT(id) AS total_analyses,
                            COUNT(CASE WHEN request_time >= NOW() - INTERVAL '24 hours' THEN 1 END) AS analyses_24h,
                            MAX(request_time) AS last_active
                        FROM analysis_requests
                        GROUP BY user_id
                    ) AS stats ON u.id = stats.user_id
                    WHERE LOWER(u.name) ILIKE $1 OR LOWER(u.email) ILIKE $1 OR u.phone ILIKE $1
                    ORDER BY ${finalSortBy} ${finalSortDirection.toUpperCase()}
                    LIMIT $2 OFFSET $3;
                `, [searchTerm, limitNum, offset]);

                res.status(200).json({ users: usersResult.rows, total: totalUsers });

            } catch (dbError: any) {
                console.error("Error fetching paginated user data:", dbError);
                 if (dbError.code === '42P01') { // table does not exist
                    // Fallback to basic query if analysis_requests table doesn't exist
                    const totalResult = await client.query('SELECT COUNT(*) FROM users WHERE LOWER(name) ILIKE $1 OR LOWER(email) ILIKE $1 OR phone ILIKE $1', [searchTerm]);
                    const totalUsers = parseInt(totalResult.rows[0].count, 10);
                    const usersResult = await client.query(
                        `SELECT id, name, email, phone, created_at, is_admin, tier, 0 as total_analyses, 0 as analyses_24h, NULL as last_active 
                         FROM users WHERE LOWER(name) ILIKE $1 OR LOWER(email) ILIKE $1 OR phone ILIKE $1
                         ORDER BY ${finalSortBy} ${finalSortDirection.toUpperCase()}
                         LIMIT $2 OFFSET $3`, 
                         [searchTerm, limitNum, offset]
                    );
                    res.status(200).json({ users: usersResult.rows, total: totalUsers });
                 } else {
                    res.status(500).json({ message: "Failed to fetch user data." });
                 }
            }
            return;
        } else if (req.method === 'PUT') {
            const { userId, name, email, phone, password, is_admin, tier } = req.body;
            if (!userId) {
                res.status(400).json({ message: 'User ID is required.' });
                return;
            }
            let query = 'UPDATE users SET name = $1, email = $2, phone = $3, is_admin = $4, tier = $5';
            const params: any[] = [name, email, phone, is_admin, tier];
            let paramIndex = 6;
            if (password) {
                const passwordHash = await hashPassword(password);
                query += `, password_hash = $${paramIndex++}`;
                params.push(passwordHash);
            }
            query += ` WHERE id = $${paramIndex++} RETURNING *`;
            params.push(userId);

            const result = await client.query(query, params);
            res.status(200).json(result.rows[0]);
            return;

        } else if (req.method === 'DELETE') {
            const { userId } = req.body;
            if (!userId) {
                res.status(400).json({ message: 'User ID is required.' });
                return;
            }
            await client.query('DELETE FROM users WHERE id = $1', [userId]);
            res.status(200).json({ message: 'User deleted successfully.' });
            return;
        } else {
            res.setHeader('Allow', ['GET', 'PUT', 'DELETE']);
            res.status(405).end('Method Not Allowed');
            return;
        }
    }

    // Handle actions with query param
    switch (action) {
      case 'clearalllogs':
        if (req.method === 'POST') {
            try {
                await client.query('BEGIN');
                
                let tableCheck = await client.query("SELECT to_regclass('public.finnhub_key_usage')");
                if (tableCheck.rows[0].to_regclass) {
                    await client.query('TRUNCATE TABLE finnhub_key_usage RESTART IDENTITY');
                }

                tableCheck = await client.query("SELECT to_regclass('public.analysis_requests')");
                if (tableCheck.rows[0].to_regclass) {
                    await client.query('TRUNCATE TABLE analysis_requests RESTART IDENTITY');
                }

                tableCheck = await client.query("SELECT to_regclass('public.market_pulse_cache')");
                if (tableCheck.rows[0].to_regclass) {
                    await client.query('TRUNCATE TABLE market_pulse_cache RESTART IDENTITY');
                }

                let resetQuery = "UPDATE api_keys SET failure_count = 0, usage_count = 0, last_used_at = NULL, cooldown_until = NULL";
                try {
                    await client.query(resetQuery);
                } catch (e: any) {
                    if (e.code === '42703' && e.message.includes('usage_count')) {
                        resetQuery = "UPDATE api_keys SET failure_count = 0, last_used_at = NULL, cooldown_until = NULL";
                        await client.query(resetQuery);
                    } else { throw e; }
                }
                
                await client.query('COMMIT');
                res.status(200).json({ message: 'All telemetry data has been cleared.' });
            } catch (dbError: any) {
                await client.query('ROLLBACK');
                console.error(`DB Error clearing all logs:`, dbError);
                res.status(500).json({ message: 'A database error occurred while clearing logs.' });
            }
        } else {
            res.setHeader('Allow', ['POST']);
            res.status(405).end(`Method ${req.method} Not Allowed for clearalllogs action`);
        }
        break;
      
      case 'getapikey':
        if (req.method === 'POST') {
          const { keyId } = req.body;
          if (typeof keyId !== 'number') {
            res.status(400).json({ message: 'Invalid key ID.' });
            return;
          }
          const keyResult = await client.query('SELECT api_key FROM api_keys WHERE id = $1', [keyId]);
          if (keyResult.rows.length === 0) {
            res.status(404).json({ message: 'API key not found.' });
            return;
          }
          res.status(200).json({ apiKey: keyResult.rows[0].api_key });
        } else {
          res.setHeader('Allow', ['POST']).status(405).end();
        }
        break;

      case 'apikeys':
        if (req.method === 'GET') {
          if (!service || !['gemini', 'finnhub', 'moralis'].includes(service as string)) {
            res.status(400).json({ message: 'Invalid service specified.' });
            return;
          }
          const keys = await client.query("SELECT id, RIGHT(api_key, 4) as key_preview, last_used_at, is_active, failure_count, priority, cooldown_until, usage_count FROM api_keys WHERE service = $1 ORDER BY priority DESC, id ASC", [service]);
          res.status(200).json(keys.rows);
        } else if (req.method === 'POST') {
          const { apiKey, service, priority } = req.body;
          if (!apiKey || !service) {
            res.status(400).json({ message: 'API Key and service are required.' });
            return;
          }
          await client.query("INSERT INTO api_keys (api_key, service, priority) VALUES ($1, $2, $3)", [apiKey, service, priority || 1]);
          res.status(201).json({ message: 'API key added.' });
        } else if (req.method === 'PUT') {
          const { keyId, priority } = req.body;
          if (!keyId || !priority) {
            res.status(400).json({ message: 'Key ID and priority are required.' });
            return;
          }
          await client.query("UPDATE api_keys SET priority = $1 WHERE id = $2", [priority, keyId]);
          res.status(200).json({ message: 'Key priority updated.' });
        } else if (req.method === 'DELETE') {
          const { keyId } = req.body;
          if (!keyId) {
            res.status(400).json({ message: 'Key ID is required.' });
            return;
          }
          await client.query('DELETE FROM api_keys WHERE id = $1', [keyId]);
          res.status(200).json({ message: 'API key deleted.' });
        } else {
          res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']).status(405).end();
        }
        break;

      case 'checkapikey':
        if (req.method === 'POST') {
          const { keyId } = req.body;
          const keyResult = await client.query('SELECT api_key, service FROM api_keys WHERE id = $1', [keyId]);
          if (keyResult.rows.length === 0) {
            res.status(404).json({ message: 'Key not found.' });
            return;
          }
          const { api_key, service } = keyResult.rows[0];
          try {
            if (service === 'gemini') {
              const ai = new GoogleGenAI({apiKey: api_key});
              await ai.models.generateContent({model: 'gemini-2.5-flash', contents: 'test'});
            } else if (service === 'finnhub') {
              const finnhubRes = await fetch(`https://finnhub.io/api/v1/quote?symbol=AAPL&token=${api_key}`);
              if (!finnhubRes.ok) throw new Error(`Finnhub returned status ${finnhubRes.status}`);
            } else if (service === 'moralis') {
                const moralisRes = await fetch(`https://deep-index.moralis.io/api/v2/info/web3api/version`, {
                    headers: { 'X-API-Key': api_key }
                });
                if (!moralisRes.ok) throw new Error(`Moralis returned status ${moralisRes.status}`);
            }
            res.status(200).json({ message: 'Key is valid.' });
          } catch (e: any) {
            res.status(400).json({ message: e.message });
          }
        } else {
          res.setHeader('Allow', ['POST']).status(405).end();
        }
        break;

      case 'resetapikey':
         if (req.method === 'POST') {
            const { keyId } = req.body;
            await client.query('UPDATE api_keys SET failure_count = 0, cooldown_until = NULL WHERE id = $1', [keyId]);
            res.status(200).json({ message: 'Key status reset.' });
        } else {
            res.setHeader('Allow', ['POST']).status(405).end();
        }
        break;
      
      default:
        res.status(404).json({ message: 'Action not found.' });
    }
  } catch (error) {
    console.error('Admin API Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  } finally {
    if (client) client.release();
  }
}

export default withCors(handler);