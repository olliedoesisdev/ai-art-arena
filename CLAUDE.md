# CLAUDE.md — AI Art Arena
# Machine-readable context file. Read this ENTIRE file before writing any code.
# This file is the source of truth. If a conversation conflicts with this file, this file wins.
# Last updated: 2026-05-25

---

## 1. WHAT THIS PROJECT IS

**Directed Output** is the brand / site name. **AI Art Arena** is the contest platform built inside it and documented in public as a build log.
Live at: `olliedoesis.dev`
Repo: `https://github.com/olliedoesisdev/ai-art-arena`
Local path: `D:\Projects\ai-art-arena-v2\`
Git user: `olliedoesisdev`

**Directed Output philosophy:**
The site documents building AI Art Arena in public as a demonstration of intentional AI-assisted development ("Directed Output" vs "vibe coding"). Pages at `/process` and `/vs-vibe-coding` explain the methodology. The homepage is the Directed Output landing page — it links to the contest, blog, and build log.

**Core loop:**
- Admin creates contests manually — no fixed cadence, no weekly schedule. Each contest has a contest_number, a type (ai_art or photo), an optional theme, and admin-chosen dates.
- Three phases: upcoming (submissions open) → active (voting live) → archived (results final)
- Photo contests: users submit photos during the upcoming phase; admin approves/rejects before voting starts
- AI art contests: admin uploads artworks directly; upcoming phase used for setup
- Visitors vote **once per contest** — one vote per authenticated user per contest, one vote per IP per contest for anonymous users. No multi-vote, no vote caps above 1.
- Inngest cron advances contests: upcoming→active when start_date passes, active→archived when end_date passes
- Archive page shows all past contests and results
- Leaderboard shows all-time highest-voted artworks across every contest

**Contest numbering:**
- Contests are identified by `contest_number` (sequential integer, admin-assigned at creation).
- There are NO week numbers, NO daily cadence, NO fixed duration. Duration is whatever the admin sets.
- Never reference "Week N" or "Day N" in UI copy — use "Contest #N" or the contest title.

**I am the architect. You are the builder.**
Never make structural decisions without asking. Follow the patterns in this file exactly.
When you see something undocumented, ask before inventing a pattern.

---

## 2. TECH STACK — DO NOT SWAP THESE

| Layer | Tool | Notes |
|---|---|---|
| Framework | Next.js 14+ | App Router ONLY — not Pages Router |
| Language | TypeScript | Strict mode — no `any` |
| Database | Supabase | PostgreSQL + RLS + Storage + Realtime |
| Auth | NextAuth v5 | GitHub OAuth + Magic Links |
| Styling | Tailwind CSS | Tokens in tailwind.config.ts |
| Fonts | Syne + DM Mono | Via next/font/google — never CDN link tags |
| Deployment | Vercel | Custom domain olliedoesis.dev |
| Rate Limiting | Upstash Redis | @upstash/ratelimit — sliding window |
| Toasts | sonner | Only this library |
| Validation | Zod | Every API input validated before DB |
| Images | next/image | Never use raw img tag |
| Logging | pino + pino-pretty | Structured JSON logs |
| Monitoring | Sentry | Error tracking |
| Email | Resend | Transactional emails |
| Background Jobs | Inngest | Contest automation |
| Testing | Playwright + Vitest | E2E + unit |

**Installing a new library:** Ask first. If it duplicates something in the stack, the answer is no.

---

## 3. DESIGN SYSTEM — SINGLE SOURCE OF TRUTH

All visual tokens live in `tailwind.config.ts`. Never hard-code hex values anywhere else.

### Color palette — dark theme

```typescript
// tailwind.config.ts
theme: {
  extend: {
    colors: {
      bg: {
        base:     '#08080e',  // Page background
        surface:  '#111119',  // Card background
        surface2: '#181820',  // Elevated surface
        surface3: '#1f1f2a',  // Highest elevation / progress tracks
      },
      border: {
        subtle:  'rgba(139,92,246,0.12)',   // Default card borders
        mid:     'rgba(139,92,246,0.25)',   // Hovered / active borders
        strong:  'rgba(139,92,246,0.50)',   // Focused / selected borders
      },
      purple: {
        DEFAULT: '#8b5cf6',   // Primary actions, vote buttons
        light:   '#a78bfa',   // Hover states, nav CTA
        pale:    '#c4b5fd',   // Active nav labels
        dim:     'rgba(139,92,246,0.10)',   // Subtle backgrounds
        dim2:    'rgba(139,92,246,0.05)',
      },
      text: {
        DEFAULT: '#eeeeff',   // Primary text
        muted:   '#7878a0',   // Secondary / body copy
        dim:     '#3a3a58',   // Disabled / decorative
      },
      status: {
        success:     '#34d399',
        successDim:  'rgba(52,211,153,0.08)',
        error:       '#f87171',
        warning:     '#fbbf24',
        warningDim:  'rgba(251,191,36,0.08)',
      },
    },
    fontFamily: {
      sans:  ['Syne', 'system-ui', 'sans-serif'],       // All UI text
      mono:  ['DM Mono', 'monospace'],                   // Numbers, stats, ranks
    },
    borderRadius: {
      card: '14px',
      sm:   '8px',
      pill: '100px',
    },
  },
}
```

### Visual atmosphere

Every page has two fixed decorative layers (pointer-events: none, z-index: 0):
1. **Noise overlay** — `opacity-[0.018]` SVG fractalNoise texture, `position: fixed`, full viewport
2. **Orbs** — two radial-gradient blobs, `position: fixed`:
   - Orb 1: `700px` circle, top-center, `rgba(139,92,246,0.07)` → transparent
   - Orb 2: `400px` circle, bottom-right, `rgba(139,92,246,0.05)` → transparent

All page content sits at `z-index: 1` in a `.shell` wrapper (`max-width: 1140px, margin: 0 auto, padding: 0 28px`).

### Navigation

Sticky top nav, `background: rgba(8,8,14,0.82)`, `backdrop-filter: blur(16px)`, 60px tall.

**Canonical navigation labels — never change without updating this file:**

- `Home` — `/` — homepage (desktop + mobile nav)
- `About` — `/about` — Oliver White bio + Directed Output methodology (desktop + mobile nav)
- `Contests` — `/contests` — contest listing / active voting page
- `Archive` — `/archive` — past contests (hall of fame)
- `Leaderboard` — `/leaderboard` — all-time highest-voted artworks
- `Blog` — `/blog` — build log and technical posts

Wordmark is always the text "Directed Output" (Syne 800, no logo). Links to `/`.

Wordmark: `Directed Output`, links to `/`. Right side of nav: amber "Vote now →" CTA button that deep-links to the active contest (`/contests/ai-art/:id`) or falls back to `/archive`.

### Typography scale

- Display headings: Syne, `font-weight: 800`, `letter-spacing: -0.03em to -0.04em`
- Section labels: `11px`, `font-weight: 600`, `letter-spacing: 0.12em`, `text-transform: uppercase`, color `purple.light`
- Body: `14px`, `color: text.muted`, `line-height: 1.65`
- Stats/numbers: DM Mono, `font-weight: 500`
- Badges/pills: `9–11px`, `font-weight: 600–700`, `letter-spacing: 0.08–0.12em`, `text-transform: uppercase`

### Animations

- Page entrance: `opacity 0 → 1`, `translateY(12px) → 0`, `0.35s ease`
- Cards: `opacity 0 → 1`, `translateY(14px) → 0`, `0.4s ease`, staggered `animation-delay` per child (0.06s increments)
- Vote alert: `slideDown` — `opacity 0 → 1`, `translateY(-8px) → 0`, `0.3s ease`
- Image hover: `scale(1.05)` on the `<Image>`, `0.5s ease`
- Card hover: `translateY(-2px)`, `0.2s`

---

## 4. FILE STRUCTURE

```
app/
├── layout.tsx                         [SERVER] Root layout: Nav + Toaster + noise/orb layers
├── page.tsx                           [SERVER] Homepage: hero, vote ticker, stats, blog posts, last winner
├── loading.tsx                        [SERVER] Global skeleton
├── error.tsx                          [CLIENT] Global error boundary
├── not-found.tsx                      [SERVER] 404
│
├── contest/[id]/page.tsx              [SERVER] Legacy redirect → /contests/[type]/[id]
│
├── contests/
│   ├── page.tsx                       [SERVER] Contest listing (active + upcoming)
│   ├── ai-art/
│   │   ├── [id]/page.tsx             [SERVER] AI art contest voting page
│   │   ├── [id]/submit/page.tsx      [SERVER] AI art submission form
│   │   └── archive/page.tsx          [SERVER] AI art archive listing
│   └── photo/
│       ├── [id]/page.tsx             [SERVER] Photo contest voting page
│       ├── [id]/submit/page.tsx      [SERVER] Photo submission form
│       └── archive/page.tsx          [SERVER] Photo archive listing
│
├── archive/
│   ├── page.tsx                       [SERVER] All archived contests (4-col grid)
│   └── [week]/page.tsx               [SERVER] Single archive detail with results + comments
│
├── artwork/[id]/page.tsx             [SERVER] Artwork detail — full image, vote panel, comments
│
├── leaderboard/page.tsx              [SERVER] All-time top artworks by vote_count
│
├── blog/
│   ├── page.tsx                       [SERVER] Blog index, ISR revalidate=3600
│   └── [slug]/page.tsx               [SERVER] Post page — generateStaticParams, Article JSON-LD
│
├── profile/
│   ├── me/page.tsx                    [SERVER] Redirects → /profile/[username]
│   └── [username]/page.tsx           [SERVER] Public profile — activity feed, submissions panel
│
├── onboarding/username/page.tsx      [SERVER] Username picker — gate for new users
│
├── join/page.tsx                      [SERVER] Artist application + subscriber sign-up (/join?track=artist|subscriber)
│
├── signin/page.tsx                    [SERVER] Sign in (GitHub OAuth + credentials)
├── reset-password/page.tsx           [SERVER] Password reset confirm page
│
├── about/page.tsx                     [SERVER] Oliver White bio + Directed Output methodology + stack + build log links; NOT in nav
├── process/page.tsx                   [SERVER] Directed Output methodology explainer
├── vs-vibe-coding/page.tsx           [SERVER] Directed Output vs vibe coding comparison
│
├── privacy/page.tsx                   [SERVER] Privacy policy
├── terms/page.tsx                     [SERVER] Terms of service
│
├── admin/                             All routes require role=admin (middleware enforced)
│   ├── page.tsx                       Overview dashboard
│   ├── contests/page.tsx             Contest list
│   ├── contests/new/page.tsx         Create contest form
│   ├── contests/[id]/page.tsx        Contest detail + artwork management
│   ├── contests/[id]/submissions/    Submission review for a specific contest
│   ├── artworks/page.tsx             All artworks
│   ├── artworks/upload/page.tsx      Upload artworks to a contest
│   ├── applications/page.tsx         Artist application review
│   ├── comments/page.tsx             Comment moderation
│   ├── submissions/page.tsx          All submissions across contests
│   └── analytics/page.tsx           Vote analytics dashboard
│
└── api/
    ├── inngest/route.ts               Inngest webhook endpoint
    ├── og/contest/[id]/route.ts      Dynamic OG image — edge runtime (outside /api/v1/ by convention)
    └── v1/                            ALL application routes use /api/v1/ prefix. Never /api/
        ├── vote/route.ts             POST — cast a main vote (submit_vote RPC)
        ├── prompt-vote/route.ts      POST — cast a prompt-forward vote (submit_prompt_vote RPC)
        ├── chat/route.ts             POST — streams Claude Haiku with contest context
        ├── notify/route.ts           POST — email subscribe (ContestNotifyBanner)
        ├── username/route.ts         POST — set username during onboarding
        ├── profile/route.ts          PATCH — update display_name, bio, website_url, is_public
        ├── profile/avatar/route.ts   POST/DELETE — upload or remove avatar
        ├── artist-application/route.ts POST — submit artist application
        ├── upload/submission/route.ts  POST — upload submission image to storage
        ├── contests/photo/submit/route.ts POST — create photo submission record
        ├── comments/route.ts         POST — submit a comment
        ├── comments/[id]/react/route.ts POST — add emoji reaction
        ├── auth/signup/route.ts      POST — email/password sign up
        ├── auth/magic-link/route.ts  POST — send magic link email
        ├── auth/reset-password/      Password reset request + confirm
        └── admin/                    All require role=admin
            ├── contests/             CRUD for contests
            ├── artworks/             Upload + manage artworks
            ├── submissions/[id]/     Approve/reject submissions
            ├── applications/         Review artist applications
            └── comments/             Moderate comments

