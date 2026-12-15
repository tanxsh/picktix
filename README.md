# Portfolio — ISBA2438

A personal portfolio built with Next.js (App Router), TypeScript, and Tailwind CSS,
backed by PostgreSQL through Prisma and run locally with Docker Compose.

## Getting started

Prerequisites: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
(includes Compose) and Git. Ports **3000** (the app) and **5432** (PostgreSQL,
published on `127.0.0.1`) must be free.

From a fresh checkout:

```bash
git clone https://github.com/tanxsh/portfolio-website.git
cd portfolio-website
cp .env.example .env
docker compose up --build -d
docker compose exec app npx prisma db seed
```

Then open http://localhost:3000 in your browser.

Notes:

- The first `docker compose up --build -d` builds the app image (this takes a
  few minutes) and starts two services: `db` (PostgreSQL 17) and `app`
  (Next.js). The app container runs `npx prisma migrate deploy`
  automatically every time it starts, so the schema is created without any
  manual step.
- The projects appear only after the seeding step — until `prisma db seed`
  has run, `/projects` and `/admin/projects` are empty.

### Running `npm run dev` against the compose database

You can also develop outside Docker while the database runs in Compose:

```bash
docker compose up -d db
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

`npm run dev` reads `DATABASE_URL` from `.env`, which points at
`localhost:5432` — the published port of the compose `db` service.

## Environment variables

All values below are the examples from `.env.example`. They are **local
development values only** — do not reuse them anywhere public.

| Variable            | Example value                                                              | What it is for                                                                       |
| ------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `POSTGRES_USER`     | `portfolio_app`                                                            | PostgreSQL user created by the `db` container; the app connects as this user.        |
| `POSTGRES_PASSWORD` | `portfolio_dev_password`                                                   | Password for that user.                                                              |
| `POSTGRES_DB`       | `portfolio`                                                                | Database created on first start.                                                     |
| `POSTGRES_PORT`     | `5432`                                                                     | Host port the database is published on (bound to `127.0.0.1` in `compose.yaml`).     |
| `DATABASE_URL`      | `postgresql://portfolio_app:portfolio_dev_password@localhost:5432/portfolio` | Connection string used by Prisma (migrations, seed and `npm run dev`) on your host. |

`DATABASE_URL` uses **two different hosts**: on your host (seed, `npm run dev`,
the Prisma CLI) it must say `localhost`, while inside the compose network the
`app` service gets its own `DATABASE_URL` with `db` as the host
(see `compose.yaml`) — the `.env` file is not copied into the image.

## Local URLs

| URL                                                                 | What it is                                                     |
| ------------------------------------------------------------------- | -------------------------------------------------------------- |
| http://localhost:3000                                               | The app                                                        |
| http://localhost:3000/projects/multi-agent-rag-research-assistant   | Example project page with the Project Chat section             |
| http://localhost:3000/admin                                         | Admin hub linking to the four admin pages                      |
| `localhost:5432` (PostgreSQL)                                       | The database; e.g. `docker compose exec db psql -U portfolio_app -d portfolio` |

## Scripts

| Command           | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Dev server at http://localhost:3000           |
| `npm run build`   | Production build (also runs TypeScript check) |
| `npm run start`   | Serve the production build                    |
| `npm run lint`    | ESLint                                        |
| `npm test`        | Unit tests (Vitest)                           |

## Pages

| Route                          | What it shows                          |
| ------------------------------ | -------------------------------------- |
| `/`                            | Landing page                           |
| `/about-me`                    | Bio, skills, education                 |
| `/projects`                    | Project cards, read from PostgreSQL at request time through `src/lib/projectStore.ts` |
| `/projects/[slug]`             | Project detail with Project Chat (unknown slugs get a friendly `not-found.tsx`) |
| `/blogs`                       | Blog list, fetched client-side from `/api/blogs` |
| `/blogs/[slug]`                | Blog post detail, read at request time (unknown slugs get a friendly `not-found.tsx`) |
| `/radar`                       | Interactive Tech Radar: chart, ring guide, category filter, All items list |
| `/admin`                       | Admin hub linking to the four admin pages |
| `/admin/blogs`                 | Publish, edit and delete posts via `/api/blogs` |
| `/admin/projects`              | Publish, edit and delete projects via `/api/projects` |
| `/admin/contacts`              | Read, update and delete submissions via `/api/contact` |
| `/admin/radar`                 | Publish, edit and delete radar items via `/api/radar` |
| `/contact-me`                  | Contact form posting to `/api/contact` |

## API

All endpoints are JSON in and JSON out. Every handler logs `METHOD path status`
(for example `POST /api/blogs 201`) to the server console.

