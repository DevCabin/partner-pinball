import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoom, joinRoom, maxTurnScore, roomSnapshot, submitTurn } from '../src/match.js';
import { makeRoomCode, normalizeRoomCode } from '../src/room-code.js';

const code = 'AB3M7X';
const hostId = 'internal-host';
const guestId = 'internal-guest';
const waiting = () => createRoom({ code, hostId });
const playing = () => joinRoom(waiting(), guestId).room;
const play = (room, playerId, turnNumber, score) => submitTurn(room, { playerId, turnNumber, score });
const expectError = (result, error) => assert.deepEqual(result, { ok: false, error });

test('six-symbol room codes ignore case, spaces and hyphens and exclude similar characters', () => {
  assert.equal(normalizeRoomCode(' ab3-m7x '), code);
  const random = { getRandomValues: bytes => { bytes.set([0, 31, 32, 63, 192, 255]); return bytes; } };
  assert.equal(makeRoomCode(random), '2Z2Z2Z');
  const generated = makeRoomCode();
  assert.equal(generated.length, 6);
  assert.equal(normalizeRoomCode(generated), generated);
  for (const invalid of ['A1BM7X', 'OI3M7X', 'AB3*M7X', 'AB3M7', null]) {
    assert.equal(normalizeRoomCode(invalid), null);
  }
  assert.throws(() => createRoom({ code: 'bad', hostId }), TypeError);
});

test('the host waits, joining is idempotent, and a third player cannot join', () => {
  const room = waiting();
  assert.deepEqual(roomSnapshot(room), {
    code, phase: 'waiting', totals: { host: 0, guest: 0 }, played: { host: 0, guest: 0 },
    nextTurn: null, winner: null,
  });
  expectError(play(room, hostId, 1, 500), 'WAITING_FOR_PLAYER');
  assert.equal(joinRoom(room, hostId).room, room);
  const joined = joinRoom(room, guestId).room;
  assert.equal(room.phase, 'waiting');
  assert.deepEqual(roomSnapshot(joined).nextTurn, { number: 1, seat: 'host' });
  assert.equal(joinRoom(joined, guestId).room, joined);
  expectError(joinRoom(joined, 'third'), 'ROOM_FULL');
});

test('only the current player can submit the current numbered turn', () => {
  const room = playing();
  expectError(play(room, 'third', 1, 100), 'INVALID_PLAYER');
  expectError(play(room, guestId, 1, 100), 'OUT_OF_TURN');
  expectError(play(room, hostId, 2, 100), 'WRONG_TURN_NUMBER');
  expectError(play(room, hostId, 0, 100), 'INVALID_TURN');
  for (const invalid of [NaN, Infinity, 2.5, '500', maxTurnScore + 1, -maxTurnScore - 1]) {
    expectError(play(room, hostId, 1, invalid), 'INVALID_SCORE');
  }
  assert.equal(room.turns.length, 0);
  const next = play(room, hostId, 1, -300).room;
  assert.deepEqual(roomSnapshot(next).nextTurn, { number: 2, seat: 'guest' });
  assert.deepEqual(roomSnapshot(next).totals, { host: -300, guest: 0 });
  assert.equal(room.turns.length, 0);
  assert(!JSON.stringify(roomSnapshot(next)).includes(hostId));
  assert(!JSON.stringify(roomSnapshot(next)).includes(guestId));
});

test('a retry cannot double count or replace a completed score', () => {
  const first = play(playing(), hostId, 1, -300).room;
  const retry = play(first, hostId, 1, -300);
  assert.equal(retry.replayed, true);
  assert.equal(retry.room, first);
  expectError(play(first, hostId, 1, 500), 'TURN_ALREADY_RECORDED');
  expectError(play(first, guestId, 1, -300), 'TURN_ALREADY_RECORDED');
  assert.equal(roomSnapshot(first).totals.host, -300);
});

function finish(scores) {
  let room = playing();
  for (const [i, score] of scores.entries()) {
    const result = play(room, i % 2 === 0 ? hostId : guestId, i + 1, score);
    assert.equal(result.ok, true);
    assert.equal(result.replayed, false);
    room = result.room;
  }
  return room;
}

test('six alternating turns finish the match and include signed scores', () => {
  const room = finish([100, 50, -300, 500, 850, 150]);
  assert.deepEqual(roomSnapshot(room), {
    code, phase: 'finished', totals: { host: 650, guest: 700 }, played: { host: 3, guest: 3 },
    nextTurn: null, winner: 'guest',
  });
  assert.equal(play(room, guestId, 6, 150).replayed, true);
  expectError(play(room, guestId, 6, 999), 'TURN_ALREADY_RECORDED');
  expectError(play(room, hostId, 7, 500), 'INVALID_TURN');
});

test('ties, host wins and zero beating a negative total are explicit results', () => {
  assert.equal(roomSnapshot(finish([100, 400, 0, 0, 300, 0])).winner, 'tie');
  assert.equal(roomSnapshot(finish([500, 0, 0, 0, 0, 0])).winner, 'host');
  assert.equal(roomSnapshot(finish([0, 0, -300, 0, 0, 0])).winner, 'guest');
});
