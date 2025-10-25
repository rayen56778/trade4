import type { VercelRequest, VercelResponse } from '@vercel/node';
import db from '../db.js';
import { verifyToken } from '../utils.js';
import { withCors } from '../middleware.js';

async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        res.status(405).json({ message: 'Method Not Allowed' });
        return;
    }

    const payload = verifyToken(req.headers.authorization);
    if (!payload) {
        res.status(401).json({ message: 'Unauthorized: Invalid or missing token.' });
        return;
    }

    const { tier } = req.body;
    if (tier !== 'pro' && tier !== 'ultimate') {
        res.status(400).json({ message: 'Invalid upgrade tier specified. Must be "pro" or "ultimate".' });
        return;
    }

    try {
        const client = await db.connect();
        try {
            const result = await client.query(
                "UPDATE users SET tier = $1 WHERE id = $2 RETURNING tier",
                [tier, payload.userId]
            );

            if (result.rowCount === 0) {
                res.status(404).json({ message: 'User not found.' });
                return;
            }

            res.status(200).json({ success: true, tier: result.rows[0].tier });

        } catch (e: any) {
            if (e.code === '42703') { // column 'tier' does not exist
                console.error('Upgrade failed due to missing "tier" column:', e);
                res.status(500).json({ message: 'Cannot process upgrade. The database schema is outdated and is missing the user "tier" column.' });
                return;
            }
            throw e;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Upgrade API Error:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
}

export default withCors(handler);