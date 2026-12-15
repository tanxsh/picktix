# PickTix

PickTix is an event booking platform. Attendees pick their own seats on a
visual seat map with tiered pricing (VIP, Premium, Standard), pay with a demo
payment step, and receive a booking code they can use later to view, change or
cancel the booking. Organizers create events from three preset seating plans
(Theatre, Arena, Concert hall) and set the price of each tier.

Built for ISBA 2438, AI Assisted Software Development, using the Viber Coding
Agent.

> **No logins and no real payments.** The `/organizer` pages are open to anyone,
> and the payment step always succeeds without taking any card details. This is
> a demo, not a production ticketing system.

## Intended users and use cases

| User | What they do |
|---|---|
| **Attendee** | Browse events, choose seats on a map, pay (demo), keep the booking code, later look the booking up, move to different seats or cancel it. |
| **Organizer** | Create an event from a seating plan, set tier prices, edit event details and prices, see seats sold per tier, delete an event that has no bookings. |

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- Route handlers under `src/app/api` expose the API. The UI only reaches the database through these endpoints.
- Prisma 7 ORM with PostgreSQL 17
- Docker Compose (app + database, data kept in a named volume)
- Vitest unit tests, ESLint
- Git and GitHub

## Run it (Docker)

Requires Docker Desktop (or Docker Engine with Compose).

```bash
cp .env.example .env
docker compose up --build -d
docker compose exec app npx prisma db seed
```

- Database migrations run automatically when the app container starts.
- The seed command is safe to run again; it skips data that already exists.

Local URLs:

| URL | What |
|---|---|
| http://localhost:3000 | Home page |
| http://localhost:3000/events | Event list for attendees |
| http://localhost:3000/booking | Look up a booking by code |
| http://localhost:3000/organizer | Organizer dashboard |
| localhost:5432 | PostgreSQL (bound to localhost only) |

Stop with `docker compose down`. Data stays in the `db_data` volume. Use
`docker compose down -v` to wipe it and start fresh.

## Environment variables

Copy `.env.example` to `.env`. The values below are safe local examples, not
real credentials. `.env` is git-ignored.

| Variable | Example | Purpose |
|---|---|---|
| `POSTGRES_USER` | `picktix_app` | Database user |
| `POSTGRES_PASSWORD` | `picktix_dev_password` | Database password (local development only) |
| `POSTGRES_DB` | `picktix` | Database name |
| `POSTGRES_PORT` | `5432` | Port published on localhost |
| `DATABASE_URL` | `postgresql://picktix_app:picktix_dev_password@localhost:5432/picktix` | Connection string when running on the host. Inside Compose the app builds its own URL pointing at the `db` service. |

## Migrations and seed data

- Schema: `prisma/schema.prisma`. Migration: `prisma/migrations/20261215054328_init`.
- Apply migrations manually: `docker compose exec app npx prisma migrate deploy`
- Seed: `docker compose exec app npx prisma db seed`

The seed creates three events, one per seating plan, plus 15 sample bookings
(30 sold seats) so the seat maps and dashboard have data right away:

| Event | Plan | Seats |
|---|---|---|
| The Annual Spring Musical | Theatre | 160 |
| An Evening of Jazz | Concert hall | 208 |
| Champions Cup Finals | Arena | 308 |

### Local development with hot reload

```bash
docker compose up -d db
npm install
npx prisma generate     # required after npm install on the host
npx prisma migrate deploy
npm run dev
npx prisma db seed
```

## Workflows to reproduce

### Workflow 1: attendee books seats (uses Event, SeatTier, Seat and Booking)

1. Open http://localhost:3000/events and choose an event.
2. Click one or more seats on the map. The side panel shows each seat's tier and price and a running total.
3. Enter a name and email and click **Pay**. The demo payment always succeeds.
4. The confirmation page shows the booking code (format `PT-XXXXXXXX`), the event, each seat with its tier and price, and the total.
5. Go back to the event. The booked seats now show as taken.

If someone else took a seat first, the API answers 409 and the map refreshes
with those seats marked taken. Nothing is saved from a failed attempt.

### Workflow 2: manage an existing booking

1. Open http://localhost:3000/booking and enter the code from workflow 1 (not case sensitive).
2. Choose **Change seats**, pick a different set of seats and save. Your own seats start selected and the total is recalculated on the server.
3. Choose **Cancel booking**. The booking is deleted and its seats become available again.

### Workflow 3: organizer manages events

1. Open http://localhost:3000/organizer and click **Create event**.
2. Enter a title and venue, a future date, choose a seating plan and set the three tier prices.
3. The event appears in the dashboard with seats sold per tier and can be booked straight away.
4. Use **Edit event** to change title, venue, date and prices. Deleting an event is refused with a clear message while any of its seats are booked.