| Endpoint                  | Methods        | Status codes |
| ------------------------- | -------------- | ------------ |
| `/api/contact`            | `GET`, `POST`  | `200`, `201`, `400`, `500` |
| `/api/blogs`              | `GET`, `POST`  | `200`, `201`, `400`, `500` |
| `/api/projects`           | `GET`, `POST`  | `200`, `201`, `400`, `500` |
| `/api/radar`              | `GET`, `POST`  | `200`, `201`, `400`, `500` |
| `/api/contact/[id]`       | `GET`, `PUT`, `DELETE` | `200`, `400`, `404`, `500` |
| `/api/blogs/[id]`         | `GET`, `PUT`, `DELETE` | `200`, `400`, `404`, `500` |
| `/api/projects/[id]`      | `GET`, `PUT`, `DELETE` | `200`, `400`, `404`, `500` |
| `/api/radar/[id]`         | `GET`, `PUT`, `DELETE` | `200`, `400`, `404`, `500` |
| `/api/projects/[id]/inquiries` | `GET`, `POST` | `200`, `201`, `400`, `404`, `500` |
| `/api/inquiries/[id]/replies` | `POST`     | `201`, `400`, `404`, `500` |

`400` means invalid JSON or failed validation (the body contains `{ error, errors }` with field errors), `404` an unknown id (`{ error: "… not found." }`), and `500` a storage failure. `GET` responses are never cached.

## Database

Projects, technologies, questions (inquiries) and replies are stored in
PostgreSQL through Prisma.

### Models and relations

- A **Project** is tagged with many **Technologies** (many-to-many via the
  generated join table `_ProjectTechnology`) and has many **Inquiries**.
- An **Inquiry** is a visitor's question (with a private email) that belongs
  to a Project and has many **Replies**.
- A **Reply** belongs to an Inquiry.
- Both children cascade: deleting a Project deletes its Inquiries and their
  Replies; deleting an Inquiry deletes its Replies.

```mermaid
erDiagram
    Project ||--o{ Inquiry : "has"
    Project }o--o{ Technology : "tagged with"
    Inquiry ||--o{ Reply : "has"
```

### Where things live

| What                | Path                                     |
| ------------------- | ---------------------------------------- |
| Schema              | `prisma/schema.prisma`                   |
| Migrations          | `prisma/migrations/<timestamp>_<name>/migration.sql` (currently `20261203000000_init` and `20261204000000_add_replies`, plus `migration_lock.toml`) |
| Seed                | `prisma/seed.mjs`, registered as the seed command in `prisma.config.ts` |
| Prisma client       | `src/lib/prisma.ts` (a `PrismaClient` singleton using the `@prisma/adapter-pg` driver adapter, reading `DATABASE_URL`) |

### Creating a new migration

```bash
docker compose up -d db        # the local database must be running
# edit prisma/schema.prisma
npx prisma migrate dev --name short_description
```

This creates a new SQL file under `prisma/migrations/` and applies it to the
local database. `npx prisma migrate deploy` (which the app container runs at
startup) only applies migrations that exist — it never generates new ones.

### Seeding

`prisma/seed.mjs` reads `data/projects.json` and upserts the six portfolio
projects (by slug), their technologies (by name), three example questions and
three example replies (both by fixed id). Re-running
`docker compose exec app npx prisma db seed` therefore **creates no
duplicates** — it resets the seeded rows to their original values. Questions
and replies posted through the UI get fresh ids and are left untouched.

## Project Chat workflow

How a question and a reply travel from the UI to PostgreSQL and back on
`/projects/[slug]`:

```mermaid
flowchart TD
    A["/projects/[slug]<br/>InquirySection.tsx"] -->|"GET /api/projects/[id]/inquiries"| B["inquiryRequest.ts<br/>inquiryStore.ts"]
    B --> DB[("PostgreSQL")]
    B -->|"threads: newest questions first,<br/>replies oldest first, no emails"| A
    C["AskDialog.tsx"] -->|"POST /api/projects/[id]/inquiries<br/>name, email, question"| D["inquiryRequest.ts"]
    D --> E["validateInquiry.ts"]
    E -->|"invalid: 400 + field errors,<br/>no row saved"| C
    E -->|valid| F["inquiryStore.createInquiry"]
    F --> DB
    G["ReplyDialog.tsx"] -->|"POST /api/inquiries/[id]/replies<br/>name, message"| H["replyRequest.ts"]
    H --> I["validateReply.ts"]
    I -->|"invalid: 400 + field errors,<br/>no row saved"| G
    I -->|valid| J["replyStore.createReply"]
    J --> DB
    D -->|"unknown project: 404"| C
    H -->|"unknown question: 404"| G
```