components/
├── ui/                           Reusable primitives
│   ├── Button.tsx                [SERVER]
│   ├── Card.tsx                  [SERVER]
│   └── Skeleton.tsx              [SERVER]
│
├── layout/
│   ├── Header.tsx                [SERVER] Sticky nav — Contests, Archive, Leaderboard, Blog
│   ├── Footer.tsx                [SERVER]
│   ├── NoiseOrbs.tsx             [SERVER] Fixed noise + orb decorative layers
│   ├── MobileMenu.tsx            [CLIENT] Toggle state
│   └── UserNav.tsx               [CLIENT] Auth dropdown
│
├── home/
│   ├── VoteTicker.tsx            [CLIENT] Live vote ticker strip — replaces ArtMosaic
│   ├── StatCard.tsx              [SERVER] Individual stat card
│   ├── StepCard.tsx              [SERVER] How-it-works step card
│   ├── PostCard.tsx              [SERVER] Blog post card on homepage
│   ├── EmailCapture.tsx          [CLIENT] Inline email subscribe form
│   └── LastWinner.tsx            [SERVER] Previous contest champion strip
│
├── contest/
│   ├── ContestHeader.tsx         [SERVER] Contest badge + title + timer block
│   ├── ContestTimer.tsx          [CLIENT] useEffect countdown (days/hrs/min/sec cells)
│   ├── StatsStrip.tsx            [SERVER] Total votes + artwork count inline strip
│   ├── VoteAlert.tsx             [CLIENT] Green success banner after voting
│   ├── ArtworkCard.tsx           [CLIENT] Dark card: image + progress bar + vote + prompt-vote buttons
│   ├── ArtworkVotePanel.tsx      [CLIENT] Full vote panel on artwork detail page
│   ├── LiveVoteCount.tsx         [CLIENT] Supabase Realtime subscriber
│   ├── ContestLiveSidebar.tsx    [CLIENT] Live rankings sidebar (desktop only)
│   ├── VoteTicker.tsx            [CLIENT] Marquee ticker of recent votes below grid
│   ├── ContestNotifyBanner.tsx   [CLIENT] Inline email subscribe form on contest + archive pages
│   ├── SignInNudge.tsx           [CLIENT] Dismissible sign-in banner for anon users
│   ├── ThemeBadge.tsx            [SERVER] Theme label pill
│   └── SubmissionForm.tsx        [CLIENT] Photo/AI art submission form
│
├── archive/
│   ├── ArchiveGrid.tsx           [SERVER] 4-col grid
│   ├── ArchiveCard.tsx           [SERVER] Dark card with champion badge
│   ├── WinnerBadge.tsx           [SERVER] Amber star badge
│   └── ShareResultButton.tsx     [CLIENT] Clipboard + native share for archive results
│
├── leaderboard/
│   ├── LeaderboardList.tsx       [SERVER] Ranked list (gold/silver/bronze rows)
│   └── LeaderboardFeatured.tsx   [SERVER] Sticky right panel — all-time #1 artwork
│
├── profile/
│   ├── ProfileHeader.tsx         [SERVER] Thin wrapper → ProfileHeaderClient
│   ├── ProfileHeaderClient.tsx   [CLIENT] Banner, avatar, stats bar, edit button
│   ├── AvatarUpload.tsx          [CLIENT] Click-to-upload avatar with preview + remove
│   ├── EditProfileButton.tsx     [CLIENT] Opens EditProfileModal
│   ├── EditProfileModal.tsx      [CLIENT] Display name, bio, website, public toggle
│   ├── ActivityFeed.tsx          [CLIENT] Unified vote + comment feed with date grouping
│   ├── VoteHistory.tsx           [CLIENT] Vote history tab (grouped by contest)
│   ├── CommentHistory.tsx        [CLIENT] Comment history tab
│   └── ProfileTabs.tsx           [CLIENT] Tab switcher for VoteHistory / CommentHistory
│
└── comments/
    ├── CommentSection.tsx        [CLIENT] Per-artwork comment section shell
    ├── CommentForm.tsx           [CLIENT] Submit a comment
    ├── CommentList.tsx           [CLIENT] Renders threads with replies
    └── ReactionBar.tsx           [CLIENT] Emoji reactions on comments

