import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { readRoomDatabaseUrl } from '../server/postgres-rooms.js';
import { handleRoomRequest } from '../server/rooms.js';
import { createTestStore } from '../support/postgres-fixture.js';

const database = createTestStore();
test.after(() => database.close());
const call = (action, code, token, fields = {}, time) => handleRoomRequest(
  database.store, { action, code, token, ...fields }, time,
);

test('simultaneous entries fill exactly two seats, then End game frees the code', async () => {
  const host = randomUUID(), guest = randomUUID(), stranger = randomUUID();
  const [left, right] = await Promise.all([call('enter', 'orbi', host), call('enter', 'ORBI', guest)]);
  assert.equal(left.status, 200);
  assert.equal(right.status, 200);
  assert.equal(left.body.seat, 'host');
  assert.equal(right.body.seat, 'guest');
  assert.equal(left.body.sessionId, right.body.sessionId);
  const { sessionId } = left.body;
  assert.equal((await call('enter', 'ORBI', host)).body.sessionId, sessionId);
  assert.equal((await call('enter', 'ORBI', stranger)).body.error, 'ROOM_FULL');
  assert.equal((await call('end', 'ORBI', stranger, { sessionId })).status, 403);
  const ended = await call('end', 'ORBI', guest, { sessionId });
  assert.deepEqual(ended.body, { ended: true });
  assert.equal((await call('sync', 'ORBI', host, { sessionId })).body.error, 'ROOM_ENDED');
  const replacement = await call('enter', 'ORBI', stranger);
  assert.equal(replacement.body.seat, 'host');
  assert.notEqual(replacement.body.sessionId, sessionId);
  assert.equal((await call('end', 'ORBI', host, { sessionId })).status, 404);
  assert.equal((await call('sync', 'ORBI', stranger, { sessionId: replacement.body.sessionId })).status, 200);
});

test('a complete match alternates seats, accepts signed scores, and releases the code', async () => {
  const host = randomUUID(), guest = randomUUID();
  const { body: { sessionId } } = await call('enter', 'NOVA', host);
  const joined = await call('enter', 'NOVA', guest);
  assert.deepEqual(joined.body.room.nextTurn, { number: 1, seat: 'host' });
  assert.equal((await call('submit', 'NOVA', guest, { sessionId, turnNumber: 1, score: 100 })).body.error, 'OUT_OF_TURN');
  let result;
  for (const [i, score] of [500, -300, 10, 20, 0, 30].entries()) {
    const token = i % 2 ? guest : host;
    result = await call('submit', 'NOVA', token, { sessionId, turnNumber: i + 1, score });
    assert.equal(result.status, 200);
    const replay = await call('submit', 'NOVA', token, { sessionId, turnNumber: i + 1, score });
    assert.equal(replay.body.replayed, true);
    assert.deepEqual(replay.body.room, result.body.room);
  }
  assert.deepEqual(result.body.room.totals, { host: 510, guest: -250 });
  assert.equal(result.body.room.winner, 'host');
  assert.equal(result.body.room.phase, 'finished');
  assert(!JSON.stringify(result.body).includes(host));
  const reused = await call('enter', 'NOVA', randomUUID());
  assert.notEqual(reused.body.sessionId, sessionId);
  assert.equal((await call('sync', 'NOVA', guest, { sessionId })).body.room.winner, 'host');
});

test('an abandoned waiting code expires and a new host can use it', async () => {
  const old = randomUUID(), time = Date.now();
  const original = await call('enter', 'VOID', old, {}, time);
  const next = await call('enter', 'VOID', randomUUID(), {}, time + 16 * 60_000);
  assert.equal(next.body.seat, 'host');
  assert.notEqual(next.body.sessionId, original.body.sessionId);
});

test('accepts the Vercel Storage prefix and still accepts the standard variables', () => {
  assert.equal(readRoomDatabaseUrl({ STORAGE_DATABASE_URL: 'storage-example' }), 'storage-example');
  assert.equal(readRoomDatabaseUrl({ DATABASE_URL: 'manual-example', STORAGE_DATABASE_URL: 'storage-example' }), 'manual-example');
  assert.equal(readRoomDatabaseUrl({ DATABASE_URL: ' ', POSTGRES_URL: 'postgres-example' }), 'postgres-example');
  assert.equal(readRoomDatabaseUrl({}), undefined);
});