## API

All endpoints return JSON. Prices are integers in cents, and totals are always
computed on the server from the tier prices.

| Method and path | Purpose | Success | Errors |
|---|---|---|---|
| `GET /api/events` | List events with seats sold per tier | 200 | 500 |
| `POST /api/events` | Create an event with its tiers and seats | 201 | 400 |
| `GET /api/events/:id` | Get one event | 200 | 404 |
| `PATCH /api/events/:id` | Update title, venue, date, tier prices | 200 | 400, 404 |
| `DELETE /api/events/:id` | Delete an event | 200 | 404, 409 if seats are booked |
| `GET /api/events/:id/seats` | Seat map with tier, price and taken state | 200 | 404 |
| `POST /api/events/:id/bookings` | Book seats (demo payment) | 201 | 400, 404, 409 if a seat was just taken |
| `GET /api/bookings/:code` | Get a booking with its seats | 200 | 404 |
| `PATCH /api/bookings/:code` | Replace the booking's seats | 200 | 400, 404, 409 |
| `DELETE /api/bookings/:code` | Cancel a booking and release its seats | 200 | 404 |

Validation and errors: invalid input returns `400` with per-field messages
(missing or malformed name and email, event date not in the future, negative or
non-whole prices, unknown seat IDs). Unknown events or booking codes return
`404`. Seats are claimed inside one database transaction, so two people can
never book the same seat, and a failed booking changes nothing.

## System architecture

```mermaid
flowchart LR
    subgraph Browser
        UI["React UI<br/>Next.js pages and client components"]
    end
    subgraph App["app container (Next.js, port 3000)"]
        API["API route handlers<br/>src/app/api"]
        REQ["Request handlers<br/>status codes and logging"]
        VAL["Validators<br/>input checks"]
        STORE["Stores and services<br/>Prisma queries and transactions"]
        PRISMA["Prisma Client"]
    end
    subgraph DB["db container (PostgreSQL 17)"]
        PG[("picktix database")]
    end
    VOL[("db_data Docker volume")]

    UI -- "fetch JSON" --> API
    API --> REQ --> VAL
    REQ --> STORE --> PRISMA -- "SQL" --> PG
    PG --- VOL
```

A request flows like this: the browser calls an API route, the thin route
passes it to a request handler, the validator rejects bad input with a 400, the
store runs the Prisma queries (bookings use one transaction), and the handler
returns JSON and logs `METHOD path status`. Database files live in the
`db_data` volume, so data survives container restarts.

Pages (`src/app`): home, `/events`, `/events/[id]` (seat map and checkout),
`/booking`, `/booking/[code]` (ticket), `/booking/[code]/change`, `/organizer`,
`/organizer/new`, `/organizer/[id]/edit`, plus not-found and error pages.

## Data model (ER diagram)

```mermaid
erDiagram
    Event ||--o{ SeatTier : "has"
    SeatTier ||--o{ Seat : "contains"
    Booking |o--o{ Seat : "reserves"

    Event {
        uuid id PK
        string title
        string venue
        datetime date
        enum seatingPlan "THEATRE, ARENA, CONCERT_HALL"
        datetime createdAt
    }
    SeatTier {
        uuid id PK
        string name "VIP, Premium, Standard"
        int priceCents
        uuid eventId FK
    }
    Seat {
        uuid id PK
        string rowLabel
        int number
        uuid tierId FK
        uuid bookingId FK "null while available"
    }
    Booking {
        uuid id PK
        string code UK "PT-XXXXXXXX"
        string name
        string email
        int totalCents
        string paymentRef
        datetime createdAt
    }
```

- An event has three tiers (unique per event by name), and each tier owns its seats.
- A seat is available while `bookingId` is empty. Cancelling a booking clears it; deleting an event cascades to its tiers and seats.
- A seat's price comes from its tier, so changing a tier price changes the price of every seat in it.
- Unique constraints: `Booking.code`, `(eventId, name)` on tiers and `(tierId, rowLabel, number)` on seats.

## Common commands

```bash
npm test                     # Vitest unit tests
npm run lint                 # ESLint
npx tsc --noEmit             # type check
docker compose logs -f app   # request log: METHOD path status
```

## Project layout

```
prisma/               schema, migration, seed
src/app/              pages and API routes
src/components/       attendee, organizer and shared UI components
src/lib/              validators, stores, request handlers, seating plans
Dockerfile, compose.yaml, .env.example
```

## License

MIT, see `LICENSE`.
