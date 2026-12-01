# Lesson 10: Submit one turn and sync both scoreboards

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

**Outcome:** Connect a local drain to one server-owned turn. Both phones converge on the same score even if the sender never receives its first response. Start with [Lesson 9](09-join-by-code.md). The [room implementation diff](https://github.com/DevCabin/partner-pinball/commit/a74e68b068ddbc30b4fe0257df538986dc13614c) includes the first version of this flow; the [rematch diff](https://github.com/DevCabin/partner-pinball/commit/8ae762383711df1ced915b1c15298bbb9ce3954b) adds the match number.

## From drain to scoreboard

1. **Game:** When the final ball of a turn drains (including the extra ball during multiball), `main.js` hands `finishTurn` the turn number and the score for that turn, not the total for the match.
2. **Client:** `room-client.js` saves `{ matchNumber, turnNumber, score }` as pending in this tab before sending. The polling loop retries that same payload on a connection failure. While pending, the client doesn't launch another ball.
3. **API:** `server/rooms.js` identifies the seat from the credential, not from the submitted score. It checks the match number, then `match.js` checks the turn, seat, and score shape. Signed integers are valid because the black hole can take a score below zero.
4. **Database:** The room state is read and written under a per-code PostgreSQL transaction lock. If a retry has the same seat, turn number, and score as an accepted result, the response marks it `replayed` and doesn't write it again. A conflicting score can't overwrite it. A new turn advances only when that write succeeds. This implementation stores turns in the room's JSON state; the transaction is the guard against duplicate writes, not a separate SQL turn table.
5. **Both phones:** Polling returns the canonical totals and next seat. The active phone plays locally; the other waits. No ball-position updates are sent over the network.

**Example:** The host submits −300 for turn 1. The database records it, but the browser loses the response. The guest still sees −300 and may launch turn 2. Retrying the host's −300 only acknowledges what already happened. Retrying with 500 fails. In a rematch an old turn 1 fails before scoring because its match number differs.

**Run and predict:** Use `node --test test/match.test.js test/rooms.test.js test/room-recovery.test.js`. Predict what happens if an already accepted score changes, or if the other seat tries to claim the turn. If you have two tabs in a test room, make one offline just before a drain and reconnect it. The queued score should post once. Simulating a lost response *after* the server accepted the score is a different case: the retry should be acknowledged without adding any points again.
