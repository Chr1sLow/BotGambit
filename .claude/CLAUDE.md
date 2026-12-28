# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

BotGambit is a site where a signed-in user uploads UCI chess engines (Windows `.exe` or Linux programs), plays two of them against each other, watches live and replays later. One person uses it locally today; it may go public later.

All source is TypeScript. Do not add `.js` files.

## Commands

First time: copy `.env.example` to `.env` and set the secrets.

```sh
docker compose up              # everything, at http://localhost:5173, with live reload
docker compose up --build      # after changing runner/package.json, runner/Dockerfile or runner/build/

npm install                    # on the host, needed for the commands below
npm test                       # all tests except the sandbox ones
npm run test:client            # or test:server, test:runner
npx vitest run --project server server/src/routes/matches.test.ts -t "cancels a running match"   # one test
npm run typecheck
npm run lint
npm run build                  # production build of the client
npm run db:generate            # after editing server/src/db/schema.ts; the server applies migrations when it starts

npm run test:sandbox                               # engine isolation, inside the real runner image
npm run test:sandbox -- path/to/stockfish.exe      # also plays a move with that Windows engine
```

- Server tests need the database running (`docker compose up -d db`). They wipe `botgambit_test`, never the real database.
- `test:sandbox` needs `sh`, so on Windows run it from Git Bash. The sandbox tests are skipped in `npm test`. Run them after any change to `sandbox.ts`, `runner/Dockerfile`, `patchWine.ts` or the runner's limits in `docker-compose.yml`, with a recent Windows Stockfish if Wine is involved.

## Architecture

npm workspaces: `client` (React, Vite, SCSS modules), `server` (Fastify, Drizzle, PostgreSQL), `runner` (Fastify, chess.js, Wine) and `shared` (types and limits, imported as `@botgambit/shared`).

```
browser -> client (Vite, proxies /api) -> server -> db
                                            |
                                            +-----> runner -> engine processes
```

**The runner executes strangers' programs, so treat its container as hostile.** It never gets the project folder, `.env`, the database's network or internet access. Only the server can reach it, over the internal `engines` network, with `RUNNER_TOKEN`. Keep it that way when editing `docker-compose.yml`.

**How a match runs**
1. `POST /api/matches` adds a `queued` row and wakes `MatchQueue` (`server/src/matches/matchQueue.ts`). The `matches` table is the queue. Matches run one at a time, so thinking time is fair.
2. The queue sends both engine files to the runner's `POST /matches`, which answers with a stream of JSON lines: what the engine to move is thinking, its move, and at the end a result. Hanging up is how a match is cancelled.
3. `runner/src/playGame.ts` referees. An engine that crashes, runs out of time or plays an illegal move loses. `ThinkingReporter` reads the engines' `info` lines, reports at most every 100 ms, and gives each move its 3 deepest rows (`Move.thinking`).
4. The queue saves each move and publishes it through `MatchEvents` to `GET /api/matches/:id/events` (server-sent events). Live thinking is published but never saved. The client writes all of it into its TanStack Query cache (`client/src/api/useMatchEvents.ts`), with live thinking in its own entry so the board does not redraw for it.

Status changes always name the status they expect (`where status = 'running'`). That is what stops a cancelled match being overwritten by a game that is still winding down.

**How an engine is isolated** (`runner/src/sandbox.ts`): each slot (`white`, `black`, `check`) has its own system user and a private folder in memory. Everything that user runs is killed and deleted afterwards. The container is read-only, and only the runner process itself has any capabilities. The user ids are repeated in `runner/Dockerfile`, and the limits in `docker/test-sandbox.sh` must match `docker-compose.yml`.

**Wine:** the image has a ready-made Windows folder at `/opt/wine-template`, and each launch gets a fresh folder of links to it. `runner/build/patchWine.ts` replaces one unimplemented Wine function, because Stockfish 18 and later crash without it. `/tmp` has to stay large: Wine keeps shared memory there, and recent Stockfish versions use about 140 MB each.

**Data:** engine files are in `engine_files`, apart from `engines`, so listing engines never loads them. Matches copy the engine names, so they survive an engine being deleted.

## Conventions

- Every query on user data filters by `request.user.id`. Someone else's row is a 404, and each such route has a second-user test.
- Changes are refused unless `Origin` equals `APP_ORIGIN`, so scripts calling the API must send it.
- Every component has its own folder: `Name/Name.tsx`, `Name.module.scss`. `client/src/structure.test.ts` enforces this. Features import from `components/`, `api/` and `lib/`, never from another feature.
- Colours are CSS variables in `client/src/styles/tokens.scss`. The theme is two greens: dark for surfaces, lighter for whatever is chosen or current. White is for text and the one main button on a screen. `client/DESIGN.md` has the rest.
- Server tests use a real database and a fake runner (`server/src/test/`). Client tests render the whole site against `client/src/test/fakeApi.ts`.

## Before going public

Not done yet: stronger isolation than a shared container (such as gVisor or a machine per match), limits on engines and matches per user, a sign-up rate limit, password reset, production images for the client and server (Compose runs development servers), and HTTPS.