- The section (`InquirySection.tsx`) fetches the list once, renders one
  `Thread` per question, opens the shared `Dialog` pop-ups and, after a
  successful post, closes the dialog, refetches the list and shows a short
  green confirmation. There are no client-side validation rules — the forms
  render whatever field errors the API returns.
- The route files (`src/app/api/projects/[id]/inquiries/route.ts`,
  `src/app/api/inquiries/[id]/replies/route.ts`) are thin wrappers around the
  shared handlers in `src/lib/inquiryRequest.ts` and `src/lib/replyRequest.ts`.

Endpoints:

| Endpoint                        | Method | Status codes              | Body / result |
| ------------------------------- | ------ | ------------------------- | ------------- |
| `/api/projects/[id]/inquiries`  | `GET`  | `200`, `404`, `500`       | The project (`id`, `slug`, `title`, technologies) with its questions and replies; newest questions first, replies oldest first. |
| `/api/projects/[id]/inquiries`  | `POST` | `201`, `400`, `404`, `500`| `{ name, email, question }` → the created question. |
| `/api/inquiries/[id]/replies`   | `POST` | `201`, `400`, `404`, `500`| `{ name, message }` → the created reply. |

Validation rules (server-side only, values are trimmed, non-strings count as
missing):

- **Question:** name required, at most 100 characters; question required, at
  most 1000 characters; email required, no whitespace, exactly one `@`, text
  before the `@`, and a domain with a dot and no empty labels.
- **Reply:** name required, at most 100 characters; message required, at most
  1000 characters.

On `400` the API returns `{ error, errors }` and **no row is created** —
nothing is saved before validation passes. **Emails are never returned** by
any endpoint: `GET` responses contain only id, name, question and date (plus
replies and technologies), and the reply endpoint answers only with the
reply.

## Verify it

1. Open
   http://localhost:3000/projects/multi-agent-rag-research-assistant and
   scroll to **Project Chat** — you should see the seeded question with its
   two replies.
2. Click **Ask a question**, fill in Name, Email and Question, and submit.
   The dialog closes, a green "Question posted." banner appears, and your
   question is at the top of the list (newest first).
3. Click **Reply** under your question, write a short reply, and submit.
   The reply appears indented under the question (replies are shown oldest
   first, so it lands below the seeded ones).
4. Click **Ask a question** again and submit the empty form. The dialog stays
   open and shows "Name is required.", "Email is required." and "Question is
   required." under the fields — nothing is stored (reload the page to
   confirm).
5. Run `docker compose down`, then `docker compose up -d`, wait a few seconds
   and open the project page again: your question and reply are still there —
   the data lives in the `db_data` volume, not in the container.
6. **Warning:** `docker compose down -v` removes that volume and with it the
   whole database. Only re-running the seed can bring the seeded rows back.

## Architecture

### Contact form flow

What happens when someone submits the contact page:

```mermaid
flowchart TD
    A["Contact page<br/>/contact-me"] --> B["ContactForm.tsx<br/>form UI"]
    B -->|"POST name, email, message"| C["API route<br/>/api/contact"]
    C --> D["contactRequest.ts<br/>shared handler"]
    D --> E["validateContact.ts<br/>checks the rules"]
    E -->|invalid| F["400 + field errors<br/>shown under the fields"]
    E -->|valid| G["contactStore.ts<br/>saves the entry"]
    G --> H[("data/contacts.json")]
    G -->|saved| I["201 success<br/>green message"]
    G -->|write fails| J["500 error<br/>red message"]
```

| Step | File | What it does |
| ---- | ---- | ------------ |
| Pages | `src/app/contact-me/page.tsx` | Renders the form and passes the endpoint to it. |
| Form | `src/components/ContactForm.tsx` | Holds the field values, sends the POST, shows success, field errors or a failure message. It has no validation rules of its own. |
| API route | `src/app/api/contact/route.ts` | Thin wrapper that calls the shared handler. |
| Handler | `src/lib/contactRequest.ts` | Parses the request, validates, saves, and returns 400, 201 or 500. |
| Validation | `src/lib/validateContact.ts` | Trims the values and applies the name, message and email rules. |
| Storage | `src/lib/contactStore.ts` | Appends `{ id, name, email, message, submittedAt }` to `data/contacts.json`. |

### Blog flow