components/blog/
└── BlogCarousel.tsx              [CLIENT] Swipeable carousel — touch + pointer drag, no library

components/chat/
└── ChatWidget.tsx                [CLIENT] Floating chat island — toggle button + panel, streams /api/v1/chat

app/blog/
├── page.tsx                      [SERVER] Blog index, ISR revalidate=3600, full SEO metadata
└── [slug]/
    ├── page.tsx                  [SERVER] Post page — generateStaticParams, Article JSON-LD, section renderer
    └── loading.tsx               [SERVER] Post skeleton

lib/
├── types.ts                      All shared TypeScript interfaces
├── blog.ts                       Blog post data (BlogPost type, BLOG_POSTS + BUILD_LOG_POSTS + ALL_POSTS arrays, getPostBySlug, getAllSlugs)
├── database.types.ts             Generated by Supabase CLI. Never edit by hand.
├── supabase/
│   ├── server.ts                 createClient() for Server Components
│   └── client.ts                 createBrowserClient() for Client Components
├── security/
│   └── ratelimit.ts              Upstash rate limiters (vote + admin + adminUpload)
├── validators.ts                 Zod schemas for all API inputs
├── utils.ts                      cn(), hashIP(), getClientIP()
└── logger.ts                     pino structured logger

supabase/
└── migrations/
    ├── 20240001_initial_schema.sql
    ├── 20240002_add_indexes.sql
    ├── 20240003_submit_vote_function.sql
    ├── 20240004_system_config.sql
    └── 20240005_users_table.sql

inngest/
├── client.ts
└── functions/
    ├── archive-contest.ts
    ├── create-next-contest.ts
    └── send-vote-reminder.ts
```

---

## 5. SERVER vs CLIENT COMPONENTS

**Default is Server. Only add `use client` when the component needs:**
- `useState` / `useEffect` / `useTransition` / `useRef`
- Event handlers (onClick, onChange, onSubmit)
- Browser APIs (window, document, navigator)
- Supabase Realtime subscriptions

**Hard rules:**
- `page.tsx` files are ALWAYS Server Components
- `loading.tsx` files are ALWAYS Server Components
- `error.tsx` files MUST be Client Components (Next.js enforces this)
- API `route.ts` files are always server-side
- Never use `useEffect` to fetch data — use Server Components instead
- Never add `use client` to a component that does not need it

**Client Components in this project:**
ArtworkCard, ArtworkVotePanel, ContestTimer, VoteAlert, LiveVoteCount,
ContestLiveSidebar, VoteTicker, ContestNotifyBanner, SignInNudge, SubmissionForm,
ProfileHeaderClient, AvatarUpload, EditProfileButton, EditProfileModal,
ActivityFeed, VoteHistory, CommentHistory, ProfileTabs,
CommentSection, CommentForm, CommentList, ReactionBar,
ShareResultButton, BlogCarousel, ChatWidget, VoteTicker (home),
EmailCapture, MobileMenu, UserNav, all error.tsx files

---

## 6. DATABASE SCHEMA

```sql
-- users (mirrors auth.users, stores role + profile)
id            UUID PRIMARY KEY REFERENCES auth.users(id)
email         TEXT NOT NULL UNIQUE
name          TEXT
username      TEXT UNIQUE           -- URL-safe handle, 3-30 chars [a-zA-Z0-9_-]; required after signup
display_name  TEXT                  -- optional real name shown in UI instead of username
avatar_url    TEXT
bio           TEXT
website_url   TEXT
is_public     BOOLEAN DEFAULT TRUE
password_hash TEXT
role          TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin'))
joined_at     TIMESTAMPTZ DEFAULT NOW()
created_at    TIMESTAMPTZ DEFAULT NOW()
updated_at    TIMESTAMPTZ DEFAULT NOW()

-- contests
id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4()
contest_number      INTEGER NOT NULL UNIQUE   -- sequential contest ID, admin-assigned, not tied to weeks
title               TEXT NOT NULL
submissions_open_at TIMESTAMPTZ NOT NULL      -- when photo submissions open (upcoming phase begins)
start_date          TIMESTAMPTZ NOT NULL      -- when voting opens (active phase begins)
end_date            TIMESTAMPTZ NOT NULL      -- when voting closes (archived)
status              TEXT CHECK (status IN ('upcoming', 'active', 'archived'))
contest_type        TEXT CHECK (contest_type IN ('ai_art', 'photo')) DEFAULT 'ai_art'
theme               TEXT                      -- optional theme label
theme_description   TEXT                      -- optional theme context
max_submissions     INTEGER                   -- NULL = unlimited
created_at          TIMESTAMPTZ DEFAULT NOW()

-- Contest lifecycle (three states):
-- upcoming  → submissions_open_at has passed; photo submissions accepted; voting not yet open
-- active    → start_date has passed; voting is live; no new submissions accepted
-- archived  → end_date has passed; results final

-- artworks
id            UUID PRIMARY KEY DEFAULT uuid_generate_v4()
contest_id    UUID REFERENCES contests(id)
image_url     TEXT NOT NULL
title         TEXT NOT NULL
prompt        TEXT                  -- the AI prompt or photo description
vote_count    INTEGER DEFAULT 0     -- denormalized, maintained by submit_vote RPC
prompt_score  INTEGER DEFAULT 0     -- denormalized prompt-forward vote count
display_order INTEGER               -- admin-set sort order within a contest
submitted_by  UUID REFERENCES users(id)  -- NULL = admin upload; non-null = approved submission
created_at    TIMESTAMPTZ DEFAULT NOW()
updated_at    TIMESTAMPTZ DEFAULT NOW()

