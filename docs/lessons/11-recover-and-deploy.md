# Lesson 11: Recover a room and ship the Vercel build

> The deployment is live. [todo.md](../../todo.md) tracks outstanding physical-device sign-off and the separate public-launch gate. See the [course index](../course.md) for the reference commit.

**Outcome:** Deploy one HTTPS app that serves both the game and room API and can recover a match after a refresh or server restart. Start with [Lesson 10](10-submit-and-sync.md). See the [storage compatibility change](https://github.com/DevCabin/partner-pinball/commit/a8e24f85a82cfd3cc4de4b8e8009a1f506d978ff) and the [release playtest](../release-playtest.md).

## What survives what?

- **Same-tab refresh:** The room ID and seat credential are in `sessionStorage`. The tab syncs that seat again. An unfinished ball restarts the same turn; a result saved as pending can be retried. The live ball's position is intentionally not saved.
- **New tab, closed tab, or a different device:** Don't expect the seat to follow you. The four letters aren't your seat credential. There are no accounts or cross-device seat recovery in this release.
- **Server restart:** Room state is in PostgreSQL, not in a Vercel worker's memory. The worker can rebuild its connection and read the same state on the next request. The room-recovery test closes and reopens a file-backed PostgreSQL test database and checks the accepted score, retry response, and next seat.
- **Expiration and exits:** Waiting rooms have a 15-minute lifetime, playing rooms have a two-hour lifetime from the latest accepted update, and finished results are available for 15 minutes. End game or Back to solo closes the session. A normal first finish releases the four letters; rematches keep the existing session credentials and don't take the letters back from a new room.

## Deploy and verify

1. Connect the repo to a Vercel project and keep the Vite build. The browser uses the same-origin `/api/rooms` route, so no separate game server is needed.
2. Attach PostgreSQL using a **server-only** environment variable. `DATABASE_URL`, `STORAGE_DATABASE_URL`, and `POSTGRES_URL` are supported. Use an isolated test database for Preview; don't put credentials in a `VITE_` variable or a commit.
3. Run `npm ci`, `npm test`, and `npm run build`, then open the deployment. Verify a solo launch and create a short-lived test match with two independent browser sessions.
4. Follow the [phone checklist](../release-playtest.md). Clean up test sessions with **End game**. Record the phone, browser, network pairing, and whether scores and turn ownership matched.

**Release boundary:** This build is for private games with people you trust. The server validates the room, seat, turn, and score format, not how the player earned the points. The app does not currently implement a basic API rate limit. Put that in place and verify it separately before broad public promotion. Rate limiting is not needed to complete the private two-phone playtest.
