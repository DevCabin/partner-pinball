import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoom, joinRoom, maxTurnScore, roomSnapshot, submitTurn, voteRematch } from '../src/match.js';
import { normalizeRoomCode } from '../src/room-code.js';

const code = 'ORBI';
const hostId = 'internal-host';
const guestId = 'internal-guest';
const waiting = () => createRoom({ code, hostId });
const playing = () => joinRoom(waiting(), guestId).room;
const play = (room, playerId, turnNumber, score) => submitTurn(room, { playerId, turnNumber, score });
const expectError = (result, error) => assert.deepEqual(result, { ok: false, error });

test('room codes accept four letters and ignore case and surrounding space', () => {
  assert.equal(normalizeRoomCode(' orbi '), code);
  for (const invalid of ['ORB1', 'OR-BI', 'OR BI', 'ORBIS', 'FOO', null]) {
    assert.equal(normalizeRoomCode(invalid), null);
  }
  assert.throws(() => createRoom({ code: 'bad', hostId }), TypeError);
});

test('the host waits, joining is idempotent, and a third player cannot join', () => {
  const room = waiting();
  assert.deepEqual(roomSnapshot(room), {
    code, phase: 'waiting', totals: { host: 0, guest: 0 }, played: { host: 0, guest: 0 },
    nextTurn: null, winner: null, matchNumber: 1, rematchVotes: { host: false, guest: false },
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
    nextTurn: null, winner: 'guest', matchNumber: 1, rematchVotes: { host: false, guest: false },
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

test('only two different players can restart a finished match, with the starter alternating', () => {
  const vote = (room, playerId, matchNumber) => voteRematch(room, { playerId, matchNumber });
  const finished = finish([500, 20, 0, 0, 50, 10]);
  expectError(vote(playing(), hostId, 1), 'REMATCH_NOT_READY');
  expectError(vote(finished, 'stranger', 1), 'INVALID_PLAYER');
  expectError(vote(finished, guestId, undefined), 'INVALID_MATCH');
  const requested = vote(finished, guestId, 1).room;
  assert.deepEqual(roomSnapshot(requested).rematchVotes, { host: false, guest: true });
  assert.deepEqual(roomSnapshot(requested).totals, { host: 550, guest: 30 });
  assert.equal(vote(requested, guestId, 1).room, requested);

  let next = vote(requested, hostId, 1).room;
  assert.strictEqual(next.players, finished.players);
  assert.deepEqual(roomSnapshot(next), {
    code, phase: 'playing', totals: { host: 0, guest: 0 }, played: { host: 0, guest: 0 },
    nextTurn: { seat: 'guest', number: 1 }, winner: null, matchNumber: 2,
    rematchVotes: { host: false, guest: false },
  });
  assert.equal(vote(next, hostId, 1).room, next);
  expectError(vote(next, hostId, 3), 'STALE_MATCH');
  for (let i = 1; i <= 6; i++) {
    next = play(next, i % 2 ? guestId : hostId, i, i).room;
  }
  assert.equal(roomSnapshot(next).winner, 'host');
  next = vote(vote(next, hostId, 2).room, guestId, 2).room;
  assert.equal(roomSnapshot(next).matchNumber, 3);
  assert.equal(roomSnapshot(next).nextTurn.seat, 'host');
});
