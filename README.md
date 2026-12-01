# Partner Pinball

A mobile-first pinball game built lesson by lesson with vanilla JavaScript, Canvas 2D, and Vite. The Orbital Table is a three-ball space pinball round with three 50-point planets, bonus docking lanes, a black hole, a five-light ramp, and multiball after three black-hole catches in one turn. Tap either flipper or press a left/right arrow key to launch. Use Pause or P to pause.

[Play on Vercel](https://pinball-bay.vercel.app/) · [Course and downloadable starter](docs/course.md) · [Two-phone playtest](docs/release-playtest.md) · [Open work](todo.md)

The current release is ready for physical-phone testing. See [todo.md](todo.md) for the release sign-off, wider-launch requirements, and optional course-publishing work.

## Run locally

Use Node **24.22.3**, pinned in `.nvmrc`. Use a Node version manager that reads this file, or select that version manually.

```sh
git clone https://github.com/DevCabin/partner-pinball.git
cd partner-pinball
npm ci
npm run dev
```

Open the local URL Vite prints, normally `http://localhost:5173/`. To test the production build, run `npm run build` and then `npm run preview`.

### Preview on a phone

On a trusted shared Wi-Fi network, run `npm run dev -- --host 0.0.0.0` and open the **Network** URL Vite prints on your phone. If the firewall prompts you, allow access only on the trusted private network. If the devices can't reach each other, use a private preview deployment rather than exposing the development server to the open internet.

## Deploy on Vercel

1. In Vercel, create a project and import `DevCabin/partner-pinball` from GitHub. Use the repository root, with `main` as the production branch.
2. Keep the Vite preset. The checked-in `vercel.json` runs `npm ci`, builds with `npm run build`, and serves `dist`. Vercel uses the supported Node 24.x runtime; the local setup pins the patch version for reproducibility.
3. Deploy and open the resulting HTTPS URL. Solo needs no environment variables. Two-player rooms need the [Postgres connection](docs/lessons/09-join-by-code.md#deploy-the-room-service). Confirm that the three planets, numbered docks, ramp lights, and launch from either flipper appear at a phone width.

Use Vercel previews to check lesson branches before merging. The deployed Vercel Function under `/api/rooms` uses managed PostgreSQL. Keep credentials server-side and use a separate test database for Preview. See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite).

Run `npm test` to check physics, input, solo and multiplayer rules, and database recovery without a browser.

## Where to start reading

| File | Why it's here |
| --- | --- |
| `index.html` | Declares the heading, score, Canvas, touch controls, and room form. Its module script loads `main.js`. |
| `src/main.js` | The JavaScript entry point. It runs the simulation clock and draws the table and ball. |
| `src/physics.js` | Advances the ball and resolves wall and circular bumper collisions. |
| `src/game.js` | Controls launches, pauses, drains, and score across balls. |
| `src/input.js` and `src/flippers.js` | Track held controls, swing the flippers, and resolve ball contact. |
| `src/orbital-table.js` and `src/docking.js` | Define the space table, draw the theme, and handle scoring-lane capture and release. |
| `src/style.css` | Sizes the portrait layout and the Canvas element on the page. It doesn't draw pixels into the Canvas. |
| `package.json` and `package-lock.json` | Declare the Vite commands and pin the dependency tree for `npm ci`. |

See the [build and course plan](docs/build-plan.md). The [Lesson 2 notes](docs/lessons/02-animation-and-time.md) cover the clock, and the [Lesson 3 notes](docs/lessons/03-gravity-and-walls.md) explain gravity and wall bounces. The [Lesson 4 notes](docs/lessons/04-bumpers-and-scoring.md) cover contact and scoring. The [Lesson 5 notes](docs/lessons/05-mobile-flippers.md) cover touch input and moving flipper collisions. The [Lesson 6 notes](docs/lessons/06-launch-drain-restart.md) explain the three-ball loop. The [Lesson 7 notes](docs/lessons/07-solo-mobile-polish.md) cover focus, pause, and phone testing. The [Orbital Table notes](docs/lessons/07a-orbital-table.md) explain planet hitboxes and docking bonuses.

The [two-player rules lesson](docs/lessons/08-two-player-match-rules.md) covers room codes, turn order, and the scoreboard model. The [join-by-code lesson](docs/lessons/09-join-by-code.md) explains the two-phone room flow and Vercel database setup.
