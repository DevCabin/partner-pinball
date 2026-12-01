import { normalizeRoomCode } from './room-code.js';

const storageKey = 'partner-pinball-room';
const pollMs = 1_800;
const messages = {
  INVALID_CODE: 'Enter exactly four letters.',
  ROOM_FULL: 'That code already has two players.',
  ROOMS_NOT_CONFIGURED: 'Online rooms need a database connection. Solo play still works.',
  ROOMS_UNAVAILABLE: 'Online rooms are temporarily unavailable.',
  ROOM_ENDED: 'Session ended. The code is free.',
  NOT_A_PLAYER: 'This device no longer has a seat.',
};

async function send(payload) {
  const response = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8_000),
  });
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(messages[body.error] ?? 'Could not sync the room.'), { code: body.error });
  return body;
}

function readGrant() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    return saved?.sessionId && saved?.token && normalizeRoomCode(saved.code) ? saved : null;
  } catch {
    return null;
  }
}

function saveGrant(grant) {
  try {
    if (grant) sessionStorage.setItem(storageKey, JSON.stringify(grant));
    else sessionStorage.removeItem(storageKey);
  } catch {
    // The room still works if the browser blocks storage; refresh cannot rejoin.
  }
}

export function bindRoomClient({ canEnter, onChange }) {
  const panel = document.querySelector('#room-panel');
  const form = document.querySelector('#room-form');
  const field = document.querySelector('#room-code');
  const submit = document.querySelector('#room-enter');
  const roomInfo = document.querySelector('#room-info');
  const summary = document.querySelector('#room-summary');
  const message = document.querySelector('#room-message');
  const end = document.querySelector('#room-end');
  const machine = panel.closest('.machine');
  let grant = readGrant();
  let session = null;
  let entryAttempt = null;
  let busy = false;
  let syncing = false;
  let endQueued = false;
  let notice = '';

  function render() {
    panel.hidden = !grant && !canEnter();
    machine.classList.toggle('room-panel-open', !panel.hidden);
    form.hidden = Boolean(grant);
    roomInfo.hidden = !grant;
    field.disabled = busy;
    submit.disabled = busy;
    end.setAttribute('aria-disabled', String(busy));
    end.textContent = session?.room.phase === 'finished' ? 'Back to solo' : 'End game';
    summary.textContent = grant ? `Room ${grant.code}` : '';
    let detail = notice;
    if (session && !notice) {
      const { seat, room } = session;
      const { host, guest } = room.totals;
      if (room.phase === 'waiting') detail = 'Waiting for player 2.';
      else if (room.phase === 'finished') {
        detail = room.winner === 'tie' ? 'Tie game.' : room.winner === seat ? 'You win.' : 'Other player wins.';
        detail += ` · ${host}–${guest}`;
      } else {
        const round = Math.ceil(room.nextTurn.number / 2);
        const whose = room.nextTurn.seat === seat ? 'Your turn' : 'Other player’s turn';
        detail = `${whose} · Round ${round}/3 · ${host}–${guest}`;
      }
    }
    if (grant && !session && !notice) detail = 'Reconnecting…';
    message.hidden = !detail;
    if (message.textContent !== detail) message.textContent = detail;
  }

  function changed() {
    onChange({ grant, session });
    render();
  }

  function clear(text) {
    grant = null;
    session = null;
    notice = text;
    saveGrant(null);
    changed();
  }

  async function poll() {
    if (!grant || busy) return;
    busy = true;
    syncing = true;
    render();
    const pending = grant.pending;
    try {
      session = await send({
        action: pending ? 'submit' : 'sync',
        code: grant.code, token: grant.token, sessionId: grant.sessionId,
        ...(pending ?? {}),
      });
      if (pending) {
        delete grant.pending;
        saveGrant(grant);
      }
      notice = '';
      changed();
    } catch (error) {
      if (error.code === 'ROOM_ENDED' || error.code === 'NOT_A_PLAYER') clear(error.message);
      else {
        if (pending && ['OUT_OF_TURN', 'TURN_ALREADY_RECORDED', 'WRONG_TURN_NUMBER'].includes(error.code)) {
          delete grant.pending;
          saveGrant(grant);
        }
        notice = error.code ? error.message : 'Connection interrupted. Retrying…';
      }
    } finally {
      busy = false;
      syncing = false;
      render();
      if (endQueued) {
        endQueued = false;
        void endSession();
      }
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!canEnter() || grant || busy) return;
    const code = normalizeRoomCode(field.value);
    if (!code) {
      notice = messages.INVALID_CODE;
      render();
      return;
    }
    if (entryAttempt?.code !== code) entryAttempt = { code, token: crypto.randomUUID() };
    busy = true;
    notice = '';
    changed();
    try {
      session = await send({ action: 'enter', ...entryAttempt });
      grant = { ...entryAttempt, sessionId: session.sessionId };
      saveGrant(grant);
      entryAttempt = null;
      changed();
    } catch (error) {
      notice = error.code ? error.message : 'Could not reach the room. Try again.';
    } finally {
      busy = false;
      changed();
    }
  });

  async function endSession() {
    if (!grant) return;
    if (busy) {
      if (syncing) endQueued = true;
      return;
    }
    if (session?.room.phase === 'finished') {
      clear('Back in solo mode.');
      return;
    }
    busy = true;
    render();
    try {
      await send({ action: 'end', code: grant.code, token: grant.token, sessionId: grant.sessionId });
      clear('Session ended. The code is free.');
    } catch (error) {
      if (error.code === 'ROOM_ENDED') clear(error.message);
      else notice = error.code ? error.message : 'Could not end the session. Try again.';
    } finally {
      busy = false;
      render();
    }
  }
  end.addEventListener('click', () => void endSession());

  return {
    state: () => ({ grant, session, joining: busy && !grant }),
    render,
    start() {
      changed();
      void poll();
      setInterval(poll, pollMs);
    },
    finishTurn(turnNumber, score) {
      if (!grant || grant.pending) return;
      grant.pending = { turnNumber, score };
      saveGrant(grant);
      notice = 'Sending turn score…';
      render();
      void poll();
    },
  };
}
