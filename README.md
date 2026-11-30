# Partner Pinball

A mobile-first pinball game built lesson by lesson with vanilla JavaScript, Canvas 2D, and Vite. In Lesson 2, the ball moves at a steady speed across the table. Flippers are intentionally disabled.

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
3. Deploy and open the resulting HTTPS URL. This checkpoint needs no environment variables or database. Confirm that the Lesson 2 header, score of zero, moving ball, and disabled controls appear at a phone width.

After GitHub is connected to the project, use Vercel previews to check lesson branches before merging. Later, the same project can serve Vercel Functions under `/api` and store room state in a managed database. Keep future database credentials server-side and separate between Preview and Production. See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite).

## Where to start reading

| File | Why it's here |
| --- | --- |
| `index.html` | Declares the heading, score, Canvas, and future controls. Its module script loads `main.js`. |
| `src/main.js` | The JavaScript entry point. It runs the simulation clock and draws the table and ball. |
| `src/style.css` | Sizes the portrait layout and the Canvas element on the page. It doesn't draw pixels into the Canvas. |
| `package.json` and `package-lock.json` | Declare the Vite commands and pin the dependency tree for `npm ci`. |

See the [build and course plan](docs/build-plan.md). The [Lesson 2 notes](docs/lessons/02-animation-and-time.md) explain the animation loop. Gravity and collisions are next.
