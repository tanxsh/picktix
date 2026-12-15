# PickTix

Event booking platform built for ISBA 2438. Attendees pick seats on a visual
seat map, pay with a dummy payment step, and receive a booking code.
Organizers create events from preset seating plans (Theatre, Arena, Concert
hall) and set tier prices. No logins, no real payments.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Prisma + PostgreSQL
- Docker Compose for local infrastructure

The UI only reaches the database through API endpoints.

## Run it

```bash
cp .env.example .env   # adjust if needed
docker compose up --build -d
```

The app starts on http://localhost:3000. Database migrations run automatically
when the app container starts.

## Seed the database

Seed one example event per seating plan plus a few bookings (idempotent —
safe to run again):

```bash
docker compose exec app npx prisma db seed
```

The app image ships the Prisma CLI, tsx, and the seed sources, so nothing is
downloaded at seed time. Run this after the first `docker compose up --build -d`.

For local development with hot reload:

```bash
docker compose up -d db
npm install
npx prisma generate   # required after npm install/npm ci on the host
npm run dev
npx prisma db seed    # seeds the database on localhost:5432
```

## Common commands

```bash
npm run lint          # eslint
npm test              # vitest unit tests
npx tsc --noEmit      # typecheck
```

## Project status

- [x] Foundation: app skeleton, Docker setup, Prisma schema, initial migration
- [x] Seating plan presets, event creation service, seed data
- [x] Organizer screens (create events, set tier prices) and API endpoints
- [ ] Attendee flow (seat map, dummy checkout, booking code)

> Note: there are no logins — the organizer page at `/organizer` is open to
> anyone.
