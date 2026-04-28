import { sql } from '@vercel/postgres';

async function ensureTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS kv (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    await ensureTable();

    if (req.method === 'GET') {
      const { rows } = await sql`SELECT value FROM kv WHERE key = 'portal:code'`;
      return res.status(200).json({ value: rows[0]?.value ?? null });
    }

    if (req.method === 'POST') {
      const { value } = req.body;
      if (typeof value !== 'string' || value.length < 4) {
        return res.status(400).json({ error: 'Code must be at least 4 characters' });
      }
      await sql`
        INSERT INTO kv (key, value) VALUES ('portal:code', ${value})
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
      `;
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message });
  }
}
