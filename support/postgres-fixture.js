import { PGlite } from '@electric-sql/pglite';
import { makePostgresStore } from '../server/postgres-rooms.js';

// PGlite runs PostgreSQL's engine in-process. Serialize borrowed clients
// because its one local connection cannot run overlapping transactions.
export function createTestStore(dataDir) {
  const db = new PGlite(dataDir);
  let previous = Promise.resolve();
  const pool = {
    async connect() {
      const wait = previous;
      let release;
      previous = new Promise(resolve => { release = resolve; });
      await wait;
      return {
        query: (text, params) => text.includes('CREATE TABLE IF NOT EXISTS') ? db.exec(text) : db.query(text, params),
        release,
      };
    },
  };
  return { store: makePostgresStore(pool), close: () => db.close() };
}
