# CLAUDE.md — Vote Gogh

Read this whole file before writing code. It is the source of truth: if a conversation conflicts with it, this file wins, unless Oliver says otherwise in that conversation.

Last updated: 2026-12-13 (relaunch rewrite)

---

## 1. What this project is

**Vote Gogh** is a community art contest. An admin runs AI art and photo contests; people sign up, submit their own work, and get one vote per contest. Finished contests stay in the archive.

It is also a portfolio piece showing database security work. The headline claim is: **the app holds no service-role key, and Postgres enforces every rule.** Protect that claim in every change.

| Item | Value |
| --- | --- |
| Brand | Vote Gogh. Footer carries "Built by Directed Output" linking to olliedoesis.dev |
| Domain | votegogh.com (bought 2026-12-14 at Namecheap, DNS at Namecheap). `www` redirects to the apex (308). vote-gogh.vercel.app still works |
| Repo | github.com/olliedoesisdev/ai-art-arena |
| Local path | `D:\Projects\ai-art-arena-v2\` |
| Branches | `relaunch` holds the rebuild; `main` is production on Vercel |
| Vercel | project `vote-gogh`, functions pinned to `sfo1` in `vercel.json` |
| Supabase | project ref `supqzngkcpetxyuahwfv` |

**Working agreement:** Oliver is the architect; Claude is the builder. Never make structural decisions (new tables, new routes, new libraries, new patterns) without asking. When something is undocumented, ask before inventing a pattern.

---

## 2. Product rules

- **Accounts are required.** No anonymous voting or submitting. Sign-in is GitHub, email and password, or magic link (Supabase Auth).
- **Verified email required** to vote or submit. Enforced in RLS by `private.is_verified_user()`.
- **One vote per user per contest.** Votes are permanent and private; only totals are public.
- **Usernames are required** before submitting, and cannot change once set.
- **Contests are created by hand** by the admin. Each has a `contest_number` (the public id), a type (`ai_art` or `photo`), an optional theme, and dates. There is no schedule and no cron.
- **Phase is computed from dates**, never stored:

| Phase | Condition | What happens |
| --- | --- | --- |
| `draft` | `published_at` is null or in the future | Only admins can see it |
| `upcoming` | published, before `start_date` | Submissions open once `submissions_open_at` passes |
| `active` | `start_date` ≤ now < `end_date` | Voting is open |
| `archived` | now ≥ `end_date` | Final results |

- **Entries** go `pending` → `approved` or `rejected`. Users submit into a private bucket; approval copies the image to the public bucket. Admins can also add curated entries directly as approved.
- Copy says "Contest #N" or the contest title. Never "Week N" or "Day N".

---

## 3. Tech stack — do not swap

| Layer | Tool | Notes |
| --- | --- | --- |
| Framework | Next.js 16 App Router | `proxy.ts` (not `middleware.ts`), Server Actions, Turbopack |
| Language | TypeScript strict | No `any` |
| Database | Supabase | Postgres + RLS + Storage + Realtime |
| Auth | Supabase Auth via `@supabase/ssr` | NextAuth is gone |
| Styling | Tailwind v4 + CSS custom properties | Tokens live in `app/globals.css` under `@theme` |
| Fonts | Syne + DM Mono | `next/font/google` only |
| Images | sharp for uploads, `next/image` for display | Never a raw `<img>` |
| Validation | Zod v4 | Every action input |
| Rate limiting | Upstash via `@upstash/ratelimit` | Optional; see section 9 |
| Toasts | sonner | Only this |
| Logging | pino | Never `console.log` in server code |
| Errors | Sentry | |
| Analytics | Vercel Analytics + Speed Insights, optional GA | |
| Tests | Vitest + Playwright | |
| Hosting | Vercel | |

**New library:** ask first. If it duplicates something above, the answer is no.

**Removed in the relaunch, do not bring back without asking:** NextAuth, Inngest, Resend, the chat widget, blog, comments, prompt votes, artist applications, `system_config`, IP hashing, the `/api/v1` routes, and the Directed Output pages (`/about`, `/process`, `/vs-vibe-coding`).

---

## 4. Database security model

The schema is one reviewed migration: `supabase/migrations/20261213111403_baseline.sql`. The design record is `docs/schema-design.md`. Old migrations sit in `supabase/migrations_archive/` for reference only.

### Principles

1. **Deny by default.** Default privileges revoke table, sequence and function rights from `anon` and `authenticated`, and `EXECUTE` from `public`. Every right is granted explicitly.
2. **Grants decide which columns; RLS decides which rows.** Both must allow an operation.
3. **Never trust `user_metadata`** (users can edit it). Admin comes from `app_metadata.role`; verification comes from `auth.users`.
4. **`SECURITY DEFINER` code lives in the `private` schema** (not exposed by PostgREST) with `set search_path = ''`.
5. **Policies wrap helpers in `(select ...)`** so they run once per query, not once per row.

### Tables

| Table | Holds | Key rules |
| --- | --- | --- |
| `profiles` | username, display name, bio, avatar | Created by trigger on sign-up. Owner updates own row; username locked once set |
| `contests` | number, title, type, theme, dates, limits | Public read once published; admin write. `contest_phase` is a computed column |
| `entries` | submissions and curated work, one row for its whole life | Public read when approved in a published contest; owner sees own; admin all. `vote_count` is trigger-only |
| `votes` | one row per user per contest | Owner and admin read. Insert needs verified email, approved entry, open voting window |

Constraints that matter: `votes_one_per_contest (user_id, contest_id)`, composite FK `votes (entry_id, contest_id) → entries (id, contest_id)`, `entries_approved_has_public_image`, `contests_dates_order`, `contests_submission_window`.

### Functions

| Function | Schema | Purpose |
| --- | --- | --- |
| `is_admin()` | private | `app_metadata.role = 'admin'` from the JWT |
| `is_verified_user()` | private, definer | Confirmed email, not anonymous, not banned; reads `auth.users` |
| `handle_new_user()` | private, definer | Trigger: create `profiles` row |
| `sync_vote_count()` | private, definer | Trigger: maintain `entries.vote_count` |
| `enforce_entry_limits()` | private, definer | Trigger: per-user and total caps; raises `ENTRY_LIMIT_PER_USER` / `ENTRY_LIMIT_TOTAL` |
| `lock_username()`, `stamp_review()`, `set_updated_at()` | private | Triggers |
| `contest_phase(contests)` | public | Computed column. Select it explicitly: `contest_phase` |
| `get_homepage_stats()` | public | Homepage counts without exposing `votes` |

### Storage

| Bucket | Public | Path | Write |
| --- | --- | --- | --- |
| `avatars` | yes | `{uid}/avatar-{ts}.webp` | owner, own folder |
| `entry-uploads` | no | `{uid}/{uuid}.webp` | verified owner, own folder. Admin previews use signed URLs |
| `entries` | yes | `{contest_id}/{entry_id}.webp` | admin only (approval copies here) |

### Granting admin

Sign up and confirm the email, then in the Supabase SQL editor:

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'::jsonb
where email = 'the-admin@example.com';
```

