import { createHash, randomUUID } from 'node:crypto';
import { createRoom, joinRoom, matchNumberOf, roomSnapshot, submitTurn, voteRematch } from '../src/match.js';
import { normalizeRoomCode } from '../src/room-code.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ttl = { waiting: 15 * 60_000, playing: 2 * 60 * 60_000, finished: 15 * 60_000 };
const actions = new Set(['enter', 'sync', 'submit', 'end', 'rematch']);
const fail = (status, error) => ({ status, body: { error } });

function present(row, playerId, replayed = false) {
  const seat = row.room.players.host === playerId ? 'host' : 'guest';
  return { status: 200, body: { sessionId: row.id, seat, room: roomSnapshot(row.room), replayed } };
}

export async function handleRoomRequest(store, request, now = Date.now()) {
  if (!request || !actions.has(request.action)) return fail(400, 'INVALID_ACTION');
  const { action, token, sessionId } = request;
  const code = normalizeRoomCode(request.code);
  if (!code) return fail(400, 'INVALID_CODE');
  if (typeof token !== 'string' || !uuid.test(token)) return fail(400, 'INVALID_TOKEN');
  if (action !== 'enter' && (typeof sessionId !== 'string' || !uuid.test(sessionId))) {
    return fail(400, 'INVALID_SESSION');
  }
  const playerId = createHash('sha256').update(token.toLowerCase()).digest('hex');

  return store.withCode(code, async tx => {
    if (action === 'enter') {
      await tx.removeExpired(now);
      const active = await tx.findActive();
      if (!active) {
        const room = createRoom({ code, hostId: playerId });
        const row = { id: randomUUID(), room, expiresAt: now + ttl.waiting };
        await tx.save(row);
        return present(row, playerId);
      }
      const result = joinRoom(active.room, playerId);
      if (!result.ok) return fail(409, result.error);
      if (result.room !== active.room) {
        active.room = result.room;
        active.expiresAt = now + ttl.playing;
        await tx.save(active);
      }
      return present(active, playerId);
    }

    const row = await tx.findById(sessionId);
    if (!row || row.expiresAt <= now) return fail(404, 'ROOM_ENDED');
    if (row.room.players.host !== playerId && row.room.players.guest !== playerId) {
      return fail(403, 'NOT_A_PLAYER');
    }
    if (action === 'sync') return present(row, playerId);
    if (action === 'end') {
      await tx.remove(sessionId);
      return { status: 200, body: { ended: true } };
    }

    if (action === 'rematch') {
      const result = voteRematch(row.room, { playerId, matchNumber: request.matchNumber });
      if (!result.ok) return fail(409, result.error);
      if (result.room !== row.room) {
        row.room = result.room;
        if (row.room.phase === 'playing') row.expiresAt = now + ttl.playing;
        await tx.save(row);
      }
      return present(row, playerId);
    }

    // Older tabs omitted the match number before Rematch existed.
    const matchNumber = request.matchNumber === undefined ? 1 : request.matchNumber;
    if (matchNumber !== matchNumberOf(row.room)) return fail(409, 'STALE_MATCH');
    const result = submitTurn(row.room, { playerId, turnNumber: request.turnNumber, score: request.score });
    if (!result.ok) return fail(409, result.error);
    if (!result.replayed) {
      row.room = result.room;
      row.expiresAt = now + ttl[row.room.phase];
      await tx.save(row);
    }
    return present(row, playerId, result.replayed);
  });
}
