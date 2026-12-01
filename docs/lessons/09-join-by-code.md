# Lesson 9: Connect two phones by code

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

1. Before launching a ball, type **four letters** in the field beneath the flippers and select **Enter code**.
2. On a second phone, open the same deployed site, enter the same four letters, and submit. The person who entered first starts. There are three rounds, with one turn each per round.
3. Either player can select **End game** to close the live session and make the code available again. The other screen returns to solo on its next poll. Finishing normally also releases the code and leaves the result available briefly.

Solo play still works if you leave the field blank. Refreshing the same browser tab reconnects to your seat; it restarts an unfinished ball but retries a completed score if the response was lost.

## Deploy the room service

The Vercel project needs a PostgreSQL database. In **Vercel → Storage**, connect a managed Postgres database to this project, or add the pooled connection URL for an existing PostgreSQL database as the server environment variable **`DATABASE_URL`** (Vercel’s **`STORAGE_DATABASE_URL`** and **`POSTGRES_URL`** also work). Add it to Production, use a separate database for Preview if you enable it there, and redeploy. Do not put the URL in a `VITE_` variable or commit it. The database role must be able to create the room table and its indexes on first use. See [Vercel storage integrations](https://vercel.com/docs/marketplace-storage).

The UI shows an explicit message if storage is not configured. This is a typical git-deployed Vite front end with a same-origin Vercel Function at `/api/rooms`. No extra server needs to be kept running.

## How the code is split

- **`room-client.js`:** Validates the form, keeps the seat on this tab, polls the shared scoreboard, and retries an accepted score without duplicating it.
- **`api/rooms.js` and `server/rooms.js`:** Accept create/join, sync, score, and End game. The four letters select the room; a separate random per-device credential identifies the seat. Only the credential hash is stored.
- **`server/postgres-rooms.js`:** Locks operations for the same code through one transaction. Two phones can submit the code at the same time without creating two hosts. An old session ID cannot affect a new room that reused its letters.
- **`match.js`:** Still owns the existing turn order and scoreboard rules. Each phone runs the game locally only when it is that player's turn.

Rooms are intended for friends who share their code. The server verifies the seat, turn number, and score format, not the physics on the other person's phone. Waiting rooms expire in 15 minutes; active games expire after two hours without an accepted turn; finished results are retained for 15 minutes. Use End game for immediate cleanup rather than waiting.

## Field lesson: Rematch without re-entering the code

After a match, both phones show the result and a **Rematch** button. One tap records an agreement; it does not clear the scores. The other player sees the request. When they agree too, both players start at zero with the previous second player going first. The person waiting on a decision can still choose **Back to solo**, which closes the shared session.

1. **Separate the room from the match.** The room ID and two seat credentials stay the same. A new match increments `matchNumber`, flips `firstSeat`, clears `turns`, and resets the votes. The second game starts with the guest, the third with the host. An old room without these fields defaults to match one.
2. **Make agreement atomic.** `voteRematch` records at most one vote per seat. The API reads and writes it inside the same Postgres transaction and per-code lock used for joining and scoring. If the phones tap together, one transaction records the first vote and the next transaction sees both and starts the game once.
3. **Treat retries and delayed messages differently.** A retried vote for a previous match returns the current room without voting again. Every posted score includes its match number: a late turn-one score from an old game must not become turn one of the new game. The client also uses the match number to reset the local board even though the room ID has not changed.
4. **Don't steal the code back.** Finishing the first game still frees the four letters. Rematches use the original private session ID and seat credentials, so another pair using the same four letters has a separate room. No database migration or new environment variable is needed.

**Try it on two phones:** Finish six alternating turns. Tap Rematch on one phone and check that the final score stays put. Refresh that phone and check that its vote remains. Tap Rematch on the other phone, check for 0–0, and verify that only the previous second player can launch. To test declining, choose Back to solo instead of accepting; the waiting phone should return to solo on its next sync.

**Debugging exercise:** If a developer only validates the seat and turn number, can a delayed score be accepted after a rematch? Find the match-number check in `server/rooms.js` and explain why it happens before the turn is recorded.