-- votes
id           UUID PRIMARY KEY DEFAULT uuid_generate_v4()
artwork_id   UUID REFERENCES artworks(id)
contest_id   UUID REFERENCES contests(id)
user_id      UUID REFERENCES auth.users(id)   -- nullable: anonymous voters allowed
ip_hash      TEXT NOT NULL
email_hash   TEXT                  -- third dedup layer for authenticated users
created_at   TIMESTAMPTZ DEFAULT NOW()

-- prompt_votes  (second voting axis — "did this nail the prompt?")
id          UUID PRIMARY KEY DEFAULT uuid_generate_v4()
artwork_id  UUID REFERENCES artworks(id) ON DELETE CASCADE
contest_id  UUID REFERENCES contests(id) ON DELETE CASCADE
user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL
ip_hash     TEXT NOT NULL
created_at  TIMESTAMPTZ DEFAULT NOW()

-- submissions  (user-submitted photos/art pending admin review)
id           UUID PRIMARY KEY DEFAULT uuid_generate_v4()
contest_id   UUID REFERENCES contests(id)
user_id      UUID REFERENCES users(id)
image_url    TEXT NOT NULL
title        TEXT NOT NULL
description  TEXT
status       TEXT CHECK (status IN ('pending','approved','rejected'))
submitted_at TIMESTAMPTZ DEFAULT NOW()

-- subscribers  (email list for vote reminders + notify banner)
id           UUID PRIMARY KEY DEFAULT uuid_generate_v4()
email        TEXT NOT NULL UNIQUE
name         TEXT
is_active    BOOLEAN DEFAULT TRUE
subscribed_at TIMESTAMPTZ DEFAULT NOW()

-- artist_applications
id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4()
name                   TEXT NOT NULL
email                  TEXT NOT NULL
location               TEXT
artist_bio             TEXT NOT NULL
art_style              TEXT NOT NULL
primary_tools          TEXT[]
years_using_ai         TEXT
portfolio_url          TEXT
social_handle          TEXT
submission_title       TEXT NOT NULL
submission_prompt      TEXT NOT NULL
submission_image_url   TEXT NOT NULL
submission_image_path  TEXT NOT NULL
status                 TEXT CHECK (status IN ('pending','approved','rejected','waitlisted'))
admin_notes            TEXT
applied_at             TIMESTAMPTZ DEFAULT NOW()
reviewed_at            TIMESTAMPTZ
approved_for_contest_id UUID REFERENCES contests(id)

-- password_reset_tokens
token      TEXT PRIMARY KEY
user_id    UUID REFERENCES users(id)
expires_at TIMESTAMPTZ NOT NULL
created_at TIMESTAMPTZ DEFAULT NOW()

-- comment_reactions
id         UUID PRIMARY KEY DEFAULT uuid_generate_v4()
comment_id UUID REFERENCES comments(id) ON DELETE CASCADE
emoji      TEXT NOT NULL
ip_hash    TEXT NOT NULL
created_at TIMESTAMPTZ DEFAULT NOW()

-- system_config  (business logic constants: never hard-code these in app code)
key          TEXT PRIMARY KEY
value        TEXT NOT NULL
description  TEXT
```

**Required system_config rows:**
```
voting_cooldown_hours     = 24
artworks_per_contest      = (set per-contest by admin at creation time — no global default enforced)
contest_duration_days     = 1
max_votes_per_ip_per_day  = 1
```

**Reading config in application code:**
```typescript
const { data } = await supabase.from('system_config').select('key, value')
const config = Object.fromEntries(data.map(r => [r.key, r.value]))
// Use config.voting_cooldown_hours, not the number 24
```

Never hard-code 24 or 7 in application logic. Always read from system_config. The artwork count is set per-contest by the admin, not from system_config.

**Granting admin access:**
After first GitHub sign-in, run in Supabase SQL Editor:
```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

**Three Supabase clients — use the right one:**

| Client | Import | When to use |
| --- | --- | --- |
| `createClient()` | `@/lib/supabase/server` | Server Components and API routes that need the authenticated user's session (reads RLS policies with user context) |
| `createPublicClient()` | `@/lib/supabase/server` | Server Components using ISR (`revalidate > 0`) — no cookie access, safe for shared cache |
| `createBrowserClient()` | `@/lib/supabase/client` | Client Components only — browser-side, used for Realtime subscriptions |
| `createAdminClient()` | `@/lib/supabase/server` | API routes that need service role (bypasses RLS) — admin operations only |

Never use `createAdminClient()` in a Server Component. Never use `createBrowserClient()` in a Server Component or API route.

---

## 7. REQUIRED DATABASE INDEXES

These must exist. Always create via migration, never ad-hoc.

```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_artworks_contest_id
  ON artworks(contest_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_artworks_contest_votes
  ON artworks(contest_id, vote_count DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_votes_artwork_id
  ON votes(artwork_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_votes_ip_contest
  ON votes(ip_hash, contest_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_votes_user_contest
  ON votes(user_id, contest_id) WHERE user_id IS NOT NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_contests_status
  ON contests(status);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_contests_number_status
  ON contests(contest_number DESC, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_votes_unique_ip_contest
  ON votes(ip_hash, contest_id);

-- Leaderboard: top artworks across all archived contests
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_artworks_vote_count
  ON artworks(vote_count DESC);
```

---

## 8. DATABASE FUNCTIONS

### submit_vote — use this in /api/v1/vote. Never run sequential queries.

Replaces 5 sequential DB queries with 1 atomic transaction.
~200ms becomes ~40ms. No race conditions.

The live version of this function is migration `20240017_fix_submit_vote_ambiguous_column.sql`,
updated by migration `20240020` which removed `p_contest_id` — the function now derives
contest_id from artwork_id internally. Current signature is **4 parameters**:
- `p_artwork_id UUID`
- `p_user_id UUID DEFAULT NULL`
- `p_ip_hash TEXT`
- `p_email_hash TEXT DEFAULT NULL`

It checks three duplicate-vote vectors:
- `v.ip_hash = p_ip_hash`
- `p_user_id IS NOT NULL AND v.user_id = p_user_id`
- `p_email_hash IS NOT NULL AND v.email_hash = p_email_hash`

Always call with all four parameters. See migration file for the full canonical body.

### get_homepage_stats — replaces 3 separate COUNT queries

```sql
CREATE OR REPLACE FUNCTION get_homepage_stats()
RETURNS TABLE (
  total_votes           BIGINT,
  total_artworks        BIGINT,
  total_contests        BIGINT,
  active_id             UUID,
  active_contest_number INTEGER
) LANGUAGE plpgsql STABLE AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM votes)::BIGINT,
    (SELECT COUNT(*) FROM artworks)::BIGINT,
    (SELECT COUNT(*) FROM contests)::BIGINT,
    (SELECT id             FROM contests WHERE status = 'active' LIMIT 1),
    (SELECT contest_number FROM contests WHERE status = 'active' LIMIT 1);
END;
$$;
```

### submit_prompt_vote — atomic RPC for prompt-forward votes

Signature: `submit_prompt_vote(p_artwork_id UUID, p_user_id UUID DEFAULT NULL, p_ip_hash TEXT DEFAULT '')`

Returns: `(success BOOLEAN, error_code TEXT, prompt_score INTEGER, contest_id UUID)`

Derives contest_id from artwork_id. Checks artwork exists and contest is active. One prompt-vote per IP per artwork and one per authenticated user per artwork (enforced via unique indexes on `prompt_votes`). Increments `artworks.prompt_score`. SECURITY DEFINER, SET search_path = public, pg_temp.

