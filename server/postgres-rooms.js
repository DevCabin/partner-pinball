import { matchNumberOf } from '../src/match.js';

export function readRoomDatabaseUrl(env) {
  return env.DATABASE_URL?.trim() || env.STORAGE_DATABASE_URL?.trim() || env.POSTGRES_URL?.trim();
}

const table = 'partner_pinball_rooms';
const schema = `
  CREATE TABLE IF NOT EXISTS ${table} (
    id uuid PRIMARY KEY,
    code text NOT NULL,
    state jsonb NOT NULL,
    active boolean NOT NULL,
    expires_at timestamptz NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS partner_pinball_active_code
    ON ${table} (code) WHERE active;
  CREATE INDEX IF NOT EXISTS partner_pinball_code_expiry
    ON ${table} (code, expires_at);
`;

function decode(row) {
  return row ? { id: row.id, room: row.state, expiresAt: new Date(row.expires_at).getTime() } : null;
}

export function makePostgresStore(pool) {
  let schemaReady;

  async function transaction(work) {
    const connection = await pool.connect();
    try {
      await connection.query('BEGIN');
      const result = await work(connection);
      await connection.query('COMMIT');
      return result;
    } catch (error) {
      await connection.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
  }

  async function ensureSchema() {
    schemaReady ??= transaction(async db => {
      await db.query('SELECT pg_advisory_xact_lock(184221, 1)');
      await db.query(schema);
    }).catch(error => {
      schemaReady = null;
      throw error;
    });
    await schemaReady;
  }

  return {
    async withCode(code, work) {
      await ensureSchema();
      return transaction(async db => {
        // We serialize room operations for this code across Vercel workers.
        await db.query('SELECT pg_advisory_xact_lock(184222, hashtext($1))', [code]);
        return work({
          async removeExpired(now) {
            await db.query(`DELETE FROM ${table} WHERE code = $1 AND expires_at <= $2`, [code, new Date(now)]);
          },
          async findActive() {
            const result = await db.query(`SELECT id, state, expires_at FROM ${table} WHERE code = $1 AND active`, [code]);
            return decode(result.rows[0]);
          },
          async findById(id) {
            const result = await db.query(`SELECT id, state, expires_at FROM ${table} WHERE code = $1 AND id = $2`, [code, id]);
            return decode(result.rows[0]);
          },
          async save({ id, room, expiresAt }) {
            // After match one, the original pair already has session credentials.
            // Never take the released four-letter code back from a new room.
            const active = room.phase !== 'finished' && matchNumberOf(room) === 1;
            await db.query(`
              INSERT INTO ${table} (id, code, state, active, expires_at)
              VALUES ($1, $2, $3, $4, $5)
              ON CONFLICT (id) DO UPDATE
              SET state = EXCLUDED.state, active = EXCLUDED.active, expires_at = EXCLUDED.expires_at
            `, [id, code, JSON.stringify(room), active, new Date(expiresAt)]);
          },
          async remove(id) {
            await db.query(`DELETE FROM ${table} WHERE code = $1 AND id = $2`, [code, id]);
          },
        });
      });
    },
  };
}
