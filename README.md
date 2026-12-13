# Vote Gogh

A community art contest. An admin runs AI art and photo contests; people sign up, submit their own work, and get one vote per contest. Finished contests stay in the archive with their final results.

The project is also a case study in locking down a Supabase database. The app holds no service-role key: every request runs as the signed-in user (or as a signed-out visitor), and Postgres row-level security decides what each one can read and write.

Built by [Directed Output](https://olliedoesis.dev).

---

## How it works

| Step | Who | What happens |
| --- | --- | --- |
| 1. Create | Admin | Creates a contest: number, type (AI art or photo), optional theme, and three dates. It stays a private draft until published. |
| 2. Submit | Signed-in users | While submissions are open, users upload work. Each upload is re-encoded to WebP (which strips EXIF data, including GPS) and waits in a private bucket. |
| 3. Review | Admin | Approves or rejects each entry. Approval copies the image to the public bucket. |
| 4. Vote | Verified users | While voting is open, each user gets one vote per contest. Counts update live. |
| 5. Archive | Automatic | When the end date passes the contest becomes final results. Nothing needs to run: the phase is computed from the dates. |

Contest phases (`draft`, `upcoming`, `active`, `archived`) come from a computed column, `contest_phase`, so there is no cron job to keep a status field in sync.

---

## Security model

The database enforces every rule; the app is a convenience layer on top of it.

| Rule | Where it is enforced |
| --- | --- |
| Signed-out visitors can only read published contests and approved entries | RLS policies on `contests` and `entries` |
| Only verified accounts can vote or submit | `private.is_verified_user()` in the insert policies (reads `auth.users.email_confirmed_at`) |
| One vote per user per contest | Unique constraint `votes_one_per_contest (user_id, contest_id)` |
| A vote cannot point at an entry from another contest | Composite foreign key `votes (entry_id, contest_id) → entries (id, contest_id)` |
| Votes only for approved entries, only while voting is open | Vote insert policy checks the entry status and the contest's start and end dates |
| Votes are private | Users can read only their own votes; only the totals are public |
| Submissions only inside the window, only with your own upload | Entry insert policy checks the submission dates and that the image exists in the caller's own private folder |
| `vote_count` cannot be written by users | Column grants plus a trigger that keeps the count in sync with `votes` |
| Per-user and total entry limits | `entries_enforce_limits` trigger |
| Usernames cannot change once set | `profiles_lock_username` trigger |
| Admin rights | `app_metadata.role`, which only the service role can write. `user_metadata` is never trusted |
| Helper functions are not callable through the API | `SECURITY DEFINER` code lives in the unexposed `private` schema with an empty `search_path` |
| New objects start locked | Default privileges revoke table and function rights from `anon` and `authenticated` |

The app adds layers that improve the experience but are not relied on for security:

- **Validation:** every Server Action validates input with Zod before touching the database.
- **Rate limiting:** Upstash Redis, keyed by user id (votes 20/min, submissions 5/hour, uploads 10/hour, admin 120/min). If Upstash is not configured, limiting is skipped with a warning.
- **Headers:** `proxy.ts` sets a per-request CSP nonce, HSTS, `X-Frame-Options: DENY`, `nosniff`, a referrer policy and a permissions policy.
- **Images:** sharp re-encodes every upload, caps input at 40 megapixels and 4 MB, and decides the format from the file bytes, not the extension.

The full design record, including the defects found in the old schema, is in [docs/schema-design.md](docs/schema-design.md).

---

## Stack

| Layer | Tool |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, `proxy.ts`) |
| Language | TypeScript, strict |
| Database | Supabase: Postgres, RLS, Storage, Realtime |
| Auth | Supabase Auth: GitHub, email and password, magic link |
| Styling | Tailwind CSS v4 with CSS custom properties in `app/globals.css` |
| Images | sharp (upload processing), `next/image` (display) |
| Rate limiting | Upstash Redis via `@upstash/ratelimit` |
| Validation | Zod |
| Logging and errors | pino, Sentry |
| Hosting | Vercel |
| Tests | Vitest (unit), Playwright (end to end) |

---

## Local setup

### 1. Install