---

## 9. API ROUTES

All routes under `/api/v1/`. Never `/api/`.

**Every API route must use `jsonResponse()` from `lib/logger.ts`** — never use `NextResponse.json()` directly. `jsonResponse()` automatically attaches the `X-Request-Id` header to every response for distributed tracing.

```typescript
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";

export async function POST(req: Request) {
  const requestId = generateRequestId();
  // ... logic ...
  return jsonResponse(requestId, { success: true }, { status: 200 });
}
```

**RPC error code → HTTP status mapping** — when an RPC returns `success: false`, map `error_code` to an HTTP status using a local record. Unexpected codes fall through to 500 and must be captured manually with `Sentry.captureMessage()`:

```typescript
const ERROR_MAP: Record<string, { status: number; error: string }> = {
  ALREADY_VOTED:      { status: 409, error: "You have already voted in this contest" },
  CONTEST_NOT_ACTIVE: { status: 400, error: "Contest is not active" },
  ARTWORK_NOT_FOUND:  { status: 404, error: "Artwork not found" },
};
```

**Auth failure is silent, not a thrown error** — `auth()` is wrapped in try-catch; a missing or invalid session sets user/email to null and the request continues as anonymous. This is intentional — anonymous voting is supported.

### POST /api/v1/vote

**Order of operations — never change this sequence:**
1. Parse body
2. Zod validate (reject before touching DB or Redis)
3. Hash IP
4. Upstash rate limit check
5. Call `submit_vote` RPC
6. On success: `revalidatePath`, return 200

**Request:** `{ artwork_id: string, contest_id: string }`

**Responses:**
```
200  { success: true, vote_count: number }
400  { error: "Invalid input", details: ZodError }
400  { error: "Contest is not active" }
400  { error: "Unable to verify request origin" }
404  { error: "Contest not found" } or { error: "Artwork not found" }
409  { error: "You have already voted in this contest" }
429  { error: string, reset_at: string, isAuthenticated: boolean }
500  { error: "Internal server error" }
```

---

## 10. RATE LIMITING

Limiters in `lib/ratelimit.ts`:

```typescript
// 1 vote per identity per contest per 24h
// Authenticated: keyed by email hash + contest_id
// Anonymous: keyed by ip hash + contest_id
export const voteRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(1, '24 h'),
  analytics: true,
  prefix: 'vote',
})

// 100 admin requests per minute (separate limiter, same file)
export const adminRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, '1 m'),
  analytics: true,
  prefix: 'admin',
})

// 10 admin uploads per hour
export const adminUploadRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 h'),
  analytics: true,
  prefix: 'admin_upload',
})
```

Rate limit key for votes: `email:${emailHash}:${contest_id}` for authenticated users, `ip:${ipHash}:${contest_id}` for anonymous — scoped per contest. Email hash uses `VOTE_HASH_SALT` env var.

Additional limiters in `lib/ratelimit.ts`:
- `adminRateLimit` — 100 requests per minute (prefix: `admin`)
- `adminUploadRateLimit` — 10 per hour (prefix: `admin_upload`)
- `authRateLimit` — 5 requests per 15 minutes (prefix: `auth`)
- `resetRateLimit` — 3 requests per hour (prefix: `reset`)
- `promptVoteRateLimit` — 50 per 24h (prefix: `prompt_vote`)
- `submissionRateLimit` — 5 per hour (prefix: `submission`)

---

## 11. REAL-TIME VOTE COUNTS

`LiveVoteCount.tsx` subscribes to Supabase Realtime on the `artworks` table.

