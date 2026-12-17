# Manito (manito)

[한국어](README.md) | **English**

A self-hosted web app for running a *manito* (Secret Santa–style) game with a group of 5–10 people over several days. It doesn't stop at the draw: throughout the event, recipients post what they noticed, everyone follows along in a shared feed, and on the last day the group reveals the results together on one screen.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**[Try the demo →](https://manito.pabloair.com/dev)** Jump into sample events at every stage without a PIN and switch between participants. The samples are recreated once a day.

> **Note:** The UI and the in-app user guide are in Korean only, and the time zone is fixed to Asia/Seoul. This page is a short English summary; the [Korean README](README.md) is the full reference.

## Features

- **Secret assignment** — At the start time, the server links everyone into a single random cycle (A→B→C→…→A). Each person sees only their own target; not even the organizer can see the assignments.
- **Records by recipients** — Recipients post notes like "Someone left coffee on my desk." Posts appear in everyone's feed and can get emoji reactions and anonymous comments (names are revealed after the presentation).
- **Secret confirmation** — Only the poster's manito sees a private "That was me / Not me" button. The answer stays hidden from everyone, including the poster, until the reveal.
- **Secret deeds** — Privately log a kindness for your assigned person or another participant. Each category earns five points per day. The stories are revealed by recipient at the end.
- **Automatic missions** — 60 built-in missions, delivered at a set time on the weekdays the organizer picks, and doable only on the day they arrive (the organizer can unlock past missions in settings). In daily mode each person picks one of three. The organizer can edit the list before the start.
- **Points and group temperature** — Live numbers that only move with activity unrelated to the assignments, so they never give away who is whose manito.
- **Notifications** — Web Push for missions, new records, comments, closing and the presentation (when VAPID keys are set). Notification text never includes names.
- **Reveal and awards** — The big-screen reveal pairs guesses with stories, maps the connections, and shows how the scores add up. The three awards recognize noticing your manito's actions, caring for the most people beyond your assignment, and completing missions.
- **Demo mode** — With `DEMO_MODE=1`, anyone can try sample events without touching real ones.

There is no sign-up: people join through an invite link with a name and a 4-digit PIN. The UI is designed for phones (the presentation screen is designed for large screens).

## Tech stack

Next.js 16 (App Router, Server Actions), React 19, Tailwind CSS 4, PostgreSQL 16 with Drizzle ORM, Web Push, Vitest with PGlite for tests, and Docker Compose for deployment.

## Quick start

You only need Node.js 24 and Yarn 1.x — no Docker or PostgreSQL.

```bash
git clone https://github.com/park-gwimong/manito.git
cd manito
yarn install
yarn dev
```

Open http://localhost:3000/dev. Without `DATABASE_URL`, the dev server uses an embedded database (PGlite) in `.local/pgdata` and seeds four sample events, one per stage. From `/dev` you can sign in as any sample participant without a PIN.

```bash
yarn test
yarn lint
yarn build && yarn tsc --noEmit
```

## Deployment

One Linux server with Docker and a domain is enough. The app **must be served over HTTPS**, because session cookies are `secure` in production.

```bash
git clone https://github.com/park-gwimong/manito.git && cd manito
cp .env.example .env    # set SESSION_SECRET, POSTGRES_PASSWORD and ADMIN_PASSWORD to new random values
docker compose up -d --build
```

The app applies database migrations on startup and listens only on `127.0.0.1:3000`; put a reverse proxy such as Caddy in front of it. See the [Korean README](README.md#배포) for environment variables, updates, backups and the optional GitHub Actions deploy workflow.

> **The repository was renamed from `manito-web` to `manito`.** On a server cloned under the old name, run `git remote set-url origin https://github.com/park-gwimong/manito.git`, but **do not rename the server's `manito-web` folder**: Compose names the database volume after the folder (`manito-web_pgdata`), so a new folder name starts an empty database. If you must rename it, add `COMPOSE_PROJECT_NAME=manito-web` to `.env`.

## Contributing and security

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md) (Korean). Discussion in English is fine. The most important rule: **assignments and confirmations must never leak before the reveal** — not through the UI, response data, error messages, or the timing of score changes.

Please report vulnerabilities privately through [GitHub private vulnerability reporting](https://github.com/park-gwimong/manito/security/advisories/new), not in public issues. See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