Sign out and back in so the JWT picks up the role.

### Changing the schema

- Every change is a new migration file in `supabase/migrations/`, named `YYYYMMDDHHMMSS_description.sql`. Never edit an applied migration; never change the database by hand.
- Apply migrations with the Supabase MCP tool `apply_migration`, not `npx supabase db push`.
- After applying, run the Supabase security and performance advisors and fix anything new.
- Any new table, column or function needs explicit grants plus RLS policies, following the principles above. Ask before adding one.
- Regenerate `lib/database.types.ts` after a schema change. Never edit it by hand.

---

## 5. Supabase clients

| Client | Import | Use |
| --- | --- | --- |
| `createClient()` | `@/lib/supabase/server` | Server Components, Server Actions, route handlers. Acts as the signed-in user via cookies |
| `createPublicClient()` | `@/lib/supabase/server` | Cookie-less anon reads: sitemap, OG images, header contest check |
| `createClient()` | `@/lib/supabase/client` | Client Components only, for Realtime |
| `updateSession()` | `@/lib/supabase/proxy` | `proxy.ts` only |

**There is no service-role or admin client, and there must never be one in app code.** Admins act through their own session; the database grants them access by policy.

Auth checks on the server use `supabase.auth.getClaims()` (verifies the JWT). Use `getUser()` only when current server state is needed, such as `email_confirmed_at` for a message. Never use `getSession()` for authorization.

Viewer helpers in `lib/auth/viewer.ts`: `getViewer()`, `requireViewer(next)`, `requireUsername(next)`, `requireAdmin()`, `isEmailVerified()`. These are UX gates; RLS is the enforcement.

