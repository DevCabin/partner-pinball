# Mobile Pinball: Build It, Understand It, Teach It

This is the original roadmap. See the [course and checkpoints](course.md) for what shipped and the [release playtest](release-playtest.md) for current sign-off. [todo.md](../todo.md) tracks only the work still open; the roadmap below preserves the original learning plan. The implementation uses player-chosen four-letter codes and a serialized PostgreSQL room update rather than generated codes or a separate SQL turn table.

**Goal:** Build a mobile-first pinball game in HTML, CSS, and JavaScript. First ship a playable solo table. Then let two people on separate phones enter the same room code, alternate turns, and try to beat each other's score.

**Learning goal:** Be able to explain the code, predict what a change will do, and debug it when that prediction is wrong. Copy-pasting the starter or lesson code is fine. We won't spend a lesson typing boilerplate or jump straight to a finished game.

## Decisions up front

| Decision | Why |
| --- | --- |
| Vanilla JavaScript and Canvas 2D, with Vite for development and builds | Keeps rendering, input, and simulation visible without adding a UI framework. Use ordinary HTML for the score, buttons, and room screens. |
| One portrait-first table in fixed world coordinates | A resize changes how the table is drawn, not the size of a bumper, the ball's location, or the rules of play. |
| Small custom simulation with simple shapes | Learn how the loop and collision response work. Build a convincing arcade table, not a full physics engine. |
| One local simulation per device and a Vercel-hosted API that owns rooms and turns | Turn-based play doesn't need synchronized ball physics. The server decides whose turn it is and what results the room has accepted. |
| JSON API and polling for the first online version | A scoreboard that refreshes every few seconds is enough when players take turns. Add push updates or live spectating only if playtests justify it. |

**First release:** One table, touch and keyboard controls, three balls per solo game, and a private two-player mode. In two-player mode, a turn begins with one ball and includes any Multiball it triggers. Players alternate until each has had three turns; the higher total wins, and equal totals are a draw. No accounts, matchmaking, global leaderboard, monetization, or spectator mode.

## Checkpoint 0: Start from a ready-to-run skeleton

When we begin coding, use Vite's vanilla JavaScript starter and hand over a clean baseline. Setup is a checklist, not a lesson:

- [ ] Provide a pinned Node version supported by the chosen Vite release, a package lock, and working `npm ci`, `npm run dev`, and `npm run build` commands.
- [ ] Replace the stock demo with a minimal page: portrait play area, empty Canvas, score/status region, and a place for touch controls. No game loop, physics, or pre-built gameplay.
- [ ] Keep the initial files small: `index.html`, `src/main.js`, `src/style.css`, and `README.md`. Extract modules only when they have a reason to exist.
- [ ] In the README, give the local URL and a phone-preview option: Vite's host flag on a trusted shared network, or a preview deployment if devices can't reach each other. Don't expose the dev server publicly.
- [ ] Verify the dev page loads, the production build succeeds, and the shell is usable at a narrow phone width. Tag the clean baseline as `checkpoint-00`.

Deploy the solo checkpoint as a static Vite site on Vercel: one repository, one project, no secrets. Keep the frontend and future `/api` endpoints on the same origin; add Vercel Functions and managed Postgres only when we reach multiplayer. Preview deployments should use separate credentials and data once there is a database.

## How we'll work through a lesson

1. **Orient:** Name one visible change, the file it belongs in, and the layer it touches.
2. **Run:** Paste one small, runnable change or apply one focused diff. Run it before adding the next piece.
3. **Explain:** Walk through the important lines, what goes in and comes out, and who calls that code. Explain the general idea and the specific choice we made.
4. **Try:** Predict the effect of a small edit, run it, and compare the result. If it breaks, inspect what changed before reaching for a rewrite.
5. **Prove:** Run the lesson's acceptance check and capture the diff and a screenshot, test result, or short note. Commit a playable checkpoint before moving on.

If a lesson gets too big, split it at the next runnable boundary. We move on when you can explain or modify the feature, not after a fixed amount of time.

## Phase 1: Draw the table and make the ball move