```bash
git clone https://github.com/olliedoesisdev/ai-art-arena
cd ai-art-arena
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

| Variable | Required | Where to get it |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | `http://localhost:3000` locally |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase → Project Settings → API Keys (the publishable key, not the secret key) |
| `UPSTASH_REDIS_REST_URL` | No | [console.upstash.com](https://console.upstash.com) → your Redis database → REST API |
| `UPSTASH_REDIS_REST_TOKEN` | No | Same page |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | No | [sentry.io](https://sentry.io) project settings |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | No | Google Analytics |
| `LOG_LEVEL` | No | `debug` locally, `info` in production |

There is deliberately no service-role key. GitHub OAuth credentials and email (SMTP) settings live in the Supabase dashboard, not in the app.

### 3. Database

The whole schema is one reviewed migration: [supabase/migrations/20261213111403_baseline.sql](supabase/migrations/20261213111403_baseline.sql). Apply it to a fresh Supabase project. The old migrations are kept for reference in `supabase/migrations_archive/` and are not applied.

Then, in the Supabase dashboard:

1. **Authentication → Sign In / Providers:** turn on GitHub (paste the OAuth app's client ID and secret here) and email. Keep "Confirm email" on and anonymous sign-ins off.
2. **Authentication → URL Configuration:** set the Site URL and add redirect URLs, for example `http://localhost:3000/**` and your production domain followed by `/**`.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Making yourself admin

Sign up and confirm your email first. Then run this in the Supabase SQL editor, using your own email:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'::jsonb
where email = 'you@example.com';
```

Sign out and back in so your session picks up the new role, then open `/admin`.

---

## Running a contest

1. `/admin/contests/new`: set the number, title, type, optional theme, the dates, and the entry limits. Leave it unpublished to keep it as a draft.
2. Publish it when it is ready. Users can submit from the submissions-open date until voting starts.
3. Review entries from `/admin`: approve or reject each one. You can also add curated entries yourself from the contest's admin page.
4. Voting opens at the start date and closes at the end date. After that the contest page shows the final results.

---

## Routes

| Path | Page |
| --- | --- |
| `/` | Home: live contest, stats, latest champion |
| `/contests` | Open, upcoming and recently finished contests |
| `/contests/[number]` | One contest: entries, live rankings, voting; final results once it ends |
| `/contests/[number]/submit` | Submit an entry (signed in) |
| `/entries/[id]` | One entry |
| `/archive` | Every finished contest and its winner |
| `/leaderboard` | Top entries across all contests |
| `/profile/[username]` | Public profile and entries |
| `/account` | Edit profile, avatar, password |
| `/admin` | Admin dashboard |

All links are built with the helpers in [lib/urls.ts](lib/urls.ts).

---

## Project structure

```text
app/
  actions/              Server Actions shared across pages (vote, session)
  contests/[number]/    Contest page, submit page, share image
  entries/[id]/         Entry page
  admin/                Dashboard, contest create/edit, entry review (actions.ts)
  account/              Profile and avatar editing (actions.ts)
  signin/, auth/        Supabase Auth flows and callbacks
components/
  contest/              EntryBoard (grid, live rankings, voting), ContestCard, ContestHeader, ContestTimer
  admin/                ContestForm, AdminEntryCard, CuratedEntryForm
  layout/               Header, Footer, MobileMenu, JsonLd, LegalPage
lib/
  data/                 All database reads, run as the viewer under RLS
  supabase/             Server, browser and proxy clients
  auth/                 Viewer lookup and safe redirect handling
  validators.ts         Zod schemas for every action
  images.ts             sharp processing for entries and avatars
  ratelimit.ts          Upstash limiters
  urls.ts               Route helpers
supabase/migrations/    The baseline schema
proxy.ts                Session refresh, sign-in redirects, security headers
e2e/                    Playwright tests
__tests__/              Vitest unit tests
```

Every mutation is a Server Action. There are no `/api` routes for app data. Next.js checks the request origin on every action, and each action validates its input, checks the session, and leaves the final say to RLS.

---

## Tests

```bash
npm test             # Vitest: validators, contest helpers, redirect safety
npm run test:e2e     # Playwright: starts the dev server unless BASE_URL is set
npx tsc --noEmit     # Type check
npm run lint         # ESLint
```

The end-to-end tests run signed out, against whatever data the database holds:

- Public pages render with exactly one `h1`.
- Navigation works.
- `/admin`, `/account`, `/profile/me` and the submit page send visitors to sign in.
- Security headers and a fresh CSP nonce are present on every request.
- Bad ids show a not-found page marked `noindex`.
- When a contest is open, the vote button asks signed-out visitors to sign in. These tests skip if no contest is open.

Signed-in flows (voting, submitting, review) are enforced in the database, so they are tested at that layer. The next step is a pgTAP suite covering each role against each table.

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the type check, lint, unit tests and build, then the Playwright suite against the production build.

---

## Commands

```bash
npm run dev          # Dev server
npm run build        # Production build
npm start            # Serve the production build
npm test             # Unit tests
npm run test:e2e     # End-to-end tests
npm run lint         # ESLint
```
