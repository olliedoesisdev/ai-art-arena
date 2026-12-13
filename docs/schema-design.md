# Schema Design — Relaunch Baseline

Status: **Approved 2026-12-13. Applied as `supabase/migrations/20261213111403_baseline.sql`.**
Target: Supabase project `ai-art-arena` (`supqzngkcpetxyuahwfv`, us-west-1, Postgres 17)
Replaces: migrations `20240001`–`20240034` (archived to `supabase/migrations_archive/`)

---

## 1. Why a new baseline

The 34 legacy migrations could not rebuild production. Several objects were created directly in the dashboard and never written down: `contests.contest_number` (renamed from `week_number` by hand), `contests.submissions_open_at`, the `artist_applications` table, and every storage bucket. Running the folder against an empty database produces a schema the app cannot use.

The baseline is written from scratch against the final intended model, not replayed from history.

### Security defects in the legacy schema

Documented here because they are the reason this baseline is designed the way it is.

| # | Defect | Impact |
|---|---|---|
| 1 | `submit_vote` was `SECURITY DEFINER`, granted to `anon`, and accepted `p_user_id` and `p_ip_hash` as parameters | Anyone holding the public anon key could call the RPC directly through PostgREST with random IP hashes. That skips the API route and its rate limiter entirely, so votes were unlimited. |
| 2 | `users_select_public` policy: `USING (is_public = true)` | RLS filters rows, not columns. Anyone with the anon key could read `email` and `password_hash` for every public profile. |
| 3 | `users_insert_service` policy: `WITH CHECK (true)` with no `TO` role | Applied to `anon` too: anyone could insert rows into `users`. |
| 4 | Six views (`user_vote_history`, `vote_engagement_stats`, …) granted to `anon` | Views run with their owner's rights by default, which bypasses RLS. Every user's vote history and IP-hash counts were readable. |
| 5 | `is_admin()` checked `auth.jwt() ->> 'role' = 'admin'` | The JWT `role` claim is the Postgres role (`authenticated`), never `admin`. The check could never pass. |
| 6 | NextAuth sessions are invisible to Postgres | `auth.uid()` was always null, so user writes went through the service-role key and RLS policies were never exercised. |

---

## 2. Design principles

1. **Deny by default.** Default privileges are revoked for `anon` and `authenticated`. Every table gets explicit `GRANT`s on the columns it needs *and* RLS policies. A table added later is locked until someone opens it deliberately.
2. **Never trust user-editable claims.** `auth.jwt() -> 'user_metadata'` is writable by the user and is never used for authorization. Roles come from `app_metadata` (server-only). Email verification is read from `auth.users.email_confirmed_at`.
3. **Privileged code lives outside the API.** `SECURITY DEFINER` functions go in a `private` schema that PostgREST does not expose, with `SET search_path = ''` and fully qualified names.
4. **The database enforces the business rules.** One vote per contest, voting window, submission window, and per-user entry limits are constraints, policies, or triggers. The API routes add rate limiting and UX, but they are not the only line of defense.
5. **No service-role key in request paths.** Admins act through their own session, and policies grant them access. The service-role key is used only for tests and seed scripts.
6. **No raw or hashed IPs stored.** Anonymous voting is gone, so the database holds no network identifiers.

---

## 3. Auth model

| Concern | Mechanism |
|---|---|
| Sign-up / sign-in | Supabase Auth: GitHub OAuth, email + password, magic link |
| Email verification | "Confirm email" ON. Policies also check `email_confirmed_at` as a backstop. |
| Anonymous sign-ins | Disabled in Auth settings. Policies also reject `is_anonymous` JWTs. |
| Admin role | `auth.users.raw_app_meta_data.role = 'admin'`, which appears in the JWT as `app_metadata.role`. Only service role / SQL can write it. |
| Role revocation | Takes effect when the user's JWT refreshes (default 1 h). Accepted trade-off. |
| Profile row | Created by trigger on `auth.users` insert. `username` is null until onboarding. |

Granting admin:
```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'
where email = '<admin email>';
```

---

## 4. Tables

### 4.1 `profiles`

One row per auth user. Holds **no email and no role**, so nothing sensitive can leak through a public read.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid PK | → `auth.users(id)` ON DELETE CASCADE |
| `username` | text | null until onboarding; `^[a-zA-Z0-9_-]{3,30}$`; unique on `lower(username)`; **immutable once set** (trigger) |
| `display_name` | text | ≤ 50 chars |
| `bio` | text | ≤ 300 chars |
| `website_url` | text | must start with `https://` (blocks `javascript:` URLs), ≤ 200 chars |
| `avatar_path` | text | object key in `avatars` bucket; must start with `{id}/` |
| `is_public` | boolean | default true |
| `created_at`, `updated_at` | timestamptz | `updated_at` via trigger |

