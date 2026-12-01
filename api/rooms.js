import { Pool } from 'pg';
import { makePostgresStore, readRoomDatabaseUrl } from '../server/postgres-rooms.js';
import { handleRoomRequest } from '../server/rooms.js';

let store;

export default async function rooms(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) {
    return res.status(415).json({ error: 'INVALID_CONTENT_TYPE' });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!body || Array.isArray(body) || JSON.stringify(body).length > 1_024) {
      return res.status(400).json({ error: 'INVALID_REQUEST' });
    }
  } catch {
    return res.status(400).json({ error: 'INVALID_REQUEST' });
  }

  const connectionString = readRoomDatabaseUrl(process.env);
  if (!connectionString) return res.status(503).json({ error: 'ROOMS_NOT_CONFIGURED' });
  try {
    if (!store) {
      const pool = new Pool({
        connectionString, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 5_000,
      });
      pool.on('error', error => console.error('Pinball idle database connection:', error.code ?? error.name));
      store = makePostgresStore(pool);
    }
    const result = await handleRoomRequest(store, body);
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('Pinball rooms request failed:', error.code ?? error.name);
    return res.status(503).json({ error: 'ROOMS_UNAVAILABLE' });
  }
}