| Lesson | Build and understand | Small experiment | Done when |
| --- | --- | --- | --- |
| 1. Table and stationary ball | Draw a simple table and one ball. Separate table coordinates, CSS size, and Canvas pixel size; account for device pixel ratio without changing the world. | Move the ball 20 world units, then resize. Predict how the on-screen distance changes. | Table and ball stay proportional at narrow and wide sizes, and the circle doesn't stretch or blur noticeably. |
| 2. Animation and time | Introduce `requestAnimationFrame`, separate update from draw, then run simulation updates at a fixed step. Bound catch-up work after tab throttling. | Compare a per-frame movement with a time-based movement at different frame rates. | Motion doesn't speed up on a faster display, and returning from a background tab doesn't cause a huge jump. |
| 3. Gravity and wall bounces | Store position and velocity as separate values. Apply gravity, resolve overlap, and reflect the component of velocity moving into a wall. | Change restitution and predict the next two bounces. | A ball stays inside closed walls at the supported speeds, and the bounce checks cover direction, penetration, and restitution. |

**Checkpoint:** A ball falls and bounces on a resizable table. No score or flippers yet.

## Phase 2: Make a playable solo table

| Lesson | Build and understand | Small experiment | Done when |
| --- | --- | --- | --- |
| 4. Bumpers and score | Detect ball-to-circle contact. Emit a single hit event per contact and let scoring react to that event rather than live in the renderer. | Hold the ball against a bumper and diagnose why scoring every frame would overcount. | Each new hit scores once; sustained overlap does not farm points. |
| 5. Flippers and input | Map pointer and keyboard events to left/right input state. Build one pivoting flipper with a simple collision shape, then mirror it. Use controlled bounce or kick behavior before adding realism. | Try both flippers at once, then drag off a control or switch tabs while holding it. | Two thumbs work together; pointer release, cancel, and loss of focus clear held inputs. The ball can be aimed back into play. |
| 6. Launch, drain, and restart | Define the local game states: ready, in play, ball lost, and game over. Add a launch action, a drain opening, and a three-ball rule. Keep the score between balls; reset it on a new game. | Trigger a drain twice in a row in a test and explain why it must count only once. | A full solo game plays from launch through game over and restarts without stale state. |
| 7. Mobile feel and quality | Tune geometry, bounce, and kick strengths. Add readable HTML controls and score, keyboard focus, pause, and optional muted-by-default sound if useful. | Do a five-minute phone playtest and pick one change based on an observed problem, not just feel in desktop emulation. | The game works on actual iOS Safari and Android Chrome before calling it mobile-ready; document any device we haven't tested. The play area doesn't scoop up gestures intended for the rest of the page. |

**Checkpoint:** A playable solo build. Keep this release working while we add networking.

### Organize the code as we learn it

- **Simulation:** Owns the ball, flipper positions, collision detection, and hit/drain events. Takes input state and a time step; doesn't know about HTML or network requests.
- **Renderer:** Reads the state and draws the table. Resizing or redrawing can't award points or consume a ball.
- **Input and UI:** Convert keys, touch, and buttons into actions. Show score, controls, and game status in the DOM.
- **Rules:** Apply scoring and state transitions. Solo and online modes reuse local physics; the online mode submits a completed turn rather than transmitting each frame.
- **Room client and server:** Added later. Exchange room snapshots and turn results. Never import the browser renderer into the server.

Use minimal unit tests around extracted logic, such as scoring, collisions, drain handling, and room transitions. Use a reproducible starting state for tricky bugs. If fast balls slip through thin walls, reproduce the issue at a known speed, then choose bounded substeps or a swept collision check rather than stacking unexplained constants.

## Phase 3: Let two phones take turns