```mermaid
flowchart TD
    A["/admin/blogs<br/>BlogForm.tsx"] -->|"POST title, content"| B["/api/blogs"]
    B --> C["blogRequest.ts<br/>validateBlog.ts"]
    C -->|invalid| D["400 + field errors"]
    C -->|valid| E["blogStore.ts<br/>creates slug, saves post"]
    E --> F[("data/blogs.json")]
    G["/blogs<br/>BlogList.tsx"] -->|"GET"| B
    B -->|"all posts, newest first"| G
    G -->|"click a post"| H["/blogs/slug<br/>looks the post up in blogStore.ts"]
    H --> F
    H -->|"unknown slug"| I["not-found page"]
```

Notes:

- Pages live in `src/app` and use file-system routing; the shared `Navbar`
  (`src/components/Navbar.tsx`) is rendered by the root layout
  `src/app/layout.tsx`.
- Projects live in **PostgreSQL** (`Project`, `Technology`, `Inquiry` and
  `Reply` models, see [Database](#database)) and are served through
  `src/lib/projectStore.ts` (Prisma) and the `/api/projects` endpoints; the
  projects pages read them at request time (`connection()` + `<Suspense>`),
  so new projects appear without a rebuild. `data/projects.json` is no
  longer read at runtime — it is only the seed source.
- Blogs, contacts and radar items still use the JSON file stores.
- Validation rules live only in `src/lib/validateContact.ts` (the server is
  the source of truth); `ContactForm` renders whatever errors the API returns
  and performs no client-side validation.
- Blog posts live in `data/blogs.json` and are served by `/api/blogs`
  (`GET` returns posts newest-first and is never cached; `POST` creates one),
  handled by `src/lib/blogRequest.ts`. Both stores share the JSON file
  helpers in `src/lib/jsonFileStore.ts`.
- The `/admin/*` pages have no authentication (not required by the
  assignment), so anyone who knows the URL can edit the content.
- `data/contacts.json`, `data/blogs.json` and `data/radar.json` are runtime
  data (the app appends to and edits them at runtime). `data/projects.json`
  is committed content that only `prisma/seed.mjs` reads.

### Tech Radar (custom backend feature)

The Tech Radar is an interactive chart of tools and skills, fully backed by
the custom API.

```mermaid
flowchart TD
    A["/radar page"] --> B["RadarView.tsx<br/>fetches /api/radar, holds the selection state"]
    B --> C["RadarBoard.tsx<br/>layout, category filter"]
    C --> D["RadarChart.tsx"]
    C --> E["RadarLegend.tsx"]
    C --> F["RadarTooltip.tsx"]
    D -->|props| C
    E -->|props| C
    F -->|props| C
    G["/admin/radar<br/>RadarForm.tsx"] -->|POST / PUT / DELETE| H["/api/radar"]
    H --> I["radarRequest.ts"]
    I --> J["validateRadarItem.ts"]
    J --> K["radarStore.ts"]
    K --> L[("data/radar.json")]
    B -->|"GET"| H
```

- `radarLayout.ts` is a pure function that places every item on the 800×800
  chart (rings, quadrants, numbering, collision-free spacing).
- `categoryStyles.ts` is the single source of truth for the four category
  colors used by the chart, legend, filter and tooltip.

### LocalStorage contact outbox

If the contact form cannot reach the server, the message is queued in the
browser and can be retried later.

```mermaid
flowchart TD
    A["ContactForm submit"] -->|network error or 5xx| B["onQueue"]
    B --> C["useOutbox.queue"]
    C --> D["outbox.ts addToOutbox"]
    D --> E[("localStorage<br/>portfolio.contactOutbox.v1")]
    F["page load"] --> G["useOutbox<br/>loadOutbox in useEffect"]
    G --> H["ContactSection<br/>passes items as props"]
    H --> I["OutboxPanel.tsx"]
    I -->|Retry| J["POST to the endpoint"]
    J -->|201| K["removeFromOutbox"]
    J -->|400 or failure| E
```

- Data handling: on load, an empty or missing key, corrupt JSON, JSON that is
  not an array, and wrong-shape entries are dropped and counted; the panel
  tells the user how many saved messages were removed.
- `400` responses (validation errors) are never queued — they are shown as
  field errors; only network errors and 5xx responses are queued.
- Limits of LocalStorage: it is per browser and per device (a message queued
  in Chrome on one laptop will not appear in Safari or on a phone), it stores
  plain text, it holds about 5 MB per origin, and the user (or a private
  window) can clear it at any time.

## Components

| Component | Props | What it does |
| --------- | ----- | ------------ |
| `ProjectCard.tsx` | `project: Project` | One project card: link, title, summary, tech pills. |
| `BlogCard.tsx` | `post: BlogPost` | One blog card: link, title, formatted date, excerpt. |
| `InquirySection.tsx` | `projectId: string` | The Project Chat section: fetches the thread list, opens the ask/reply dialogs, refetches and shows the green confirmation. |
| `Thread.tsx` | `inquiry: InquirySummary`, `onReply` | One question as a thread: initials avatar, name, date, text, reply count, and all replies below a thread line. |
| `AskDialog.tsx` | `projectId, onClose, onPosted` | "Ask a question" pop-up (Name, Email, Question + privacy note) posting to `/api/projects/[id]/inquiries`. |
| `ReplyDialog.tsx` | `inquiry, onClose, onPosted` | Reply pop-up (Name, Reply) showing the question it answers; posts to `/api/inquiries/[id]/replies`. |
| `Dialog.tsx` | `open, title, onClose, children` | Shared native `<dialog>` pop-up: closes with Cancel, Escape or an outside click and focuses the first field. |
| `RadarBoard.tsx` | `items, selectedId, onSelect, hoveredId, onHover, selectedCategory, onSelectCategory` | Lays out the radar page: ring guide, chart, filter, All items list. |
| `RadarChart.tsx` | `items, selectedId, onSelect, hoveredId, onHover, selectedCategory` | The SVG radar: rings, quadrants, dots, sweep, tooltips. |
| `RadarLegend.tsx` | `items, selectedId, onSelect, hoveredId, onHover, selectedCategory` | The four ring columns of All items. |
| `RadarTooltip.tsx` | `item, x, y` | The info card shown for the active radar item. |
| `ContactSection.tsx` | `endpoint: string` | Wires `ContactForm` and `OutboxPanel` to one `useOutbox`. |
| `OutboxPanel.tsx` | `items, discarded, ready, onRetry, onDiscard, onRetryAll` | Lists unsent messages with Retry / Discard actions. |
| `ContactForm.tsx` | `endpoint?: string`, `onQueue?: (fields) => void` | The contact form; queues the message on network errors or 5xx. |

## Part 2: Critique of the generated code

Three examples of reviewing what the Viber agent produced.

### 1. One shared handler for both contact endpoints

- **Files / commit:** `src/lib/contactRequest.ts`,
  `src/app/api/contact/route.ts`, `src/app/api/contact-server-form/route.ts`
  (commit `8543f68`)
- **What the agent proposed:** my prompt asked for a new `/api/contact`
  endpoint without copying logic. The agent moved the existing route's body
  into `handleContactPost` in `contactRequest.ts` and made both route files
  thin wrappers around it.
- **What I decided and why:** I accepted it. Validation and saving now live in
  one place, so both contact pages behave the same and write to the same
  `data/contacts.json`.
- **How I checked it:** I sent POST requests with `curl` to both endpoints.
  A valid body returned 201 on both, a blank name with the email `a@b`
  returned 400 with field errors, and malformed JSON returned 400. Both valid
  submissions appeared in the same `data/contacts.json`.

### 2. Blog pages that show new posts without a rebuild

- **Files / commit:** `src/app/blogs/[slug]/page.tsx`,
  `src/components/BlogList.tsx` (commit `85328de`)
- **What the agent proposed:** `next.config.ts` enables `cacheComponents`,
  where `export const dynamic = "force-dynamic"` is not allowed. The agent
  instead awaited `connection()` inside a `<Suspense>` boundary on the post
  page, avoided `generateStaticParams` for blog slugs, and had `/blogs` fetch
  `GET /api/blogs` in the browser.
- **What I decided and why:** I accepted it. Posts are created at runtime, so
  a statically generated page would not show a new post until a rebuild.
- **How I checked it:** I published a post at `/admin/blogs`, then opened
  `/blogs` and the new post's `/blogs/<slug>` page, first in dev and then
  after `npm run build` and `npm run start`. The post saved and appeared
  immediately in both, and an unknown slug showed the "not found" page.

### 3. Form inputs disappeared after the restyle

- **Files / commit:** `src/app/globals.css`, `src/components/ContactForm.tsx`
  (commit `85328de`)
- **What the agent proposed:** in the UI polish it moved the input, label and
  banner styles into shared classes (`.field-input`, `.field-label`,
  `.banner-success`) in `globals.css`.
- **What I decided and why:** I kept that design, because it removes repeated
  long class lists. But on my running dev server the form fields were
  invisible: the classes were on the elements, but the served stylesheet did
  not contain them.
- **How I checked it:** the production build's CSS did contain the classes,
  so the code was correct and the dev server was serving stale CSS. I stopped
  the dev server, deleted `.next`, and restarted it. After that the Name,
  Email and Message boxes rendered correctly.
