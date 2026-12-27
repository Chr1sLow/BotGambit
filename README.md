# BotGambit

Battle two chess engines against each other and watch them play.

BotGambit is a website where you upload your own chess engines, play them against each other, watch the game live and replay it later.

## What you can do

- Upload any 64-bit UCI chess engine, as a Windows `.exe` or a Linux program, up to 150 MB.
- Pick an engine for each side and how long they may think per move.
- Watch the moves as they are played.
- Step through any finished match again, move by move.

## Run it

You need [Docker](https://www.docker.com/).

1. Copy `.env.example` to `.env`.
2. In `.env`, change `POSTGRES_PASSWORD` and `RUNNER_TOKEN` to your own values. Use the same password inside `TEST_DATABASE_URL`.
3. Start everything:

   ```sh
   docker compose up
   ```

4. Open http://localhost:5173 and create an account.

## How it is built

Everything is written in TypeScript.

| Folder | What it is |
| --- | --- |
| `client` | The website, in React |
| `server` | The API and match queue, with Fastify and PostgreSQL |
| `runner` | Runs the engines and referees the games, apart from everything else |
| `shared` | Types used by all three |

Uploaded engines are other people's programs, so the runner has no access to the internet, the database or the project's files.

## Development

This needs Node.js 22.18 or later.

```sh
npm install
docker compose up -d db   # the server tests need the database
npm test
npm run typecheck
npm run lint
```

## Status

BotGambit is made for use on your own computer. It is not ready to be put on the public internet yet.

## License

See [LICENSE](LICENSE).