| Lesson | Build and understand | Small experiment | Done when |
| --- | --- | --- | --- |
| 8. Model a match before networking | Implement and test room rules as pure functions: waiting for player two, active turns, and finished. Send the **score earned on that turn**, including any Multiball, not the cumulative total. | Walk through six results on paper, including a tie and a move from the waiting player. | Turns alternate; the game ends after three accepted results per player; ties and illegal turns behave consistently. |
| 9. Create and join a room | Add Vercel Functions under `/api` and a room store interface; use an in-memory test double for local rule tests, never for deployed rooms. Let the host enter four letters, then give each player a separate session credential. Either player can use End game to release the code. Return a safe room snapshot with roles, status, totals, and whose turn it is. | Start in two independent browser sessions and attempt to join a full room from a third. | Two devices reach the same room; the third is rejected. A room code alone can't submit or reclaim a player's turn. |
| 10. Submit results and refresh the scoreboard | Link a local turn to a server-issued turn ID. Submit its result once. Validate player, turn, match state, and score shape. Commit the result and advance the turn together. Poll for the latest snapshot while the room is open. | Replay a submission after simulating a lost response, then compare the totals on both screens. | A retry doesn't double-count, an out-of-turn submission is rejected, and both devices converge on the same score and active player. |
| 11. Recover and deploy | Store rooms in managed Postgres, with a unique constraint on accepted turn IDs and an atomic score-and-turn update. Restore room membership after refresh, add room expiration and basic rate limits, and deploy the Vite build and API together on Vercel over HTTPS. Don't use function memory or a local SQLite file for deployed room state. | Close a phone tab mid-turn, reopen it, and compare that with reopening after a committed score. Restart the local function runtime against a test database to confirm stored state survives. | Refresh doesn't duplicate a result or claim another player's slot. Unsubmitted local play can restart the same turn; committed scores survive. Two phones on different networks can finish a full match. |

### Multiplayer rules to agree on before implementation

- **Server authority:** The server owns room membership, turn order, accepted scores, and the winner. Use a unique turn ID and a storage uniqueness constraint; retries for an already accepted result return the existing outcome. A conflicting resubmission must not overwrite the result.
- **Refresh and disconnect:** A waiting player can rejoin and see the current snapshot. An active player can restart an unsubmitted ball for the same turn; no mid-ball save in v1. If the other player leaves, show the wait state and let players leave or start a fresh room. Expired rooms give a clear message.
- **Fairness:** The browser reports scores in v1. Session and server checks enforce turn order, not that every point was earned honestly. That's suitable for friends playing privately. Trusted competitive scoring would need a different design, such as validated input replay or server-side simulation.
- **Scope:** Keep the network API to creating/joining rooms, reading room state, and submitting results until a playtest uncovers a real need. Keep room credentials out of share links and logs.

## Release checks

- [ ] Solo: play all three balls, restart, and verify a bumper and a drain don't double-count.
- [ ] Input: hold both flippers, cancel a touch, background the tab, and check keyboard-only play.
- [ ] Display: confirm portrait layout, resize/orientation behavior, readable score, visible focus, and touch targets on two real phones.
- [ ] Online: create and join by code, reject an invalid code or a full room, finish a six-turn game, and verify final totals on both phones.
- [ ] Recovery: simulate a duplicate request and a disconnect, refresh after a score, and verify expired rooms and persisted state.
- [ ] Delivery: build and smoke-test the deployed version, document known limitations, and link each lesson to the matching commit or tag.

## Turn the build into a course

Write notes alongside the work rather than trying to reconstruct the project at the end. Keep a lesson file for each numbered step and use a consistent template:

- **Outcome and prerequisites:** what you'll see and which checkpoint to start from.
- **Mental model:** one diagram or a short explanation of the data flow where it helps.
- **Runnable change:** the smallest complete snippet or diff, with a file path and run instructions.
- **Prediction and experiment:** one small tweak, the result to look for, and the explanation afterward.
- **Debugging notes:** a real symptom, how we reproduced it, what we inspected, and the fix.
- **Evidence:** test output, screenshot or short clip where useful, and the matching commit/tag.

For a published course, include a downloadable starter, a reference branch or tag for every lesson, and a capstone challenge. Good candidates: design a new bumper layout, add a timed target, or implement a rematch without changing the core simulation. Keep optional extensions out of the core sequence.

**Reference shelf:** [Vite getting started](https://vite.dev/guide/) · [Animation timing](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) · [Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) · [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Vercel database options](https://vercel.com/docs/marketplace-storage).

**First working session:** Open the prepared starter, run it, and paste the Lesson 1 drawing code. Then move the stationary ball and resize the window. Explain why its position in the game didn't change when its position in screen pixels did.
