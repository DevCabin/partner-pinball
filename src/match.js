import { normalizeRoomCode } from './room-code.js';

export const turnsPerPlayer = 3;
export const maxTurnScore = 1_000_000_000;
const turnLimit = turnsPerPlayer * 2;

function validId(id) {
  return typeof id === 'string' && id.trim().length > 0;
}

function seatOf(room, playerId) {
  if (!validId(playerId)) return null;
  if (playerId === room.players.host) return 'host';
  if (playerId === room.players.guest) return 'guest';
  return null;
}

const otherSeat = seat => seat === 'host' ? 'guest' : 'host';

export const matchNumberOf = room => room.matchNumber ?? 1;

function seatForTurn(room, number) {
  const first = room.firstSeat ?? 'host';
  return number % 2 === 1 ? first : otherSeat(first);
}

function fail(error) {
  return { ok: false, error };
}

export function createRoom({ code, hostId }) {
  const normalized = normalizeRoomCode(code);
  if (!normalized || !validId(hostId)) throw new TypeError('A valid room code and host ID are required.');
  return {
    code: normalized,
    phase: 'waiting',
    players: { host: hostId, guest: null },
    turns: [],
  };
}

export function joinRoom(room, playerId) {
  if (!validId(playerId)) return fail('INVALID_PLAYER');
  if (seatOf(room, playerId)) return { ok: true, room };
  if (room.phase !== 'waiting' || room.players.guest !== null) return fail('ROOM_FULL');
  return {
    ok: true,
    room: { ...room, phase: 'playing', players: { ...room.players, guest: playerId } },
  };
}

export function submitTurn(room, { playerId, turnNumber, score }) {
  const seat = seatOf(room, playerId);
  if (!seat) return fail('INVALID_PLAYER');
  if (!Number.isInteger(turnNumber) || turnNumber < 1 || turnNumber > turnLimit) {
    return fail('INVALID_TURN');
  }
  if (!Number.isSafeInteger(score) || Math.abs(score) > maxTurnScore) return fail('INVALID_SCORE');

  // A lost response can cause a retry, even after the final turn.
  const earlier = room.turns[turnNumber - 1];
  if (earlier) {
    if (earlier.seat === seat && earlier.score === score) return { ok: true, room, replayed: true };
    return fail('TURN_ALREADY_RECORDED');
  }

  if (room.phase === 'waiting') return fail('WAITING_FOR_PLAYER');
  if (room.phase === 'finished') return fail('ROOM_FINISHED');
  if (turnNumber !== room.turns.length + 1) return fail('WRONG_TURN_NUMBER');
  if (seat !== seatForTurn(room, turnNumber)) return fail('OUT_OF_TURN');

  const turns = [...room.turns, { number: turnNumber, seat, score: score === 0 ? 0 : score }];
  const phase = turns.length === turnLimit ? 'finished' : 'playing';
  return { ok: true, room: { ...room, phase, turns }, replayed: false };
}

export function voteRematch(room, { playerId, matchNumber }) {
  const seat = seatOf(room, playerId);
  if (!seat) return fail('INVALID_PLAYER');
  if (!Number.isSafeInteger(matchNumber) || matchNumber < 1) return fail('INVALID_MATCH');
  const current = matchNumberOf(room);
  // A retried vote after restart observes the new match without voting again.
  if (matchNumber < current) return { ok: true, room };
  if (matchNumber !== current) return fail('STALE_MATCH');
  if (room.phase !== 'finished') return fail('REMATCH_NOT_READY');

  const votes = room.rematchVotes ?? { host: false, guest: false };
  if (votes[seat]) return { ok: true, room };
  if (!votes[otherSeat(seat)]) {
    return { ok: true, room: { ...room, rematchVotes: { ...votes, [seat]: true } } };
  }

  return {
    ok: true,
    room: {
      ...room, phase: 'playing', matchNumber: current + 1,
      firstSeat: otherSeat(room.firstSeat ?? 'host'), turns: [],
      rematchVotes: { host: false, guest: false },
    },
  };
}

export function roomSnapshot(room) {
  const totals = { host: 0, guest: 0 };
  const played = { host: 0, guest: 0 };
  for (const turn of room.turns) {
    totals[turn.seat] += turn.score;
    played[turn.seat]++;
  }
  const number = room.turns.length + 1;
  const nextTurn = room.phase === 'playing' ? { number, seat: seatForTurn(room, number) } : null;
  let winner = null;
  if (room.phase === 'finished') {
    if (totals.host === totals.guest) winner = 'tie';
    else winner = totals.host > totals.guest ? 'host' : 'guest';
  }
  // The other player's private identity is not part of the shared scoreboard.
  return {
    code: room.code, phase: room.phase, totals, played, nextTurn, winner,
    matchNumber: matchNumberOf(room),
    rematchVotes: room.rematchVotes ?? { host: false, guest: false },
  };
}
