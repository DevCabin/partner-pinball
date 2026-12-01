import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { handleRoomRequest } from '../server/rooms.js';
import { createTestStore } from '../support/postgres-fixture.js';

test('a fresh database connection and room handler recover the accepted turn and both seats', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'pinball-room-restart-'));
  let database = createTestStore(dir);
  const host = randomUUID();
  const guest = randomUUID();
  const code = 'STAR';
  const call = (action, token, fields = {}) =>
    handleRoomRequest(database.store, { action, token, code, ...fields });

  try {
    const { body: { sessionId } } = await call('enter', host);
    assert.equal((await call('enter', guest)).body.seat, 'guest');
    const firstTurn = { sessionId, matchNumber: 1, turnNumber: 1, score: 50 };
    const accepted = await call('submit', host, firstTurn);
    assert.equal(accepted.body.replayed, false);
    await database.close();
    database = createTestStore(dir);

    const synced = await call('sync', guest, { sessionId });
    assert.equal(synced.body.seat, 'guest');
    assert.deepEqual(synced.body.room, accepted.body.room);
    assert.deepEqual(synced.body.room.nextTurn, { number: 2, seat: 'guest' });
    assert.deepEqual(synced.body.room.totals, { host: 50, guest: 0 });

    const retry = await call('submit', host, firstTurn);
    assert.equal(retry.body.replayed, true);
    assert.deepEqual(retry.body.room, accepted.body.room);
  } finally {
    await database.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('an expired finished session cannot be rematched', async () => {
  const database = createTestStore();
  const host = randomUUID();
  const guest = randomUUID();
  const time = Date.now();
  const code = 'DUSK';
  const call = (action, token, fields = {}, offset = 0) =>
    handleRoomRequest(database.store, { action, token, code, ...fields }, time + offset);
  try {
    const { body: { sessionId } } = await call('enter', host);
    await call('enter', guest);
    const match = { sessionId, matchNumber: 1 };
    for (let turnNumber = 1; turnNumber <= 6; turnNumber++) {
      const result = await call('submit', turnNumber % 2 ? host : guest, { ...match, turnNumber, score: 0 });
      assert.equal(result.status, 200);
    }
    const expired = await call('rematch', host, match, 16 * 60_000);
    assert.equal(expired.status, 404);
    assert.equal(expired.body.error, 'ROOM_ENDED');
    const replacement = await call('enter', guest, {}, 16 * 60_000);
    assert.equal(replacement.body.seat, 'host');
    assert.notEqual(replacement.body.sessionId, sessionId);
  } finally {
    await database.close();
  }
});