---

## 6. Routes and URLs

| Path | Page |
| --- | --- |
| `/` | Home: live contest, stats, latest champion |
| `/contests` | Voting now, coming up, recently finished (plus drafts for admins) |
| `/contests/[number]` | One contest, both types: entries, live rankings, voting; final results once archived |
| `/contests/[number]/submit` | Submit an entry (signed in, username set) |
| `/entries/[id]` | One entry |
| `/archive` | Finished contests with winners |
| `/leaderboard` | Top entries across all contests |
| `/profile/[username]`, `/profile/me` | Public profile |
| `/account`, `/account/password` | Profile, avatar, password |
| `/onboarding/username` | Username picker after first sign-in |
| `/signin` | Sign in, sign up (`?tab=signup`), magic link, reset |
| `/auth/callback`, `/auth/confirm` | OAuth and email-link handlers |
| `/admin`, `/admin/contests/new`, `/admin/contests/[number]` | Admin |
| `/privacy`, `/terms` | Legal |

**URL rules:**

- Contests are addressed by `contest_number`, never by UUID. Entries by UUID.
- Build every internal link with `paths` from `lib/urls.ts`; build absolute URLs with `absoluteUrl()`. Never hand-write a route string in a component.
- When a route changes, update `lib/urls.ts`, `app/sitemap.ts`, and every caller in the same change.
- Sign-in redirects use `?next=`, checked by `safeNextPath()` in `lib/auth/redirect.ts` (same-origin paths only).
- `proxy.ts` redirects signed-out visitors away from `/admin`, `/account` and `/onboarding`, and non-admins away from `/admin`. That is UX only.

**Navigation:** wordmark "Vote Gogh" links to `/`. Main nav: `Contests`, `Archive`, `Leaderboard`. Right side: "Vote now →" (to `/contests` when a contest is active, otherwise `/archive`) and the auth menu. Footer: Privacy, Terms, "Built by Directed Output". Do not change nav labels without updating this section.

---

## 7. Mutations: Server Actions

Every mutation is a Server Action. There are no `/api` routes for app data. Next.js checks the origin of every action request, and each action follows this order:

1. Parse and validate input with a Zod schema from `lib/validators.ts` (or `lib/validators/auth.ts`).
2. Get the user with `getClaims()` (or a viewer helper). Return a typed error if signed out.
3. Rate limit with `rateLimit(name, userId)` from `lib/ratelimit.ts`.
4. Do the work with `createClient()`, so RLS applies.
5. Translate database errors into messages; log and report anything unexpected.
6. `revalidatePath()` for affected pages.

Actions return typed results such as `{ ok: true, ... } | { ok: false, code, message }`; form actions use `useActionState` with a state object. Never throw raw database errors to the client.

Database error codes to map:

| Code | Meaning |
| --- | --- |
| `23505` | Unique violation (for votes: already voted) |
| `42501` | RLS denied (usually: email not verified, or outside the allowed window) |
| `P0001` with `ENTRY_LIMIT_PER_USER` / `ENTRY_LIMIT_TOTAL` | Entry limits reached |

Unexpected errors: `logger.error({ requestId, err }, "...")` plus `Sentry.captureMessage(...)`. Get `requestId` from `generateRequestId()` in `lib/logger.ts`. If a route handler ever needs to return JSON, use `jsonResponse()` from the same file so the `X-Request-Id` header is set. (The only route handlers today are the auth callbacks, which redirect.)

Where actions live: `app/actions/` for shared ones (`castVote`, `signOut`), otherwise an `actions.ts` next to the page that uses it.

Server Action body limit is 4.5 MB (`next.config.ts`); uploads are capped at 4 MB in `lib/image-limits.ts` because Vercel rejects larger request bodies.

---

## 8. Data reads

- All reads go through `lib/data/` (`contests.ts`, `profiles.ts`, `admin.ts`) using `createClient()`, so RLS shapes what each viewer sees.
- Use PostgREST embeds with explicit foreign key names, for example `submitter:profiles!entries_submitted_by_fkey(...)` and `entry:entries!votes_entry_in_contest(...)`.
- **Two embeds of the same table need different aliases**, or filters and ordering meant for one land on the other. Mixing an ordered embed with a `count` aggregate on the same alias fails with Postgres error 42803.
- Map rows to camelCase interfaces in `lib/data/`; components never see raw rows.
- Wrap per-request lookups used by both `generateMetadata` and the page in React `cache()`.
- Image URLs come from `publicObjectUrl(bucket, path)` in `lib/storage.ts`.