```typescript
'use client'
import { useEffect, useState } from 'react'
import { createClient as createBrowserClient } from '@/lib/supabase/client'

export function LiveVoteCount({ artworkId, initialCount }: { artworkId: string; initialCount: number }) {
  const [count, setCount] = useState(initialCount)
  useEffect(() => {
    const supabase = createBrowserClient()
    const channel = supabase
      .channel(`artwork-votes-${artworkId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'artworks', filter: `id=eq.${artworkId}` },
        (payload) => setCount((payload.new as { vote_count: number }).vote_count)
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [artworkId])
  return <span>{count.toLocaleString()}</span>
}
```

---

## 12. IMAGE PIPELINE

All artwork images go through this pipeline on upload:
1. Convert to WebP (primary) + JPEG (fallback) + 300px thumbnail
2. Store all three in Supabase Storage under `/artworks/`
3. Cache header: `Cache-Control: public, max-age=31536000, immutable`

`next.config.ts` must include:
```typescript
images: {
  remotePatterns: [
    { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
    // Placeholder domains for local testing only — remove before launch:
    { protocol: 'https', hostname: 'picsum.photos' },
    { protocol: 'https', hostname: 'fastly.picsum.photos' },
    { protocol: 'https', hostname: 'images.unsplash.com' },
  ],
  formats: ['image/avif', 'image/webp'],
  minimumCacheTTL: 31536000,
}
```

Every image in a component must follow this pattern:
```typescript
<div className="relative aspect-square">
  <Image
    src={artwork.image_url}
    alt={artwork.title}
    fill
    sizes="(max-width: 768px) 50vw, 33vw"
    priority={index < 2}
    className="object-cover transition-transform duration-500 group-hover:scale-105"
  />
</div>
```

---

## 13. AUTHENTICATION

- Provider: NextAuth v5 (auth.ts, auth.config.ts)
- Methods: GitHub OAuth + Credentials (email/password)
- Session access: `auth()` in Server Components
- Middleware protects: `/admin/*` routes require session with `role: admin`

**Dual-path voting (by design):**
- Authenticated: store `user_id` + `ip_hash`
- Anonymous: store `ip_hash` only (`user_id` is nullable)

**First admin setup:**
Sign in via GitHub, then run in Supabase SQL Editor:
```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

---

## 14. SECURITY

**Every API route must have, in this order:**
1. Zod input validation
2. Upstash rate limit check
3. Auth check (if route requires it)
4. DB call via RLS client or SECURITY DEFINER function

**Middleware security headers (middleware.ts):**
```
Content-Security-Policy  (nonce-based — see below)
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
```

**CSP allowed origins** — when adding a new third-party service, update the relevant directive in `middleware.ts` AND document it here:

- `connect-src`: Supabase, Upstash, Sentry, Google Analytics, GTM, DoubleClick (`stats.g.doubleclick.net` — loaded automatically by GTM)
- `script-src`: GTM, Google Analytics (nonce-gated)
- `img-src`: Supabase storage, GitHub avatars, GTM, Google Analytics
- `font-src`: Google Fonts CDN
- `worker-src`: `blob:` — required for Next.js chunk workers

**CSP nonce flow** — middleware generates a per-request nonce and sets it as `x-nonce` header. The root layout reads this header and passes the nonce to inline scripts. Never hardcode `'unsafe-inline'` as the sole script-src — the nonce is the mechanism.

```typescript
// middleware.ts — generated per request
const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
res.headers.set("x-nonce", nonce);
// CSP uses: script-src 'nonce-${nonce}' 'unsafe-inline' ...
```

In development only, `'unsafe-eval'` is added to `script-src` to support hot reload. This does NOT apply in production.

**Onboarding exempt paths** — middleware redirects logged-in users without a username to `/onboarding/username`. The following path prefixes bypass this gate (edit `ONBOARDING_EXEMPT` in `middleware.ts` when adding new public API routes or static paths):

```text
/onboarding, /api/, /signin, /signup, /auth, /_next, /favicon, /og-image, /robots, /sitemap, /audit
```

**Admin guard** — `/admin/*` routes check `session.user.role === "admin"`. Unauthenticated → redirect to `/signin?callbackUrl=...`. Authenticated but not admin → redirect to `/`.

**IP hashing in `lib/utils.ts`:**
```typescript
import crypto from 'crypto'
export function hashIP(ip: string): string {
  return crypto.createHash('sha256').update(ip + process.env.IP_HASH_SALT).digest('hex').slice(0, 32)
}
```

Never store raw IPs. Never log raw IPs.

---

## 15. PERFORMANCE REQUIREMENTS

Core Web Vitals targets:
- LCP: less than 2.5s
- FID: less than 100ms
- CLS: less than 0.1

Rules:
- next/image for ALL images — never img tag
- priority prop on first 2 images only (LCP)
- aspect-square wrapper on every image container (prevents CLS)
- Every route has a loading.tsx skeleton
- `export const revalidate = 60` on contest, archive, and leaderboard pages
- ISR not SSR for contest pages
- Minimize Client Components — every use client adds to the JS bundle
- Fonts loaded via `next/font/google` — never a `<link>` tag in the HTML

**ISR `revalidate` values — use these specific values, nothing else:**

| Value | Use case |
| --- | --- |
| `0` | Admin pages, real-time data — no caching |
| `60` | Homepage, contest pages, leaderboard — fresh enough for live vote counts |
| `3600` | Archive pages, blog posts — content rarely changes |
| `false` (omit) | Fully static pages with no dynamic data (e.g. `/join`, `/process`) |

**`revalidatePath` after mutations** — after any write that affects a page, revalidate all URL patterns that could show stale data. For votes, always revalidate both contest type paths since the contest type isn't always known at call time:

```typescript
revalidatePath(`/contests/ai-art/${contestId}`);
revalidatePath(`/contests/photo/${contestId}`);
revalidatePath(`/`); // homepage stats
```

**`serverExternalPackages`** — packages that must run in Node.js (not the Edge runtime) are listed in `next.config.ts` under `serverExternalPackages`. Current list: `["pino", "pino-pretty", "sharp"]`. Add any new server-only native module here or it will fail to bundle.

---

## 16. STRUCTURED LOGGING

Use `lib/logger.ts` (pino) in all API routes. Never use bare console.log in production code.

```typescript
// lib/logger.ts
import pino from 'pino'
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
})
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}
```

Every API route must log: request received (with requestId), response sent (status + duration ms), errors (with stack trace).

---

## 17. CONTEST AUTOMATION (Inngest)

Inngest handles the daily cycle. Functions live in `inngest/functions/`.

`archive-contest.ts`
- Trigger: cron `0 * * * *` (hourly), guards on `end_date < now`
- Action: set status = archived, send notification emails via Resend, fire `contest/archived` event

`create-next-contest.ts`
- Trigger: event `contest/archived`
- Disabled — contest creation is fully manual via the admin dashboard. Admin assigns contest_number, title, type, start/end dates, and optional theme at creation time.

`send-vote-reminder.ts`
- Trigger: cron `0 * * * *`, guards on contests ending within 24–25 hours
- Action: email subscribed users via Resend

Business rule values (duration, cooldown) always come from system_config. Never hard-coded.
Resend client instantiated inside the handler function — never at module top level.
`inngest` and `resend` are in `serverExternalPackages` in next.config.ts.

---

## 18. LEADERBOARD

Route: `app/leaderboard/page.tsx` — Server Component, `revalidate = 60`.

Query: artworks ordered by `vote_count DESC`, joined with their contest contest_number. No pagination on initial launch — show top 20.

```typescript
const { data } = await supabase
  .from('artworks')
  .select('id, title, image_url, vote_count, artist_prompt, contest_id, contests(contest_number, title)')
  .order('vote_count', { ascending: false })
  .limit(20)
```

Layout: 2-col grid.
- Left: `LeaderboardList` — ranked rows with gold/silver/bronze styling, DM Mono rank numbers, thumbnail, title, week, vote count
- Right (sticky): `LeaderboardFeatured` — full card for all-time #1, image + stats

Rank styling:
- #1 → amber (`status.warning`)
- #2 → `#b0b0c8`
- #3 → `#c07840`
- #4+ → `text.dim`, smaller font

---

## 19. MIGRATIONS

All schema changes are migration files in `supabase/migrations/`.
Naming convention: `YYYYMMDD_description.sql` (sequential integer suffix per day if needed)
Never alter the production database directly. Always write a migration.

Current migrations (applied in order):
1. `20240001_initial_schema.sql` — contests, artworks, votes, system_config tables + RLS
2. `20240002_add_indexes.sql` — all 8 required indexes
3. `20240003_submit_vote_function.sql` — submit_vote + get_homepage_stats RPCs
4. `20240004_system_config.sql` — seeds the 4 system_config rows
5. `20240005_users_table.sql` — users table + RLS + idx_users_email
6. `20240006_schema_corrections.sql`
7. `20240007_security_fixes.sql`
8. `20240008_comments.sql` — comments table + RLS
9. `20240009_comments_ip_hash.sql`
10. `20240010_comment_reactions.sql`
11. `20240011_add_vote_count_index.sql`
12. `20240012_security_performance_fixes.sql`
13. `20240013_add_password_reset_tokens.sql`
14. `20240014_add_email_hash_to_votes.sql` — email_hash column on votes for third duplicate-vote layer
15. `20240015_user_profile_columns.sql`
16. `20240016_views_and_functions.sql`
17. `20240017_fix_submit_vote_ambiguous_column.sql` — fixes ambiguous column reference + adds p_email_hash param
18. `20240018_drop_double_increment_trigger.sql` — caught and fixed double-increment trigger bug; corrective UPDATE included
19. `20240019_vote_count_check_constraint.sql` — CHECK (vote_count >= 0) constraint on artworks
20. `20240020_submit_vote_derive_contest_id.sql` — removed p_contest_id param; function now derives contest_id from artwork_id
21. `20240021_daily_contest_two_lane_voting.sql` — two-lane voting (auth vs anon) with max_votes_per_ip_per_contest system_config key
22. `20240022_fix_submit_vote_ambiguous_contest_id.sql` — fixes error 42702: qualifies all votes/system_config column refs with table aliases to resolve ambiguity with RETURNS TABLE column named contest_id
23. `20240023_fix_submit_vote_ambiguous_vote_count.sql` — fixes error 42702: qualifies UPDATE artworks RETURNING clause with table alias to resolve ambiguity with RETURNS TABLE column named vote_count
24. `20240024_raise_anon_vote_cap.sql` — raises max_votes_per_ip_per_contest to 50; restores SET search_path = public, pg_temp on submit_vote (security regression from 20240023)
25. `20240025_add_artworks_submitted_by_fk.sql` — adds FK artworks.submitted_by → public.users; without this PostgREST cannot resolve the submitter join and the entire artworks query returns null (photo contest showed 0 artworks)
26. `20240026_multi_contest_types.sql` — adds photo contest_type support
27. `20240027_multi_vote_per_user.sql` — multi-vote UI, per-user vote caps (superseded by 20240032)
28. `20240028_artworks_submitted_by.sql` — submitted_by column population via approval route
29. `20240029_fix_contest_vote_stats_cartesian.sql` — fixes cartesian product bug in contest_vote_stats view
30. `20240030_username_required.sql` — username column on users, unique index, format constraint, onboarding gate
31. `20240031_prompt_forward_voting.sql` — prompt_score counter + prompt_votes table + submit_prompt_vote RPC
32. `20240032_revert_to_one_vote_per_user.sql` — rewrites submit_vote RPC to enforce single-vote rule; creates idx_votes_unique_ip_contest; sets system_config caps to 1. Required cleanup of duplicate votes before applying.
33. `20240033_add_unique_user_contest_index.sql` — adds idx_votes_unique_user_contest (user_id, contest_id WHERE user_id IS NOT NULL); applied separately after 20240032 due to mid-migration failure.

---

## 20. TESTING PATTERNS

Write tests first, then write code to pass them.

Playwright E2E (`e2e/` directory):
- Full voting flow: page load, select artwork, submit vote, see confirmation toast
- Rate limit flow: vote, attempt second vote, see 429 message
- Archive flow: navigate past contest, see final results
- Leaderboard: page loads, top artwork appears at rank 1

Vitest unit tests (`__tests__/` directory):
- submit_vote edge cases (already voted, inactive contest, missing artwork)
- Zod schema validation (valid inputs + all invalid cases)
- hashIP utility

---

## 21. CURRENT BUILD STATUS

**Built and working:**
- NextAuth v5 (GitHub OAuth + Credentials + magic link email)
- Supabase schema with RLS policies (19 migrations applied)
- Security headers in middleware (CSP, HSTS, X-Frame-Options, Permissions-Policy)
- IP hashing utility (`lib/utils.ts`); email hashing in `lib/ratelimit.ts`
- Vercel deployment pipeline
- `/api/v1/vote` route — correct path, atomic RPC, op order per spec
- Rate limiting (`lib/ratelimit.ts`) — 5 limiters (vote, admin, adminUpload, auth, reset)
- `lib/logger.ts` — pino, all API routes use it
- Three-client Supabase setup: `createClient()` (cookie), `createPublicClient()` (no-cookie, ISR-safe), `createAdminClient()` (service role)
- UI components: ArtworkGrid, ArtworkCard, LiveVoteCount, ArchiveGrid, ArchiveCard, WinnerBadge, Button, Card, Skeleton
- Full homepage, contest page, archive page, leaderboard page — all built and live
- About page (`/about`) — Oliver White bio, Directed Output methodology, stack, build log links; JSON-LD `Person` schema; NOT in main nav
- loading.tsx skeletons for all routes
- Inngest automation (archive, create-next, vote-reminder)
- Vitest unit tests (7 test files) + Playwright E2E (6 spec files)
- Admin dashboard (overview, contests, artworks, analytics)
- Artist application system (`/join?track=artist`)
- User profiles with activity feeds and avatar uploads
- Comments system with reactions and IP-hash moderation
- Password reset flow with token table
- CI/CD pipeline: `.github/workflows/ci.yml` — type-check → lint → unit tests → build → Playwright E2E, two jobs, concurrency cancel-in-progress
- JSON-LD structured data on homepage
- ChatWidget — floating assistant on all pages, streams Claude Haiku via /api/v1/chat with live contest context
- Directed Output brand layer: new homepage (no redirect), `/process`, `/vs-vibe-coding` pages
- `BUILD_LOG_POSTS` in `lib/blog.ts` — technical build log posts; `ALL_POSTS` combines with `BLOG_POSTS`
- Live contest sidebar with vote rankings and vote ticker
- Username handles + onboarding gate (`/onboarding/username`)
- User profiles at `/profile/[username]` — activity feed, avatar upload, edit modal
- Prompt-forward voting — second axis (`prompt_score`) separate from `vote_count`; `submit_prompt_vote` RPC; `prompt_votes` table
- Dynamic OG images at `/api/og/contest/[id]` — edge runtime, ImageResponse
- Artist application system at `/join?track=artist`
- `ShareResultButton` — clipboard + native share on archive pages
- `SignInNudge` — dismissible banner for anon users on active contest pages
- `ContestNotifyBanner` — email subscribe form on contest + archive pages
- Artwork detail pages at `/artwork/[id]`
- Middleware admin protection: unauthenticated → `/signin`, non-admin → `/`
- `X-Request-Id` forwarded on all API responses via `jsonResponse()` in `lib/logger.ts`
- Vercel Analytics wired into root layout

**Known gaps:**

1. Some non-thrown RPC error paths (success: false rows) are not automatically captured by Sentry — manual `captureMessage` needed in those branches
2. Sitemap `as const` on ternary (TypeScript error, runtime is fine — low priority)

---

## 22. ENVIRONMENT VARIABLES

Required in all three environments (local, preview, production):
```
NEXTAUTH_URL
NEXTAUTH_SECRET
GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
IP_HASH_SALT
VOTE_HASH_SALT
SENTRY_DSN
RESEND_API_KEY
INNGEST_SIGNING_KEY
INNGEST_EVENT_KEY
LOG_LEVEL
ANTHROPIC_API_KEY
NEXT_PUBLIC_GA_MEASUREMENT_ID
```

Local dev: `.env.local` — never commit this file.

---

## 23. WHAT NEVER TO DO

- Never use img tag — always next/image
- Never fetch data in a Client Component with useEffect — use Server Components
- Never add use client unless the component genuinely requires it
- Never create API routes at /api/ — always /api/v1/
- Never run sequential DB queries in the vote endpoint — use submit_vote RPC
- Never hard-code 24, 7 or other business constants — read from system_config; artwork count is per-contest
- Never store or log raw IP addresses — always hash first with IP_HASH_SALT
- Never commit .env.local
- Never use any in TypeScript
- Never use console.log in API routes — use logger from lib/logger.ts
- Never alter the database directly — always write a migration file
- Never change nav labels without updating Section 3 of this file
- Never use apostrophes in JSX text or component string values
- Never use a CDN link tag for fonts — always next/font/google
- Never hard-code hex values in components — always use CSS custom properties from globals.css (`var(--color-*)`)
- Never write repeated inline link styles — use `.link-inline` from globals.css for inline body links
- Never instantiate Resend at module top level — always inside the handler function

---

## 24. CSS ARCHITECTURE AND UTILITY CLASSES

All design tokens are CSS custom properties in `app/globals.css` under `@theme {}`. This is the single source of truth — not `tailwind.config.ts` (which does not exist).

**Token naming convention:**

- `--color-bg-*` — page and surface backgrounds
- `--color-border-*` — border styles (subtle, mid, strong)
- `--color-purple-*` — primary accent and its alpha variants
- `--color-text-*` — text hierarchy (default, muted, dim)
- `--color-status-*` — success / error / warning, each with `-dim` and `-border` variants
- `--color-rank-*` — leaderboard gold/silver/bronze
- `--color-card-accent-*` — cycled artwork card accents (0–5) with `-border`, `-shadow`, `-dim` variants
- `--color-stack-*-icon` / `-hover` — about page stack card hover states
- `--color-join-*` — artist application page warm palette (self-contained)
- `--color-profile-*` — profile page specific tokens

**Rules:**

- Always use `var(--color-*)` — never hardcode hex or rgba values in components
- Alpha variants that repeat (e.g. `rgba(167,139,250,0.35)`) belong in globals.css as a named token or utility class, not inline
- New tokens go in `globals.css` — add them to the correct named group with a comment
- Adding a token that does not fit an existing group: add a new comment-labelled group in `globals.css`

**Established utility classes in globals.css:**

| Class | Purpose |
| --- | --- |
| `.shell` | Max-width wrapper (1140px, centred, responsive padding) |
| `.animate-page` | Page entrance animation (opacity + translateY, 0.35s) |
| `.animate-card` | Card entrance animation (staggered via `--card-delay`) |
| `.animate-slide-down` | Slide-down for vote alerts |
| `.link-inline` | Inline body link style — `color: purple-light`, underline with 35% alpha tint |
| `.grid-stats` | Responsive 3-col stats grid |
| `.grid-2` / `.grid-3` | Responsive 2 and 3-col content grids |
| `.grid-about` / `.grid-about-reverse` | About page sidebar layouts |
| `.grid-artwork-detail` | Artwork detail page image + sidebar |
| `.grid-comment-fields` | 2-col comment name/email fields |
| `.nav-links` / `.nav-mobile-btn` | Nav desktop/mobile visibility toggles |
| `.admin-grid` / `.admin-sidebar` / `.admin-mobile-nav` | Admin layout |
| `.blog-post-row` | Blog index row hover (border + background) |
| `.photo-contest-card` | Photo contest card hover border |
| `.stack-card` | About page stack card hover (uses `--card-hover-border` CSS var) |
| `.vote-ticker-track` | Marquee ticker animation |
| `.contest-grid-texture` | Fixed grid texture overlay on contest pages |

**When to add a new utility class vs inline style:**

- Repeated identical style across 2+ components → utility class in globals.css
- Hover/focus/active states that cannot be expressed in inline styles → utility class
- One-off layout or unique component style → inline style is fine

---

## 25. INTERNAL LINKING STANDARDS

Every page must have at least one outbound link to another section of the site. No dead ends.

**Canonical link map — maintained here, enforced in code:**

| Page | Must link to |
| --- | --- |
| `/` | `/blog`, `/process`, `/contests`, `/about` |
| `/about` | `/process`, `/contests`, `/blog` |
| `/blog` | `/blog/[slug]` per post |
| `/blog/[slug]` | `/blog` (back), `/about` (footer), `/contests` or `/archive` (PlatformStrip) |
| `/process` | `/vs-vibe-coding`, `/blog` |
| `/vs-vibe-coding` | `/process`, `/blog` |
| `/contests` | `/contests/[type]/[id]` per contest |
| `/contests/[type]/[id]` | `/archive` (results), `/contests` (back) |
| `/archive` | `/contests/[type]/[id]` per card |
| `/archive/[week]` | `/archive` (back), active contest (CTA strip, conditional) |
| `/leaderboard` | `/contests` (vote CTA), `/blog` (build log) |
| `/artwork/[id]` | Contest page it belongs to |
| `/profile/[username]` | Artwork and contest pages via activity feed |

**CTA strip pattern** — used on dead-end pages to route users back into the funnel:

```tsx
// Purple dim background, border-mid border, flex row, wraps on mobile
// Left: label (DM Mono uppercase, purple-light) + description (text-muted)
// Right: primary button → /contests, optional secondary → /blog
// See /leaderboard and /archive/[week] for reference implementations
```

**Inline body links** — always use `.link-inline` class, never inline styles:

```tsx
<Link href="/about" className="link-inline">Oliver White</Link>
```

**Featured posts on homepage** — homepage reads `ALL_POSTS.filter((p) => p.featured)`. To feature a post, add `featured: true` to its entry in either `BLOG_POSTS` or `BUILD_LOG_POSTS` in `lib/blog.ts`. The homepage falls back to `ALL_POSTS.slice(0, 3)` if nothing is featured.

**When adding a new page:**

1. Add it to the link map table above
2. Identify which existing pages should link to it and add those links
3. Ensure the new page itself links to at least one other page
4. Update `app/sitemap.ts` to include the new route

---

## 26. SEO AND AEO REQUIREMENTS

**This is critical. Every page must have all of these.**

### Per-page checklist
- `generateMetadata()` or `export const metadata` with: `title`, `description`, `alternates.canonical`, `openGraph` (title, description, url, siteName, images, type), `twitter` (card, title, description, images)
- Canonical URL always uses `SITE_URL` from `lib/site.ts` — never hardcoded
- `<h1>` on every page — exactly one, above the fold, contains the primary keyword
- Heading hierarchy: h1 → h2 → h3 — never skip levels
- JSON-LD structured data via `<JsonLd data={...} />` component:
  - Homepage: `WebSite` + `Organization`
  - Contest page: `Event`
  - Blog post: `Article` with `author`, `datePublished`, `publisher`
  - About page: `Person`
- `alt` text on every `<Image>` — descriptive, not "image" or filename
- Sitemap: `app/sitemap.ts` must include every public route. Blog posts auto-included from `BLOG_POSTS` array.
- Robots: `app/robots.ts` — disallow `/admin/` and `/api/`

### AEO (Answer Engine Optimization)
AEO targets AI assistants (ChatGPT, Gemini, Perplexity, Claude) that synthesize answers from web content. Rules:

- **Headings are questions or declarative statements** — "How the vote RPC works", not "Details"
- **Lead with the answer** — first paragraph of every section states the conclusion, then explains. Never bury the lede.
- **Use tables** for comparisons, specs, and option lists — AI models extract tables well
- **Use callouts** (info/warning/tip) for the single most important fact in each section
- **Code blocks** for all implementation details — labeled with language
- **Metric grids** for quantitative claims — specific numbers, not vague adjectives
- **No orphan facts** — every claim has context in the same section. AI models don't read footnotes.

### Blog post structure (lib/blog.ts)
Posts use a typed `BlogSection[]` array — not raw markdown. Available section types:
- `paragraph` — body text
- `heading` — h2 or h3 only
- `code` — labeled with language
- `table` — headers + rows (use for comparisons, not lists)
- `callout` — info / warning / success / tip
- `list` — ordered or unordered
- `metric-grid` — 2–4 stat tiles (value + label + sub)
- `comparison` — two-column left/right (red vs green)
- `divider` — visual break

Blog posts are in `lib/blog.ts`. Post pages are static (`generateStaticParams`). Sitemap auto-includes all slugs.

### Navigation
Blog IS in the main nav as `Blog` (added in feat/directed-output). Also linked from:

- Homepage: build log post cards and "Read the blog →" CTA
- About page (`/about`): carousel + "All N posts →" links in the stack section; also linked from homepage footer area
- Blog index: linked from about via "← Back to About"

---

## 25. BLOG CONTENT RULES

Posts in `lib/blog.ts` must:
- Have a `slug` that matches the URL exactly (`/blog/[slug]`)
- Have a `publishedAt` in `YYYY-MM-DD` format
- Have `readingTime` as an integer (minutes) — estimate 200 words/minute
- Have at least 6 `sections` — mix of paragraph, heading, code/table/callout
- Have `tags` from the established TAG_TEXT/TAG_COLORS palette in blog components (adding a new tag requires updating both BlogCarousel.tsx and app/blog/page.tsx)
- `byline: "Oliver White"` is rendered from the post page template — never add it to section content
- Never reference "this blog post" or "as I mentioned" — write as if the reader arrived cold from a search result

---

## 26. COMMANDS

```bash
npm run dev
npm run build
npm run lint
npm test                   # vitest unit tests
npm run test:e2e           # playwright e2e
npx tsc --noEmit
npm audit
npx supabase db push
npx supabase db reset
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/database.types.ts
npx inngest-cli@latest dev  # local inngest dev server (no keys needed locally)
```

---

*Update this file when any architectural decision changes.
An outdated CLAUDE.md causes drift. An accurate CLAUDE.md prevents it.*
