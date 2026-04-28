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
  // Allow same-origin requests only
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    await ensureTable();

    if (req.method === 'GET') {
      const { rows } = await sql`SELECT value FROM kv WHERE key = 'portal:items'`;
      return res.status(200).json({ value: rows[0]?.value ?? '[]' });
    }

    if (req.method === 'POST') {
      const { value } = req.body;
      if (typeof value !== 'string') return res.status(400).json({ error: 'value must be a string' });
      await sql`
        INSERT INTO kv (key, value) VALUES ('portal:items', ${value})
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