**Caching:** the root layout reads cookies (header auth state), so pages render dynamically and `revalidate` exports have little effect. Do not add ISR expecting it to work without first moving auth state out of the server-rendered header. The sitemap uses `createPublicClient()` and revalidates hourly.

**Realtime:** `EntryBoard` opens one channel per contest on `entries` UPDATE filtered by `contest_id`. Do not open a channel per entry.

---

## 9. Rate limiting

`lib/ratelimit.ts` exposes `rateLimit(name, key)`, keyed by user id:

| Name | Limit |
| --- | --- |
| `vote` | 20 per minute |
| `submission` | 5 per hour |
| `upload` | 10 per hour (avatars) |
| `admin` | 120 per minute |

If `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are missing, limiting is skipped with a warning. If Redis errors, requests are allowed (fail open): the database rules still hold, so rate limiting is abuse protection, not security.

---

## 10. Images

- Uploads go through `lib/images.ts`: `processEntryImage` (fit inside 2048 px) and `processAvatarImage` (512 px square). sharp re-encodes to WebP, which strips EXIF including GPS; `rotate()` applies orientation first; input is capped at 40 megapixels; the format is read from the bytes.
- `lib/image-limits.ts` holds `MAX_UPLOAD_BYTES` and `ACCEPTED_IMAGE_TYPES`. It must not import sharp, because client components import it.
- Display with `next/image` inside a sized wrapper (`relative` + aspect ratio) to avoid layout shift. `priority` on the first image or two only. Signed URLs for pending entries use `unoptimized`.
- `next.config.ts` allows `*.supabase.co` storage paths.

---

## 11. Security headers

`proxy.ts` sets on every page: a nonce-based CSP, HSTS (2 years, preload), `X-Frame-Options: DENY`, `nosniff`, `strict-origin-when-cross-origin`, and a permissions policy. `'unsafe-eval'` is added in development only.

CSP allowed origins (update `proxy.ts` and this list together):

| Directive | Origins |
| --- | --- |
| `script-src` | self, nonce, Google Tag Manager, Google Analytics |
| `img-src` | self, data, blob, `*.supabase.co`, GTM, GA |
| `connect-src` | self, `*.supabase.co` (https and wss), Sentry ingest, GA, GTM, DoubleClick |
| `form-action` | self, `*.supabase.co`, github.com (OAuth redirect chain) |
| `frame-ancestors`, `object-src` | none |

JSON-LD goes through `components/layout/JsonLd.tsx`, which escapes `<`. Never render user text with `dangerouslySetInnerHTML` anywhere else.

---

## 12. Design system

Tokens are CSS custom properties in `app/globals.css` under `@theme`. Use `var(--color-*)`; never hard-code hex or rgba in components. The one exception is `opengraph-image.tsx` files, because `ImageResponse` cannot read CSS variables; they keep a local palette constant.

Main token groups: `--color-bg-*`, `--color-border-*`, `--color-purple-*`, `--color-text-*`, `--color-status-*` (with `-dim` and `-border`), `--color-rank-*`, `--color-card-accent-*`.

Look and feel: dark background, purple accent, Syne 800 headings with tight letter-spacing, DM Mono for numbers. Every page sits on the fixed noise and orb layers from `NoiseOrbs`, inside a `.shell` wrapper.

Shared classes (prefer these over inline styles):

| Class | Use |
| --- | --- |
| `.shell` | Page width wrapper |
| `.eyebrow`, `.page-title`, `.section-title`, `.lede` | Page headings and intro text |
| `.panel` | Surface card |
| `.notice`, `.notice-success`, `-warning`, `-error` | Inline messages |
| `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-danger`, `.btn-sm` | Buttons |
| `.pill`, `.pill-success`, `.pill-warning` | Status badges |
| `.field`, `.field-label`, `.field-hint`, `.field-error`, `.field-input`, `.form-stack`, `.form-row` | Forms |
| `.card-link` | Clickable card hover |
| `.entry-grid`, `.contest-layout`, `.has-sidebar`, `.contest-sidebar` | Contest page layout |
| `.grid-2`, `.grid-3`, `.grid-stats` | Grids |
| `.link-inline` | Inline body links |
| `.animate-page`, `.animate-card` | Entrance animations |

Add a class to `globals.css` when the same style repeats in two or more components or needs hover/focus states.

---

## 13. Server vs client components

Default to Server Components. Add `"use client"` only for state, effects, event handlers, browser APIs or Realtime. `page.tsx` and `loading.tsx` are always server; `error.tsx` is always client. Never fetch data in a `useEffect`.

Client components today: `EntryBoard`, `EntryVotePanel`, `ContestTimer`, `SubmitForm`, `AccountForms`, `PasswordForm`, `UsernameForm`, `AuthForm`, `ContestForm`, `CuratedEntryForm`, `MobileMenu`, `NavLinks`, `Providers`, `ToasterClient`, and every `error.tsx` / `global-error.tsx`.

---

## 14. SEO

Every public page has: `metadata` or `generateMetadata` with title, description, `alternates.canonical` (built from `absoluteUrl`), Open Graph and Twitter cards; exactly one `h1`; a heading order with no skipped levels. Not-found states set `robots: { index: false }`.

Structured data: home has `WebSite` + `Organization`; contest pages have `Event`.

`app/sitemap.ts` lists the static pages and every published contest. `app/robots.ts` disallows `/admin/` and `/api/`. Share images come from `app/opengraph-image.tsx` and `app/contests/[number]/opengraph-image.tsx`.

---

## 15. Testing

| Command | What |
| --- | --- |
| `npm test` | Vitest: validators, contest helpers, `safeNextPath` |
| `npm run test:e2e` | Playwright. Starts the dev server unless `BASE_URL` is set |
| `npx tsc --noEmit` | Type check |
| `npm run lint` | ESLint |
| `npm run build` | Production build |

E2E specs run signed out: public pages, navigation, sign-in gates, security headers, not-found handling, and the vote button for signed-out visitors (skips when no contest is open). Signed-in flows are enforced in the database and are to be covered by pgTAP tests (planned: every table and bucket, every operation, as anon, unverified user, verified user, another user, and admin).

CI (`.github/workflows/ci.yml`) runs type check, lint, unit tests and build, then Playwright against the production build. It uses the live project's URL and publishable key; both are public.

When testing against the live database with temporary rows, use obviously fake data (contest numbers 9000+, titles starting `TEST`), delete it afterwards, and tell Oliver.

---

## 16. Environment variables

| Variable | Required |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | No (rate limiting) |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` | No |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | No |
| `LOG_LEVEL` | No |

