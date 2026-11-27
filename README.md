# Coy Discover

A discovery and mutual-matching app built with React, Vite, JavaScript, plain CSS, Motion for React, Express, and SQLite. The app opens on Discover; Home is intentionally blank. All 32 profiles are fictional adults, and portraits and fonts are bundled locally.

## Run from a fresh clone

Requires **Node.js 22.13 or newer** and npm. SQLite uses Node's built-in `node:sqlite`; no database service, API key, or native compiler is needed. Node 22 may print an experimental SQLite warning. Run the following commands from the repository root:

```sh
npm ci
npm run seed
npm run dev
```

Run `npm run dev` **once**: it starts both Vite and Express together. Open **http://127.0.0.1:5173**. Vite proxies the three API routes to Express on port 3001. `npm run seed` is optional because startup seeds automatically. Seeding is safe to repeat and preserves decisions.

To build and run the production app:

```sh
npm run build
npm start
```

Open **http://127.0.0.1:3001**. Express serves the built interface and API together. Stop the running servers with Ctrl+C.

Run the test suite, or start it in watch mode:

```sh
npm test
npm run test:watch
```

Tests use isolated in-memory databases and a temporary database for restart checks. They never change the demo user's progress. The lockfile records exact dependency versions.

## Try the app

- Drag a portrait right to like, left to pass, or use the visible buttons. A short drag returns the card without saving. Buttons and gestures call the same decision function.
- A confirmed mutual like opens the match celebration. Matches contains every reciprocal like, while the feed reveals no incoming likes.
- Refresh or restart Express: saved decisions and matches remain. After all profiles have received a decision, the feed shows an empty state.
- If a network failure leaves a decision unresolved, retry the same decision. The pending action is retained locally and retried after refresh; the celebration waits for server confirmation. If another tab has already decided that profile, the app refreshes the feed and matches from the server so discovery can continue.
- The native match dialog supports Escape, keeps keyboard focus inside, and returns focus on dismissal. Reduced motion follows the device preference. Vertical scrolling remains available while horizontal swipes are enabled.

The interface uses a short heading reveal and drawn underline, sliding tab indicators, a card stack that reacts directly to your drag, staggered interest chips, and brief confirmation feedback. Confirmed matches bring the avatars together with a one-time heart and spark burst. Animations do not delay the controls; decorative effects stop after the transition and respect reduced-motion preferences.

## Matching and privacy

The server owns the demo identity (`DEMO_USER_ID = 1`). Clients cannot choose a sender. SQLite stores `(sender_id, recipient_id, decision)` with a primary key on the ordered pair. Matching is a query over reciprocal `like` rows, rather than a separate match table that could become inconsistent.

Saving and checking a match happen in one transaction. Repeating the same decision returns the same result without another row, including when the first response was lost. A conflicting second decision returns HTTP 409 and preserves the original. The client treats that conflict as an already-decided profile, clears the pending record for that action, and reloads the feed and matches. Network failures retain the pending decision for a safe retry.

| Endpoint       | Request                                 | Response                                                                                                           |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `GET /feed`    | None                                    | `{ "profiles": [...] }` containing only never-swiped profiles                                                      |
| `POST /swipe`  | `{ "targetId": 2, "decision": "like" }` | `{ "matched": true, "profile": { ... } }` for a confirmed match; otherwise `{ "matched": false, "profile": null }` |
| `GET /matches` | None                                    | `{ "matches": [...] }` containing only reciprocal likes                                                            |

Public profile fields are exactly `id`, `name`, `age`, `bio`, `location`, `interests`, and `photo`. The feed has a fixed ID order independent of incoming likes. A pass returns the same response whether the other person liked the demo user or not. All API responses disable caching. Incoming-like fixtures live only in server code and SQLite, outside Vite's public assets and browser bundle.

The database lives at `server/data/coy.sqlite`, outside the static build and excluded from Git. Startup uses `INSERT OR IGNORE` so it does not reset progress. For a separate, fresh demo without changing the existing database, choose another path before starting. In PowerShell:

```powershell
$env:COY_DB_PATH = './server/data/another-demo.sqlite'
npm start
```

`PORT` and `HOST` are also optional server environment variables. Defaults bind to `127.0.0.1:3001`. `server/.env.example` documents defaults; the app does not automatically load `.env` files. Production hosting requires a Node server and writable disk. This is a single-user local assignment demo; authentication and messaging are outside its scope.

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

The Vitest and Supertest suite covers one-sided and mutual likes, passes with incoming likes, exact public response fields, feed order independent of likes, duplicates, conflicting retries, rapid submissions, invalid input, database constraints, every mutual match, feed exhaustion, idempotent seeding, and persistence after closing and reopening the database. Client recovery tests cover lost responses, safe pending retries, and conflicting decisions from two tabs. Tests use disposable databases to protect saved progress.

GitHub Actions runs a clean install, the tests, and the production build on pushes and pull requests. Database files, dependencies, build output, and caches are excluded from Git.

## Part A — proposals for Coy

These are proposals for the real Coy app; they are not features implemented in Discover.

1. **Private event links.** I would let people at an 18+ college event join through an expiring link and privately pick someone they met. Only mutual picks would be revealed, and the organizer would never see individual choices. This would help people reconnect when they did not exchange contact details, while keeping each person's choices private.

2. **A 60-second correction window.** I would give users 60 seconds to edit or cancel a mistyped number or email before Coy contacts the recipient. Both the notification and the match check would wait until the window closes. That would let someone fix a mistake without contacting the wrong person or learning anyone's decision before the correction is final.
