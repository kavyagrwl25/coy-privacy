# Coy Discover

A small discovery app built with React, Vite, JavaScript, plain CSS, Motion for React, Express, and SQLite. Opens on Discover; Home is intentionally blank. All 32 demo profiles are fictional adults. Portraits and fonts are bundled locally.

## Run from a fresh clone

Requires **Node.js 22.13 or newer** and npm. SQLite uses Node's built-in `node:sqlite`; no database service, API key, or native compiler is needed. Node 22 may print an experimental SQLite warning.

```sh
npm ci
npm run seed
npm run dev
```

Open **http://127.0.0.1:5173**. Vite proxies the three API routes to Express on port 3001. `npm run seed` is optional: startup seeds automatically. Seeding is safe to repeat and preserves decisions.

For the production build:

```sh
npm run build
npm start
```

Open **http://127.0.0.1:3001**. Express serves the built interface and API together. Stop either server with Ctrl+C.

```sh
npm test
npm run test:watch
```

Tests use isolated in-memory databases and a temporary database for restart checks. They never change the demo user's progress. The lockfile records exact dependency versions.

## Try the app

- Drag a portrait right to like, left to pass, or use the visible buttons. A short drag returns the card without saving. Buttons and gestures call the same decision function.
- For a quick match on fresh data, pass or like the first profile, then like Arjun, the second profile. Matches contains every reciprocal like. The feed itself reveals no incoming likes.
- Refresh or restart Express: saved decisions and matches remain. After all profiles have received a decision, the feed shows an empty state.
- If saving fails, retry the same decision. Navigation stays disabled while that decision is unresolved. A pending decision is also retained locally and retried after refresh; the celebration waits for server confirmation.
- The native match dialog supports Escape, keeps keyboard focus inside, and returns focus on dismissal. Reduced motion follows the device preference. Vertical scrolling remains available while horizontal swipes are enabled.

The interface uses a short heading reveal and drawn underline, sliding tab indicators, a card stack that reacts directly to your drag, staggered interest chips, and brief confirmation feedback. Confirmed matches bring the avatars together with a one-time heart and spark burst. Animations do not delay the controls; decorative effects stop after the transition and respect reduced-motion preferences.

## Matching and privacy

The server owns the demo identity (`DEMO_USER_ID = 1`). Clients cannot choose a sender. SQLite stores `(sender_id, recipient_id, decision)` with a primary key on the ordered pair. Matching is a query over reciprocal `like` rows, rather than a separate match table that could become inconsistent.

Saving and checking a match happen in one transaction. Repeating the same decision returns the same result without another row, including when the first response was lost. A conflicting second decision returns HTTP 409 and preserves the original.

| Endpoint       | Request                                 | Response                                                                                                           |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `GET /feed`    | None                                    | `{ "profiles": [...] }` containing only never-swiped profiles                                                      |
| `POST /swipe`  | `{ "targetId": 3, "decision": "like" }` | `{ "matched": true, "profile": { ... } }` for a confirmed match; otherwise `{ "matched": false, "profile": null }` |
| `GET /matches` | None                                    | `{ "matches": [...] }` containing only reciprocal likes                                                            |

Public profile fields are exactly `id`, `name`, `age`, `bio`, `location`, `interests`, and `photo`. The feed has a fixed ID order independent of incoming likes. A pass returns the same response whether the other person liked the demo user or not. All API responses disable caching. Incoming-like fixtures live only in server code and SQLite, outside Vite's public assets and browser bundle.

The database lives at `server/data/coy.sqlite`, outside the static build and excluded from Git. Startup uses `INSERT OR IGNORE` so it does not reset progress. For a separate, fresh demo without changing the existing database, choose another path before starting. In PowerShell:

```powershell
$env:COY_DB_PATH = './server/data/another-demo.sqlite'
npm start
```

`PORT` and `HOST` are also optional server environment variables. Defaults bind to `127.0.0.1:3001`. `server/.env.example` documents defaults; the app does not automatically load `.env` files. This is a single-user local assignment demo; authentication and messaging are outside its scope.

## Code map

- `client/src/App.jsx`: feed, matches, navigation, confirmed outcomes, and refresh recovery.
- `client/src/components/`: portrait gestures, buttons, match celebration, and empty states.
- `client/src/api.js`: API calls and pending-decision recovery.
- `client/src/styles.css`: responsive layout and shared design tokens.
- `client/public/`: local portraits, fonts, and their licenses.
- `client/index.html` and `client/vite.config.js`: frontend entry and build configuration.
- `client/tests/`: client recovery integration tests.
- `server/app.js`: the three endpoints, validation, matching, and static serving.
- `server/database.js`: schema, persistence, public-field mapping, and safe seeding.
- `server/profiles.js`: fictional profiles; `server/seed.js`: seed command.
- `server/tests/`: Vitest and Supertest API integration tests.
- `server/vitest.config.js`: shared test runner configuration for both test folders.

Run all commands above from the repository root. The root `package.json` and lockfile share installation and scripts across the client and server. Frontend builds are generated in `client/dist/`; development servers are launched together by `server/dev.js`.

Portrait sources and licensing are in [client/public/portraits/README.md](client/public/portraits/README.md); font licenses are in [client/public/fonts/README.md](client/public/fonts/README.md).

## Verification

`npm test` covers one-sided and mutual likes, passes with incoming likes, exact public response fields, feed order independent of likes, duplicates, conflicting retries, rapid submissions, invalid input, database constraints, every mutual match, feed exhaustion, idempotent seeding, and persistence after closing and reopening the database. It also covers client recovery when a response is lost after a successful save.

The production build and live HTTP checks for the app, API, local portrait, and font assets pass. Automated browser testing was unavailable: the browser host could not connect, and Windows Computer Use could not reliably determine Chrome's current URL. Desktop and phone visual/gesture verification remain manual; no browser success is claimed.

Before submitting, check a narrow phone viewport and desktop: short drag, full swipe, button action, match dismissal, Matches, refresh, blank Home, and natural scrolling on a short screen. For a save-retry check, temporarily stop Express, make a decision, restart it, and retry the same decision.

## Part A — personal Coy walkthrough

Fill this in after personally using Coy. No walkthrough notes were supplied, so these entries are intentionally unfinished.

| Flow               | My observation                                                             |
| ------------------ | -------------------------------------------------------------------------- |
| Phone OTP          | **TODO:** Record requesting the OTP, verification, and any friction.       |
| Adding a crush     | **TODO:** Record the steps, required details, and result.                  |
| Email verification | **TODO:** Record the verification email and completion experience.         |
| Invite link        | **TODO:** Record finding, sharing, and opening the invite link.            |
| Extra-slots screen | **TODO:** Record how it appears and how clearly the choices are explained. |

1. **Feature suggestion 1 — TODO after using Coy.** Observed problem: [fill in]. Proposed improvement: [fill in]. Why it is needed: [fill in the user impact].
2. **Feature suggestion 2 — TODO after using Coy.** Observed problem: [fill in]. Proposed improvement: [fill in]. Why it is needed: [fill in the user impact].

These two suggestions are write-up entries only, not extra app features.

## GitHub submission

Submission repository: [kavyagrwl25/coy-privacy](https://github.com/kavyagrwl25/coy-privacy).

Include the source, `package-lock.json`, local assets, tests, and this README. Exclude `node_modules`, `dist`, caches, and SQLite files (covered by `.gitignore`). GitHub Actions runs installation, tests, and the build. This app requires a Node server and writable disk; GitHub Pages alone cannot run the Express/SQLite backend.