`.env.example` lists them all. GitHub OAuth credentials and SMTP settings live only in the Supabase dashboard. Never ask Oliver to paste a secret into chat, and never print secret values; list variable names only.

---

## 17. Never

- Never add a service-role key or admin client to the app.
- Never authorize from `user_metadata`, `getSession()`, or anything the client sends.
- Never change the database without a migration file.
- Never add a table, column or function without grants and RLS.
- Never use `any`, a raw `<img>`, or `console.log` in server code.
- Never hard-code a route string; use `lib/urls.ts`.
- Never hard-code colors in components; use `var(--color-*)`.
- Never put apostrophes in JSX text (use "do not", or `&apos;` if unavoidable).
- Never load fonts from a CDN link tag.
- Never commit `.env.local`, or commit or push without being asked.
- Never install a library without asking.

---

## 18. Current status

**Done (on `relaunch`):** baseline schema applied with zero security advisor findings; Supabase Auth with GitHub, password and magic link; all pages on the new schema; Server Actions for voting, submitting, profiles and admin; upload pipeline; admin dashboard; rewritten legal pages, README, e2e tests and CI.

**Open:**

1. Merge `relaunch` into `main` so Vercel deploys it.
2. End-to-end check of signed-in flows (vote, submit, approve, avatar) once an admin account exists.
3. pgTAP RLS test suite and running it in CI.
4. Upstash keys in Vercel to turn on rate limiting.
5. votegogh.com: attached in Vercel and `NEXT_PUBLIC_SITE_URL` set. Still to do: Namecheap DNS records, Supabase Auth URL configuration, custom SMTP (Resend on `send.votegogh.com`) and email templates that link to `/auth/confirm`.
6. Remove leftover CSS tokens and classes from the old site (join, stack, blog, about, profile, comment, vote ticker).
7. Not-found pages return status 200 (streamed behind `loading.tsx`) with `noindex`; return a real 404 if it matters for SEO.
8. Threat-model write-up for the portfolio.