| Operation | Who |
|---|---|
| SELECT | anyone if `is_public`; owner always; admin always |
| INSERT | nobody (trigger only) |
| UPDATE | owner, **only** columns `username, display_name, bio, website_url, avatar_path, is_public` (column-level grant) |
| DELETE | nobody (cascades from `auth.users`) |

### 4.2 `contests`

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` |
| `contest_number` | integer | unique, > 0, admin-assigned |
| `title` | text | 1–120 chars |
| `description` | text | ≤ 2000 |
| `contest_type` | text | `ai_art` \| `photo` |
| `theme`, `theme_description` | text | ≤ 80 / ≤ 1000 |
| `published_at` | timestamptz | null = draft (admin-only visibility) |
| `submissions_open_at` | timestamptz | null = no public submissions (admin-curated) |
| `start_date` | timestamptz | voting opens |
| `end_date` | timestamptz | voting closes; `end_date > start_date` |
| `max_entries_per_user` | smallint | default 1, 1–10 |
| `max_entries` | integer | null = unlimited; total approved+pending cap |
| `created_by` | uuid | → `profiles(id)` ON DELETE SET NULL |
| `created_at`, `updated_at` | timestamptz | |

Check: `submissions_open_at IS NULL OR submissions_open_at < start_date`.

**Phase is computed from the dates; there is no stored `status` column.** ⚠️ *Decision for you, see §8.*

| Phase | Condition |
|---|---|
| `draft` | `published_at IS NULL OR published_at > now()` |
| `upcoming` | published, `now() < start_date` (submissions accepted if `submissions_open_at <= now()`; approved entries visible as a preview) |
| `active` | `start_date <= now() < end_date` |
| `archived` | `now() >= end_date` |

Exposed as `public.contest_phase(contests)`, a computed column PostgREST can select as `contest_phase`. This removes the dependency on a cron job (Inngest is off) and removes a whole class of "status says active but dates say over" bugs. Admin "start now" and "end now" buttons just set `start_date` / `end_date` to `now()`.

| Operation | Who |
|---|---|
| SELECT | anyone, when published; admin always |
| INSERT / UPDATE / DELETE | admin |

### 4.3 `entries` (merged `artworks` + `submissions`)

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid PK | |
| `contest_id` | uuid | → `contests(id)` ON DELETE CASCADE |
| `submitted_by` | uuid | → `profiles(id)` ON DELETE CASCADE (a deleted account takes its entries with it); null = admin-curated |
| `title` | text | 1–100 |
| `description` | text | ≤ 500 (the AI prompt or photo caption) |
| `status` | text | `pending` \| `approved` \| `rejected`, default `pending` |
| `rejection_reason` | text | ≤ 500 |
| `original_path` | text | object key in private `entry-uploads` bucket |
| `public_path` | text | object key in public `entries` bucket; set on approval |
| `display_order` | integer | default 0 |
| `vote_count` | integer | default 0, ≥ 0, maintained by trigger only |
| `reviewed_by`, `reviewed_at` | uuid / timestamptz | |
| `created_at`, `updated_at` | timestamptz | |

Checks:
- `status <> 'approved' OR public_path IS NOT NULL`
- `UNIQUE (id, contest_id)` so `votes` can use a composite FK (§4.4)

Image flow: user upload → API route re-encodes with sharp (**strips EXIF/GPS**) → stored privately under `entry-uploads/{user_id}/…` → admin approves → copied to public `entries/{contest_id}/…`, and `public_path` is set. Unapproved images are never publicly addressable.

| Operation | Who |
|---|---|
| SELECT | anyone: `approved` entries in published contests. Owner: own entries, any status. Admin: all. |
| INSERT | verified, non-anonymous user; `submitted_by = auth.uid()`; contest is in its submission window; `original_path` under own folder. Column grant only on `contest_id, title, description, original_path`, so status, vote_count and public_path cannot be set by the user. Per-user and total caps enforced by trigger with a row lock on the contest (no race). |
| UPDATE | admin only |
| DELETE | owner while `pending` (withdraw); admin always |

### 4.4 `votes`

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid PK | |
| `contest_id` | uuid | |
| `entry_id` | uuid | composite FK `(entry_id, contest_id)` → `entries(id, contest_id)` ON DELETE CASCADE, so a vote cannot point at an entry from a different contest |
| `user_id` | uuid | → `profiles(id)` ON DELETE CASCADE |
| `created_at` | timestamptz | |

`UNIQUE (user_id, contest_id)`: one vote per person per contest, enforced by the database itself.

| Operation | Who |
|---|---|
| SELECT | owner (own votes); admin |
| INSERT | verified, non-anonymous user; `user_id = auth.uid()`; contest in `active` phase; entry `approved`. Column grant only on `contest_id, entry_id` (`user_id` defaults to `auth.uid()`). |
| UPDATE | nobody (votes are immutable) |
| DELETE | nobody except admin |

An `AFTER INSERT OR DELETE` trigger (`private` schema, `SECURITY DEFINER`) maintains `entries.vote_count`. Voters have no UPDATE right on `entries`; only the trigger can change the count. Votes become plain inserts, so the old `submit_vote` RPC goes away.

### 4.5 Dropped

| Legacy object | Reason |
|---|---|
| `users.password_hash`, `password_reset_tokens` | Supabase Auth handles passwords and resets |
| `votes.ip_hash`, `votes.email_hash` | No anonymous voting |
| `system_config` | Every remaining key was an anonymous-voting cap or a cron setting; per-contest settings now live on `contests` |
| `submit_vote`, `validate_vote_request`, `get_contest_by_week`, `get_active_contest`, `get_archived_contests` | Plain queries + RLS replace them |
| Analytics views | Will return as admin-only `security_invoker` views if analytics is re-enabled |
| `comments`, `comment_reactions`, `prompt_votes`, `artist_applications`, `subscribers` | Features paused; each returns as its own migration |

---

## 5. Storage

Buckets are created in the migration with size and MIME limits, so the server rejects bad uploads before any app code runs.

| Bucket | Public | Max size | MIME | Write | Read |
|---|---|---|---|---|---|
| `avatars` | yes | 2 MB | webp, jpeg, png | owner, own `{uid}/` folder only | public |
| `entry-uploads` | **no** | 10 MB | webp, jpeg, png | verified owner, own `{uid}/` folder only | owner (own folder); admin |
| `entries` | yes | 10 MB | webp, jpeg | admin | public |

---

## 6. Functions

| Function | Schema | Security | Purpose |
|---|---|---|---|
| `is_admin()` | private | invoker | `app_metadata.role = 'admin'` from JWT |
| `is_verified_user()` | private | definer | `email_confirmed_at IS NOT NULL` and not anonymous; reads `auth.users` |
| `handle_new_user()` | private | definer | trigger: create `profiles` row |
| `sync_vote_count()` | private | definer | trigger: maintain `entries.vote_count` |
| `enforce_entry_limits()` | private | definer | trigger: per-user / total caps, with contest row lock |
| `lock_username()` | private | invoker | trigger: username immutable once set |
| `stamp_review()` | private | invoker | trigger: sets `reviewed_by` / `reviewed_at` on status change, so review stamps can't be spoofed |
| `set_updated_at()` | private | invoker | trigger |
| `contest_phase(contests)` | public | invoker | computed column |
| `get_homepage_stats()` | public | invoker | counts for homepage; sums visible `vote_count` so anon never reads `votes` |

All functions: `SET search_path = ''`. `EXECUTE` revoked from `public`, then granted explicitly. Policies wrap helper calls in `(select …)` so Postgres evaluates them once per query instead of once per row.

---

## 7. Scalability and future-proofing

- **Indexes on every FK** plus `entries(contest_id, status, display_order)`, a partial `entries(vote_count DESC) WHERE status = 'approved'` for the leaderboard, and `votes(contest_id)` for admin counts.
- **Text + CHECK instead of Postgres enums.** Adding a value later is a one-line constraint swap, not a type migration.
- **Denormalized `vote_count`.** Reads stay O(1) per entry. At this traffic, one row update per vote is fine. If a single entry ever got thousands of votes per second, the upgrade path is a sharded counter table, with no change to the API.
- **Paused features return as additive migrations** against a deny-by-default base, so each one has to declare its own grants and policies.
- **Region alignment.** Vercel functions pinned to `sfo1` to sit next to the us-west-1 database.

---

## 8. Decisions needed

1. **Computed phase instead of a stored `status` (§4.2).** Recommended: it removes the cron dependency and status/date drift. Admin start/end buttons become date edits.
2. **Username immutable once set (§4.1).** Recommended: profile URLs are a contract. Admins can still change one via SQL.
3. **Drop `system_config` (§4.5).** Recommended: nothing left reads it. CLAUDE.md's "read from system_config" rule would be removed.

---

## 9. Testing (Phase 4 preview)

pgTAP tests in `supabase/tests/`, run locally with `supabase test db` (Docker) and in CI. For every table and bucket, each operation is attempted as `anon`, an unverified user, a verified user, a different verified user, and an admin, asserting allow or deny. The six legacy defects in §1 each get a regression test proving they are closed.
