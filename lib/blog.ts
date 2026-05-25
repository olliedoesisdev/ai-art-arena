export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  readingTime: number; // minutes
  tags: string[];
  featured?: true;
  sections: BlogSection[];
}

export type BlogSection =
  | { type: "paragraph"; content: string }
  | { type: "heading"; level: 2 | 3; content: string }
  | { type: "code"; language: string; content: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "callout"; variant: "info" | "warning" | "success" | "tip"; content: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "divider" }
  | { type: "metric-grid"; items: { label: string; value: string; sub?: string }[] }
  | { type: "comparison"; left: { label: string; items: string[] }; right: { label: string; items: string[] } };

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "nextauth-session-jwt-race-condition-nextjs-16",
    title: "Three bugs, one session: fixing a NextAuth v5 race condition, Next.js 16 async params, and broken contest URLs",
    excerpt: "Submitting a username left the app stuck on the onboarding page with no way to proceed — and the fix exposed two more routing bugs hiding in the same codebase. Here is exactly what broke and why.",
    publishedAt: "2026-05-25",
    readingTime: 7,
    tags: ["Next.js", "Authentication", "Architecture", "Deployment"],
    featured: true,
    sections: [
      {
        type: "paragraph",
        content: "A user submits their username handle. The API saves it to the database. The button disables. And then nothing happens. The form just sits there — no error, no redirect, no way to click anything. The only way out is a hard browser refresh, which dumps you back on the same page. Three separate bugs, diagnosed in a single session, all from reading network responses rather than logs.",
      },
      {
        type: "heading",
        level: 2,
        content: "Bug one: NextAuth v5 session.update() does not touch the JWT cookie",
      },
      {
        type: "paragraph",
        content: "The onboarding page called session.update() from useSession() after a successful API response, then navigated to the homepage. The intent was clear: tell NextAuth the username is now set, then redirect. The middleware guard checks session.user.username — if it is null, redirect back to onboarding. The assumption was that update() would refresh the JWT cookie so the middleware would see the new value.",
      },
      {
        type: "paragraph",
        content: "That assumption is wrong. NextAuth v5 update() is a client-side only operation. It updates the in-memory session object that React components read via useSession(). It makes no HTTP request. It writes nothing to the server. The HTTP-only JWT cookie — the thing middleware reads — is completely unchanged.",
      },
      {
        type: "callout",
        variant: "warning",
        content: "NextAuth v5 useSession().update() updates the client-side React session cache only. It does not refresh the JWT cookie. Any middleware or server-side code that reads the session will still see the pre-update token until the next full HTTP request triggers the jwt callback.",
      },
      {
        type: "paragraph",
        content: "So when window.location.href fired and the browser hit the homepage, middleware called auth(), read the JWT cookie, found username: null, and redirected straight back to /onboarding/username. The user never left. The form appeared to reset. The button sat there disabled. Infinite loop, invisible to the user as anything other than the page not working.",
      },
      {
        type: "heading",
        level: 2,
        content: "The JWT callback already had the fix built in",
      },
      {
        type: "paragraph",
        content: "The auth.ts jwt callback has three conditions that trigger a database re-fetch. The third one is the key:",
      },
      {
        type: "code",
        language: "typescript",
        content: `// auth.ts
async jwt({ token, user, trigger }) {
  if (
    user?.email ||           // initial sign-in
    trigger === "update" ||  // explicit client-side update()
    (token.dbId && token.username === null)  // ← fires on every request when username not yet set
  ) {
    const { data } = await supabase
      .from("users")
      .select("id, role, username")
      .eq("id", token.dbId)
      .single();
    token.username = data?.username ?? null;
  }
  return token;
}`,
      },
      {
        type: "paragraph",
        content: "The third condition — token.dbId exists but token.username is null — was designed exactly for this scenario. It fires on every incoming request while a user is signed in but has not completed onboarding. This means the fix required no changes to the JWT callback at all. The mechanism was already there.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// Before — onboarding/username/page.tsx
import { useSession } from "next-auth/react";

const { update } = useSession();

if (res.ok) {
  await update({ username }); // updates client cache only, not the cookie
  window.location.href = "/"; // middleware sees stale JWT, redirects back
}

// After
if (res.ok) {
  // jwt callback's token.username === null guard re-fetches from DB on next request
  window.location.replace("/"); // replace() also removes onboarding from browser history
}`,
      },
      {
        type: "callout",
        variant: "tip",
        content: "window.location.replace() vs href: both trigger a full HTTP request (required for the JWT callback to run). replace() also removes the onboarding page from browser history, so the back button skips it. Always use replace() for one-way gate redirects.",
      },
      {
        type: "heading",
        level: 2,
        content: "Bug two: Next.js 16 made params a Promise and one route missed the migration",
      },
      {
        type: "paragraph",
        content: "In Next.js 15, params and searchParams in Server Components became asynchronous — they return a Promise, not a plain object. Every dynamic route in this project had already been updated to the new pattern except one: app/archive/[week]/page.tsx. Accessing params.week synchronously in Next.js 16 throws a runtime error that the nearest error boundary catches silently.",
      },
      {
        type: "table",
        headers: ["Route", "Pattern", "Status"],
        rows: [
          ["app/contests/ai-art/[id]/page.tsx", "params: Promise<{ id: string }>", "Correct"],
          ["app/contests/photo/[id]/page.tsx", "params: Promise<{ id: string }>", "Correct"],
          ["app/artwork/[id]/page.tsx", "params: Promise<{ id: string }>", "Correct"],
          ["app/blog/[slug]/page.tsx", "params: Promise<{ slug: string }>", "Correct"],
          ["app/profile/[username]/page.tsx", "params: Promise<{ username: string }>", "Correct"],
          ["app/archive/[week]/page.tsx", "params: { week: string }", "Bug — synchronous access"],
        ],
      },
      {
        type: "code",
        language: "typescript",
        content: `// Before — app/archive/[week]/page.tsx
type Props = { params: { week: string } };

export async function generateMetadata({ params }: Props) {
  const week = params.week; // throws in Next.js 16
}

export default async function ArchiveWeekPage({ params }: Props) {
  const week = parseInt(params.week, 10); // throws in Next.js 16
}

// After
type Props = { params: Promise<{ week: string }> };

export async function generateMetadata({ params }: Props) {
  const { week } = await params;
}

export default async function ArchiveWeekPage({ params }: Props) {
  const { week: weekStr } = await params;
  const week = parseInt(weekStr, 10);
}`,
      },
      {
        type: "paragraph",
        content: "The fix is mechanical — update the type signature and await the params object. The reason for destructuring to weekStr in the page function rather than directly to week is that parseInt produces a number, and having two consts named week in the same scope (the string from params and the parsed integer) would require one to shadow the other. weekStr makes the types explicit.",
      },
      {
        type: "heading",
        level: 2,
        content: "Bug three: the correct URL was computed but never used",
      },
      {
        type: "paragraph",
        content: "The archive page links to past contests. Both an ai_art contest and a photo contest were archived. The archive cards were linking to /archive/1 and /archive/2 — the contest number — instead of /contests/photo/{uuid} or /contests/ai-art/{uuid}. The same bug appeared in the LastWinner component on the homepage.",
      },
      {
        type: "callout",
        variant: "info",
        content: "LastWinner already computed the correct path — typePath was declared from contestType on line 17. It just was never used in the href. The component had all the information it needed and linked somewhere else entirely.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// ArchiveCard.tsx — before
<Link href={\`/archive/\${contest.contest_number}\`}>

// ArchiveCard.tsx — after
const contestPath = contest.contest_type === "photo"
  ? \`/contests/photo/\${contest.id}\`
  : \`/contests/ai-art/\${contest.id}\`;

<Link href={contestPath}>

// LastWinner.tsx — before
const typePath = contestType === "photo" ? "photo" : "ai-art"; // computed, never used
<Link href={\`/archive/\${contestNumber}\`}>

// LastWinner.tsx — after
const typePath = contestType === "photo" ? "photo" : "ai-art";
const contestPath = \`/contests/\${typePath}/\${artwork.contest_id}\`;
<Link href={contestPath}>`,
      },
      {
        type: "paragraph",
        content: "The archive page query also did not include contest_type in the select, so ArchiveCard had no way to build the correct URL even after the href was fixed. That required adding contest_type to the Supabase select alongside the existing id field.",
      },
      {
        type: "heading",
        level: 2,
        content: "Diagnosed entirely from a network response, no logs required",
      },
      {
        type: "paragraph",
        content: "None of these bugs produced Sentry events or Vercel function logs. The archive page bug in particular looked like a hanging Suspense boundary — the loading skeleton rendered but the page content never streamed in. The diagnosis came from opening the Network tab, clicking the /archive/1 request, and reading the raw RSC payload in the Response tab.",
      },
      {
        type: "paragraph",
        content: "The payload showed the archive listing page metadata — title: Archive, canonical: /archive — rendering at the /archive/1 URL. The [week] page generateMetadata had never run. That proved the page component was throwing before it could produce output, not hanging. The async params fix resolved it. The ISR cache theory (that a stale error response was being served) turned out to be a red herring — the wrong URL in ArchiveCard was the actual problem, and the [week] page crash was a separate bug that happened to coexist.",
      },
      {
        type: "callout",
        variant: "info",
        content: "When a Next.js page appears to hang in a Suspense boundary, check the raw RSC payload in the Network tab before assuming a DB or cache issue. If the metadata in the response belongs to a parent route rather than the current route, the page component is throwing before generateMetadata runs.",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Bugs fixed", value: "3", sub: "one session" },
          { label: "Files changed", value: "4", sub: "ArchiveCard, LastWinner, [week], onboarding" },
          { label: "Lines removed", value: "5", sub: "net deletion — update() call + import" },
          { label: "Logs consulted", value: "0", sub: "diagnosed from Network tab only" },
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "The pattern all three bugs share",
      },
      {
        type: "paragraph",
        content: "Each bug was a gap between what the code appeared to do and what it actually did. session.update() looked like it updated the session — it updated a cache. params.week looked like a string property — it was a Promise. typePath looked like it was being used in the href — it was declared and ignored. None of these required deep debugging tools. They required reading the mechanism, not just the symptom. That is the core of Directed Output: before reaching for a workaround, understand what the thing you are calling actually does.",
      },
    ],
  },

  {
    slug: "submit-vote-postgresql-race-condition",
    title: "PostgreSQL SECURITY DEFINER functions: atomic votes, 80% latency reduction, zero race conditions",
    excerpt: "Five sequential database queries in a vote handler create a TOCTOU race condition and ~200ms latency. A single SECURITY DEFINER function eliminates both — one atomic transaction, ~40ms, no interleaving possible.",
    publishedAt: "2026-05-10",
    readingTime: 9,
    tags: ["PostgreSQL", "Supabase", "Performance", "Concurrency"],
    sections: [
      {
        type: "paragraph",
        content: "Five sequential database queries in a vote handler create a TOCTOU race condition. Two requests arriving at the same millisecond both pass the duplicate-vote check, both insert a vote row, and one user gets counted twice. A single SECURITY DEFINER function eliminates this — one atomic transaction that cannot be interleaved with anything else.",
      },
      {
        type: "paragraph",
        content: "It worked fine in testing. It would have worked fine in production — right up until two users clicked the vote button at the same millisecond.",
      },
      {
        type: "heading",
        level: 2,
        content: "The race condition hiding in plain sight",
      },
      {
        type: "paragraph",
        content: "Here's what the sequential approach actually looked like in Node.js:",
      },
      {
        type: "code",
        language: "typescript",
        content: `// ❌ The naive approach — five round trips, one race condition
const { data: contest } = await supabase
  .from('contests').select('status').eq('id', contestId).single();

if (contest.status !== 'active') return { error: 'CONTEST_NOT_ACTIVE' };

const { data: artwork } = await supabase
  .from('artworks').select('id').eq('id', artworkId).eq('contest_id', contestId).single();

if (!artwork) return { error: 'ARTWORK_NOT_FOUND' };

const { data: existingVote } = await supabase
  .from('votes').select('id').eq('ip_hash', ipHash).eq('contest_id', contestId).single();

if (existingVote) return { error: 'ALREADY_VOTED' };

// 🕳️  Gap here — another request can slip through between this check and the insert
await supabase.from('votes').insert({ artwork_id, contest_id, ip_hash });
await supabase.from('artworks').update({ vote_count: artwork.vote_count + 1 }).eq('id', artworkId);`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "The window between 'check for existing vote' and 'insert the vote' is a classic TOCTOU (time-of-check to time-of-use) race. Two requests arriving simultaneously both pass the duplicate check, both insert a vote row, and one user gets counted twice.",
      },
      {
        type: "paragraph",
        content: "In practice, with a small user base, this race fires rarely. But 'rarely' is not 'never', and corrupted vote counts are exactly the kind of silent data integrity bug that's hard to detect and impossible to retroactively fix cleanly.",
      },
      {
        type: "heading",
        level: 2,
        content: "The fix: one atomic PostgreSQL function",
      },
      {
        type: "paragraph",
        content: "PostgreSQL has a feature that most application developers never reach for: SECURITY DEFINER functions. A function marked SECURITY DEFINER executes with the permissions of the function owner — not the calling user — and critically, runs as a single atomic database transaction. No other query can interleave with it.",
      },
      {
        type: "code",
        language: "sql",
        content: `CREATE OR REPLACE FUNCTION public.submit_vote(
  p_artwork_id  UUID,
  p_contest_id  UUID,
  p_user_id     UUID,
  p_ip_hash     TEXT,
  p_email_hash  TEXT DEFAULT NULL
) RETURNS TABLE (
  success    BOOLEAN,
  error_code TEXT,
  vote_count INTEGER
) LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_contest_status TEXT;
  v_artwork_exists BOOLEAN;
  v_already_voted  BOOLEAN;
  v_new_count      INTEGER;
BEGIN
  -- Single read: check contest, artwork, and all three duplicate-vote vectors atomically
  SELECT
    c.status,
    EXISTS(SELECT 1 FROM artworks a WHERE a.id = p_artwork_id AND a.contest_id = p_contest_id),
    EXISTS(
      SELECT 1 FROM votes v WHERE v.contest_id = p_contest_id
      AND (
        v.ip_hash    = p_ip_hash
        OR (p_user_id    IS NOT NULL AND v.user_id    = p_user_id)
        OR (p_email_hash IS NOT NULL AND v.email_hash = p_email_hash)
      )
    )
  INTO v_contest_status, v_artwork_exists, v_already_voted
  FROM contests c WHERE c.id = p_contest_id;

  -- Early returns — no writes happen if any check fails
  IF v_contest_status IS NULL  THEN RETURN QUERY SELECT FALSE, 'CONTEST_NOT_FOUND'::TEXT,  0; RETURN; END IF;
  IF v_contest_status != 'active' THEN RETURN QUERY SELECT FALSE, 'CONTEST_NOT_ACTIVE'::TEXT, 0; RETURN; END IF;
  IF NOT v_artwork_exists      THEN RETURN QUERY SELECT FALSE, 'ARTWORK_NOT_FOUND'::TEXT,  0; RETURN; END IF;
  IF v_already_voted           THEN RETURN QUERY SELECT FALSE, 'ALREADY_VOTED'::TEXT,       0; RETURN; END IF;

  INSERT INTO votes (artwork_id, contest_id, user_id, ip_hash, email_hash)
  VALUES (p_artwork_id, p_contest_id, p_user_id, p_ip_hash, p_email_hash);

  -- Alias table to avoid ambiguity with the RETURNS TABLE column 'vote_count'
  UPDATE artworks AS aw
  SET vote_count = aw.vote_count + 1
  WHERE aw.id = p_artwork_id
  RETURNING aw.vote_count INTO v_new_count;

  RETURN QUERY SELECT TRUE, NULL::TEXT, v_new_count;
END;
$$;`,
      },
      {
        type: "heading",
        level: 2,
        content: "The ambiguous column bug that bit me in production",
      },
      {
        type: "paragraph",
        content: "Writing this function taught me something PostgreSQL does not make obvious. When your RETURNS TABLE declaration includes a column named vote_count, and your function body does UPDATE artworks ... RETURNING vote_count, PostgreSQL cannot tell whether you mean the table column or the output column. It throws ERROR 42702: column reference is ambiguous — and every single vote submission returns a 500.",
      },
      {
        type: "callout",
        variant: "info",
        content: "Fix: alias the table in the UPDATE clause. `UPDATE artworks AS aw SET vote_count = aw.vote_count + 1 ... RETURNING aw.vote_count` — now PL/pgSQL has no ambiguity.",
      },
      {
        type: "heading",
        level: 2,
        content: "Three layers of duplicate-vote detection",
      },
      {
        type: "paragraph",
        content: "A single IP hash is not enough to prevent duplicate voting. VPNs reset IPs. Shared networks mean one IP covers hundreds of users. The function checks three independent vectors simultaneously:",
      },
      {
        type: "table",
        headers: ["Layer", "Key", "Covers", "Weakness"],
        rows: [
          ["IP hash", "hashIP(clientIP) + contest_id", "Anonymous visitors, most casual cases", "VPNs, shared networks (offices, universities)"],
          ["User ID", "auth.users.id + contest_id", "Any signed-in user regardless of IP", "Requires the user to have an account"],
          ["Email hash", "HMAC(email, VOTE_HASH_SALT) + contest_id", "Users who sign in from different devices/IPs", "Only catches authenticated users"],
        ],
      },
      {
        type: "paragraph",
        content: "The email hash uses a separate VOTE_HASH_SALT environment variable — not the IP hash salt. This matters: if the same salt is used for both, a compromised salt exposes both hashing schemes simultaneously.",
      },
      {
        type: "heading",
        level: 2,
        content: "Performance: before and after",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Before (5 queries)", value: "~200ms", sub: "sequential round trips" },
          { label: "After (1 RPC)", value: "~40ms", sub: "single atomic transaction" },
          { label: "Latency reduction", value: "80%", sub: "p50 vote endpoint" },
          { label: "Race condition risk", value: "0", sub: "eliminated by atomicity" },
        ],
      },
      {
        type: "paragraph",
        content: "The improvement comes from two sources: fewer network round trips between the application server and database, and the query planner executing the entire check-and-write sequence inside a single transaction without interleaving I/O.",
      },
      {
        type: "heading",
        level: 2,
        content: "Calling the function from Next.js",
      },
      {
        type: "code",
        language: "typescript",
        content: `const { data, error } = await supabase.rpc('submit_vote', {
  p_artwork_id:  artworkId,
  p_contest_id:  contestId,
  p_user_id:     session?.user?.id ?? null,
  p_ip_hash:     hashIP(clientIP),
  p_email_hash:  session?.user?.email ? hashEmail(session.user.email) : null,
});

if (error) {
  logger.error({ requestId, error }, 'submit_vote rpc failed');
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

const row = data?.[0];
if (!row?.success) {
  const statusMap: Record<string, number> = {
    CONTEST_NOT_FOUND:  404,
    CONTEST_NOT_ACTIVE: 400,
    ARTWORK_NOT_FOUND:  404,
    ALREADY_VOTED:      409,
  };
  return NextResponse.json(
    { error: row?.error_code ?? 'Unknown error' },
    { status: statusMap[row?.error_code ?? ''] ?? 500 }
  );
}

revalidatePath(\`/contest/\${contestId}\`);
return NextResponse.json({ success: true, vote_count: row.vote_count });`,
      },
      {
        type: "paragraph",
        content: "The RPC returns a typed row — success boolean, error_code string, vote_count integer. The application maps error codes to HTTP status codes explicitly, so every error case has a documented, testable response shape.",
      },
      {
        type: "callout",
        variant: "success",
        content: "If you're writing sequential database queries inside a request handler, ask whether a single SECURITY DEFINER function could replace them. You'll get atomicity, performance, and a cleaner error model — all in one change.",
      },
    ],
  },

  {
    slug: "nextjs-server-client-split",
    title: "Next.js App Router: when to use Server Components vs Client Components (with real examples)",
    excerpt: "Using createClient() with cookies() inside a revalidate=60 page silently breaks ISR. Here's the three-client Supabase setup that keeps Server Components server-rendered, CDN-cached correctly, and the use client boundary deliberate.",
    publishedAt: "2026-05-09",
    readingTime: 8,
    tags: ["Next.js", "App Router", "Performance", "Architecture"],
    sections: [
      {
        type: "paragraph",
        content: "In Next.js App Router, the decision of where to put 'use client' is an architectural decision, not a performance one. Performance is a side effect. The real constraint is this: code marked 'use client' — and everything it imports — gets bundled and sent to the browser. Server Components never do. That separation is what makes the three-client Supabase setup necessary.",
      },
      {
        type: "heading",
        level: 2,
        content: "The problem with the old model",
      },
      {
        type: "paragraph",
        content: "In the Pages Router, every component was a Client Component by default. Data fetching happened in getServerSideProps or getStaticProps, then got passed down as props. The component that rendered the data was the same kind of component that rendered a button with an onClick handler. This created pressure to colocate concerns that shouldn't be colocated.",
      },
      {
        type: "comparison",
        left: {
          label: "Pages Router pattern",
          items: [
            "getServerSideProps runs on server",
            "Props passed to page component",
            "Page component is client-side by default",
            "All child components ship JavaScript",
            "Database credentials must stay in getServerSideProps only",
          ],
        },
        right: {
          label: "App Router pattern",
          items: [
            "Server Component fetches data inline",
            "No props required — data flows directly",
            "Client Components only where truly needed",
            "Only interactive subtrees ship JavaScript",
            "Database calls safe anywhere in the server tree",
          ],
        },
      },
      {
        type: "heading",
        level: 2,
        content: "Two Supabase clients for two different contexts",
      },
      {
        type: "paragraph",
        content: "The most concrete example of this split in AI Art Arena is the Supabase client setup. There are three clients, each serving a different rendering context:",
      },
      {
        type: "code",
        language: "typescript",
        content: `// lib/supabase/server.ts

// For auth-aware Server Components (contest page, admin, profile)
// Reads cookies() → opts the route into dynamic rendering → NOT CDN-cacheable
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(url, anonKey, { cookies: { getAll: () => cookieStore.getAll() } });
}

// For ISR pages (homepage, archive, leaderboard)
// No cookies() call → stays CDN-cacheable → revalidate = 60 works correctly
export function createPublicClient() {
  return createSupabaseClient(url, anonKey);
}

// For privileged server operations (admin routes, auth callbacks)
// Service role key — bypasses RLS entirely — never send to browser
export function createAdminClient() {
  return createSupabaseClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "Using createClient() (which calls cookies()) inside a page marked export const revalidate = 60 will silently break ISR. Next.js will ignore the revalidate directive and serve the page dynamically on every request. Use createPublicClient() for any page that needs CDN caching.",
      },
      {
        type: "heading",
        level: 2,
        content: "The 'use client' boundary is a deliberate architectural decision",
      },
      {
        type: "paragraph",
        content: "Every time you write 'use client', you're making a statement: this code and everything it imports will be bundled and sent to the browser. That's not a problem — it's the right call for interactive components. But it should be a conscious decision, not a default.",
      },
      {
        type: "table",
        headers: ["Component", "Type", "Reason"],
        rows: [
          ["app/contest/[id]/page.tsx", "Server", "Fetches contest + artworks, checks session server-side"],
          ["components/contest/ArtworkCard.tsx", "Client", "onClick vote handler, localStorage, hover state"],
          ["components/contest/LiveVoteCount.tsx", "Client", "Supabase Realtime subscription via useEffect"],
          ["components/contest/ContestHeader.tsx", "Server", "Static week/date display, no interactivity"],
          ["components/contest/ContestTimer.tsx", "Client", "useEffect countdown, window.setInterval"],
          ["app/archive/page.tsx", "Server", "Static grid of past contests, ISR revalidate=60"],
          ["app/leaderboard/page.tsx", "Server", "Ranked list, ISR revalidate=60, no interactivity"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "What never to fetch in a Client Component",
      },
      {
        type: "paragraph",
        content: "The most common mistake when migrating to the App Router is reaching for useEffect + fetch in a Client Component when the data should come from the server. Here's the rule: if you're fetching data that's the same for every user (contest results, artwork details, archive) — it belongs in a Server Component. If you're fetching data that requires the user's session or changes in real time — that's the client's job.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// ❌ Wrong — useEffect data fetch in a Client Component
'use client'
export function ArtworkList({ contestId }: { contestId: string }) {
  const [artworks, setArtworks] = useState([]);
  useEffect(() => {
    fetch(\`/api/artworks?contest=\${contestId}\`)
      .then(r => r.json())
      .then(setArtworks);
  }, [contestId]);
  // ...
}

// ✅ Right — Server Component fetches directly
export async function ArtworkList({ contestId }: { contestId: string }) {
  const supabase = createPublicClient();
  const { data: artworks } = await supabase
    .from('artworks')
    .select('*')
    .eq('contest_id', contestId)
    .order('display_order');
  // ...
}`,
      },
      {
        type: "callout",
        variant: "tip",
        content: "A useful mental model: Server Components are functions that run once at request time and return HTML. Client Components are JavaScript modules that run in the browser continuously. If your component doesn't need to run continuously — it probably doesn't need 'use client'.",
      },
      {
        type: "heading",
        level: 2,
        content: "The bundle size impact",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Client Components", value: "8", sub: "in the entire codebase" },
          { label: "Server Components", value: "40+", sub: "zero JavaScript shipped" },
          { label: "First JS bundle", value: "~95kb", sub: "gzipped" },
          { label: "Interactive islands", value: "Vote, Timer, Realtime, Menu", sub: "only what needs the browser" },
        ],
      },
      {
        type: "paragraph",
        content: "The discipline pays off measurably. The contest page — which shows 4 artwork cards, a countdown timer, and live vote counts — ships less than 100kb of JavaScript because only the interactive parts are Client Components. The rest is server-rendered HTML that arrives pre-built.",
      },
    ],
  },

  {
    slug: "rate-limiting-sliding-window-redis",
    title: "Sliding window vs fixed window rate limiting: what the difference actually costs you",
    excerpt: "A fixed window rate limiter resets at midnight. A sliding window tracks the rolling 24 hours. The difference sounds academic until someone figures out they can vote 18 times by straddling the reset boundary.",
    publishedAt: "2026-05-08",
    readingTime: 7,
    tags: ["Redis", "Security", "Upstash", "Rate Limiting"],
    sections: [
      {
        type: "paragraph",
        content: "A fixed window rate limiter has an exploitable boundary: vote at 11:59pm, vote again at 12:00am — two votes in two minutes, both within their respective windows. A sliding window tracks the rolling 24 hours and has no such boundary. For AI Art Arena, where one vote per person per contest is the core integrity guarantee, only one of these is acceptable.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why fixed window fails at boundaries",
      },
      {
        type: "paragraph",
        content: "A fixed window rate limiter works like this: you have a bucket that allows N requests. The bucket resets at a fixed interval — say, every 24 hours at midnight. The problem is the reset boundary.",
      },
      {
        type: "callout",
        variant: "warning",
        content: "Boundary attack: with a fixed 24-hour window resetting at midnight, a user can vote at 11:59pm and again at 12:00am — two votes in two minutes, both technically within their respective windows. Scale this up and you have a double-voting exploit.",
      },
      {
        type: "table",
        headers: ["Algorithm", "How it works", "Boundary exploit?", "Memory use", "Accuracy"],
        rows: [
          ["Fixed window", "Counter resets at interval boundary", "Yes — 2x requests at boundary", "Low (1 key)", "Low at boundaries"],
          ["Sliding window (log)", "Stores timestamp of every request", "No", "High (N entries per user)", "Perfect"],
          ["Sliding window (approx)", "Weighted blend of current + previous window", "Minimal", "Low (2 keys)", "~99% accurate"],
          ["Token bucket", "Tokens refill at constant rate", "No", "Low", "High"],
        ],
      },
      {
        type: "paragraph",
        content: "Upstash Ratelimit uses the approximate sliding window algorithm — two counters, weighted by how far into the current window you are. It's not perfectly accurate at the exact window boundary, but the error margin is under 1% and it uses constant memory regardless of request volume.",
      },
      {
        type: "heading",
        level: 2,
        content: "How the vote rate limiter is keyed",
      },
      {
        type: "paragraph",
        content: "The key design is as important as the algorithm. Keying by IP alone is too weak. Keying by user ID alone misses anonymous visitors. The solution is to use the strongest available identifier, with a fallback:",
      },
      {
        type: "code",
        language: "typescript",
        content: `// lib/ratelimit.ts
export function buildVoteRateLimitKey(
  email: string | null | undefined,
  ipHash: string,
  contestId: string
): string {
  const salt = process.env.VOTE_HASH_SALT;
  if (!salt) throw new Error('VOTE_HASH_SALT env var is required');

  if (email) {
    // Authenticated users: keyed by email hash — survives IP changes, VPNs, device switches
    const emailHash = crypto
      .createHash('sha256')
      .update('email:' + email.toLowerCase().trim() + salt)
      .digest('hex')
      .slice(0, 32);
    return \`\${emailHash}:\${contestId}\`;
  }

  // Anonymous visitors: keyed by IP hash — best available signal
  return \`\${ipHash}:\${contestId}\`;
}`,
      },
      {
        type: "callout",
        variant: "info",
        content: "The key is scoped per-contest, not per-day. An IP or email hash gets one vote per contest total — not one per 24 hours globally. This means the Redis key for vote:abc123:contest-uuid expires only after the contest ends, not at midnight.",
      },
      {
        type: "heading",
        level: 2,
        content: "The VOTE_HASH_SALT problem — why you can never change it",
      },
      {
        type: "paragraph",
        content: "Both the rate limiter and the database use hashed email as a duplicate-vote signal. The hash uses VOTE_HASH_SALT as a secret input. This creates a critical constraint: if you change the salt after launch, all existing hashes in Redis and in the votes table become orphaned. The system loses its ability to detect that alice@example.com already voted — her new hash doesn't match her old one.",
      },
      {
        type: "table",
        headers: ["If you change VOTE_HASH_SALT after launch...", "Effect"],
        rows: [
          ["Existing Redis keys", "All rate limit history orphaned — every user can vote again immediately"],
          ["votes.email_hash column", "Existing hashes unmatchable — email-based duplicate detection breaks"],
          ["Auth duplicate check", "Users who voted before the change can vote again"],
          ["Recovery", "Must wipe all votes and Redis keys and restart the contest"],
        ],
      },
      {
        type: "callout",
        variant: "warning",
        content: "Treat VOTE_HASH_SALT like a database encryption key: generate it once, store it securely, never rotate it without a migration plan. The .env.example file marks it explicitly: 'Generate once with openssl rand -base64 32. Never change after first vote is cast.'",
      },
      {
        type: "heading",
        level: 2,
        content: "Five rate limiters, not one",
      },
      {
        type: "paragraph",
        content: "Vote rate limiting is one of five limiters running in the application. Each is tuned independently to its threat model:",
      },
      {
        type: "table",
        headers: ["Limiter", "Window", "Limit", "Key", "Protects against"],
        rows: [
          ["voteRateLimit", "24 hours", "1", "email/IP hash + contest_id", "Duplicate voting"],
          ["adminRateLimit", "1 minute", "100", "admin IP hash", "Admin API abuse"],
          ["adminUploadRateLimit", "1 hour", "10", "admin IP hash", "Storage cost abuse"],
          ["authRateLimit", "15 minutes", "5", "IP hash", "Brute-force login"],
          ["resetRateLimit", "1 hour", "3", "IP hash", "Password reset spam"],
        ],
      },
      {
        type: "paragraph",
        content: "All five use Upstash's serverless Redis — no persistent connection management, compatible with Vercel's edge and serverless functions, and analytics built in so you can see hit/miss ratios in the Upstash console without additional instrumentation.",
      },
    ],
  },

  {
    slug: "csp-nextjs-unsafe-eval",
    title: "Next.js Content Security Policy: how to gate unsafe-eval to development only",
    excerpt: "React's development build requires eval() for stack reconstruction and DevTools. Your production CSP must not include 'unsafe-eval'. The fix is a NODE_ENV gate in middleware.ts — one conditional, correct in both environments.",
    publishedAt: "2026-05-07",
    readingTime: 6,
    tags: ["Security", "CSP", "Next.js", "Middleware"],
    sections: [
      {
        type: "paragraph",
        content: "React requires eval() in development mode for error stack reconstruction and DevTools integration. In production, the compiled React build uses no eval at all. This means a Content Security Policy that correctly excludes 'unsafe-eval' in production will break the development server — unless it is gated on NODE_ENV. Here is what that error looks like and how the gate works:",
      },
      {
        type: "callout",
        variant: "warning",
        content: "Error: eval() is not supported in this environment. React requires eval() in development mode for various debugging features like reconstructing callstacks. To enable eval(), pass a CSP value of `unsafe-eval` in the `script-src` directive.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why React needs eval() in development",
      },
      {
        type: "paragraph",
        content: "In development mode, React uses eval() to reconstruct component call stacks for error messages, enable React DevTools integration, and produce meaningful stack traces. None of this happens in production — the production build of React is compiled down to plain function calls with no eval.",
      },
      {
        type: "table",
        headers: ["Environment", "React mode", "Uses eval()?", "CSP requirement"],
        rows: [
          ["Development", "Development build with debugging", "Yes", "unsafe-eval required"],
          ["Production", "Minified production build", "No", "unsafe-eval must be removed"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "The wrong fix and the right fix",
      },
      {
        type: "paragraph",
        content: "The wrong fix is to add 'unsafe-eval' to your production CSP and move on. This defeats the purpose of having a CSP — eval() is the primary mechanism through which XSS attacks execute arbitrary JavaScript.",
      },
      {
        type: "comparison",
        left: {
          label: "Wrong: always allow eval",
          items: [
            "Fixes the dev error",
            "Production CSP includes unsafe-eval",
            "XSS attacks can call eval(maliciousCode)",
            "Passes security scans by default — until someone checks",
            "Silently weakens your security posture",
          ],
        },
        right: {
          label: "Right: gate on NODE_ENV",
          items: [
            "Fixes the dev error",
            "Production CSP excludes unsafe-eval",
            "eval() blocked in production browser",
            "Dev mode keeps the debugging features",
            "Security posture maintained in production",
          ],
        },
      },
      {
        type: "code",
        language: "typescript",
        content: `// middleware.ts
function applySecurityHeaders(response: NextResponse): NextResponse {
  const h = response.headers;

  // Gate unsafe-eval on NODE_ENV — React needs it in dev, production must not have it
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    process.env.NODE_ENV === "development" ? "'unsafe-eval'" : "",
  ].filter(Boolean).join(" ");

  h.set("Content-Security-Policy", [
    "default-src 'self'",
    \`script-src \${scriptSrc}\`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co https://avatars.githubusercontent.com",
    "connect-src 'self' https://*.supabase.co https://*.upstash.io",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "));

  return response;
}`,
      },
      {
        type: "callout",
        variant: "tip",
        content: "You can verify your production CSP is correct by checking the response headers in browser DevTools → Network → select any page request → Response Headers → Content-Security-Policy. The string should not contain 'unsafe-eval' on the live site.",
      },
      {
        type: "heading",
        level: 2,
        content: "The full security header stack",
      },
      {
        type: "paragraph",
        content: "CSP is one of six security headers applied on every response through the Next.js middleware. The middleware runs on the edge before any server component or API route executes:",
      },
      {
        type: "table",
        headers: ["Header", "Value", "Protects against"],
        rows: [
          ["Content-Security-Policy", "Allowlist of sources", "XSS, injection, data exfiltration"],
          ["X-Frame-Options", "DENY", "Clickjacking"],
          ["X-Content-Type-Options", "nosniff", "MIME-type sniffing attacks"],
          ["Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload", "Protocol downgrade, MITM"],
          ["Referrer-Policy", "strict-origin-when-cross-origin", "Referrer header leakage"],
          ["Permissions-Policy", "camera=(), microphone=(), geolocation=()", "Capability abuse"],
        ],
      },
      {
        type: "paragraph",
        content: "All six are set in a single applySecurityHeaders() function called inside the NextAuth middleware wrapper. This guarantees they're applied to every response — including API routes, page responses, and redirects — without needing to add them to each route individually.",
      },
    ],
  },

  {
    slug: "nextauth-v5-app-router",
    title: "NextAuth v5 App Router migration: auth(), new middleware pattern, session types",
    excerpt: "In NextAuth v5, getServerSession() is replaced by auth(), authOptions moves to auth.ts, and the middleware uses a wrapping pattern instead of withAuth(). This covers all three changes with working code for Next.js 14 App Router.",
    publishedAt: "2026-05-06",
    readingTime: 8,
    tags: ["NextAuth", "Authentication", "Next.js", "App Router"],
    sections: [
      {
        type: "paragraph",
        content: "In NextAuth v5, getServerSession() is gone — replaced by auth() with no arguments. The authOptions config moves to a top-level auth.ts file. Middleware no longer uses withAuth() — it wraps a handler that calls auth() directly. If you are upgrading from v4 or starting fresh on Next.js 14 App Router, these three changes affect every part of the auth integration.",
      },
      {
        type: "heading",
        level: 2,
        content: "Configuration: auth.ts instead of [...nextauth]/route.ts",
      },
      {
        type: "paragraph",
        content: "In v4, your entire auth configuration lived inside app/api/auth/[...nextauth]/route.ts. In v5, the config moves to a top-level auth.ts file, and the route handler just re-exports the handlers. This separation matters because auth.ts can be imported by middleware and Server Components directly.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// auth.ts — v5 pattern
import NextAuth from 'next-auth'
import GitHub from 'next-auth/providers/github'
import Credentials from 'next-auth/providers/credentials'

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async ({ email, password }) => {
        // verify against your users table
      },
    }),
  ],
  callbacks: {
    async session({ session, token }) {
      // Attach role and id from your users table to the session
      if (token.sub) {
        const { data: user } = await supabase
          .from('users').select('id, role').eq('id', token.sub).single();
        session.user.id   = user?.id;
        session.user.role = user?.role ?? 'user';
      }
      return session;
    },
  },
});

// app/api/auth/[...nextauth]/route.ts — just re-export
import { handlers } from '@/auth';
export const { GET, POST } = handlers;`,
      },
      {
        type: "heading",
        level: 2,
        content: "Server Components: auth() instead of getServerSession()",
      },
      {
        type: "paragraph",
        content: "In v4, you called getServerSession() and passed it your authOptions. In v5, you call auth() — no arguments needed — because it reads the config from auth.ts automatically. This works in Server Components, Server Actions, API routes, and middleware.",
      },
      {
        type: "table",
        headers: ["Context", "v4 pattern", "v5 pattern"],
        rows: [
          ["Server Component", "getServerSession(authOptions)", "auth()"],
          ["API Route", "getServerSession(req, res, authOptions)", "auth()"],
          ["Middleware", "withAuth() wrapper from next-auth/middleware", "Import auth from auth.ts, wrap handler"],
          ["Client Component", "useSession() from next-auth/react", "useSession() — unchanged"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "Middleware: wrapping, not replacing",
      },
      {
        type: "paragraph",
        content: "The v5 middleware integration is where most people hit issues. You don't use withAuth() anymore. Instead, you export a default function that calls auth() and wraps your own middleware logic. This means you can apply security headers, redirects, and auth checks in the same file:",
      },
      {
        type: "code",
        language: "typescript",
        content: `// middleware.ts — v5 pattern
import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export default auth((req) => {
  const { nextUrl, auth: session } = req;

  // Admin route protection
  if (nextUrl.pathname.startsWith('/admin')) {
    if (!session?.user || session.user.role !== 'admin') {
      return NextResponse.redirect(new URL('/signin', nextUrl));
    }
  }

  return applySecurityHeaders(NextResponse.next());
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg)$).*)'],
};`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "The auth() call in middleware adds latency because it validates the session token on every matched request. Keep the matcher pattern specific — exclude static assets, images, and any route that doesn't need auth context. The pattern above shaves ~40ms off static asset responses.",
      },
      {
        type: "heading",
        level: 2,
        content: "Session type augmentation",
      },
      {
        type: "paragraph",
        content: "By default, session.user only has name, email, and image. To add id and role (which you need for admin checks), you extend the types. Without this, TypeScript will complain every time you access session.user.role:",
      },
      {
        type: "code",
        language: "typescript",
        content: `// types/next-auth.d.ts
import 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id:    string;
      email: string;
      name:  string | null;
      image: string | null;
      role:  'user' | 'admin';
    };
  }
}`,
      },
    ],
  },

  {
    slug: "supabase-rls-security-model",
    title: "Supabase Row Level Security is not an auth system — it's a safety net",
    excerpt: "RLS policies enforce access rules at the database layer. They are not a replacement for application-layer auth — they are the guarantee that application-layer bugs do not become data breaches.",
    publishedAt: "2026-05-05",
    readingTime: 7,
    tags: ["Supabase", "PostgreSQL", "Security", "RLS"],
    sections: [
      {
        type: "paragraph",
        content: "Row Level Security is PostgreSQL's mechanism for attaching access control policies directly to tables. When RLS is enabled on a table, every query — SELECT, INSERT, UPDATE, DELETE — is filtered through the defined policies before any data is returned or modified. Not in the application. Not in an ORM. In the database itself.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why 'the database enforces it' matters",
      },
      {
        type: "paragraph",
        content: "Application-layer access control relies on every code path correctly checking permissions before touching data. This is fine in theory and fragile in practice. A new route, a forgotten if-statement, a misconfigured middleware, a library vulnerability — any of these can bypass application checks. RLS has no such bypass. Even if your application code is broken, the database will not return data it shouldn't.",
      },
      {
        type: "comparison",
        left: {
          label: "Application-layer only",
          items: [
            "Permissions checked in route handlers",
            "A missed check = data exposure",
            "New routes must implement checks from scratch",
            "A vulnerability can bypass all checks at once",
            "Correctness relies on developer discipline",
          ],
        },
        right: {
          label: "RLS + Application layer",
          items: [
            "Database enforces minimum permissions",
            "A missed check = RLS blocks the query",
            "New routes inherit database policies automatically",
            "A compromised route still can't read protected rows",
            "Correctness enforced at the infrastructure level",
          ],
        },
      },
      {
        type: "heading",
        level: 2,
        content: "The RLS policies on AI Art Arena",
      },
      {
        type: "table",
        headers: ["Table", "Policy", "Rule"],
        rows: [
          ["contests", "Public read", "status IN ('active', 'archived')"],
          ["contests", "Admin insert/update/delete", "auth.jwt()->>'role' = 'admin'"],
          ["artworks", "Public read", "true — all artworks visible"],
          ["artworks", "Admin insert", "auth.jwt()->>'role' = 'admin'"],
          ["artworks", "Admin update/delete", "auth.jwt()->>'role' = 'admin'"],
          ["votes", "Anyone can insert", "true — anonymous voting allowed"],
          ["votes", "No updates", "false — votes are immutable"],
          ["votes", "No deletes", "false — votes are permanent"],
          ["votes", "User reads own votes", "auth.uid() = user_id OR role = 'admin'"],
          ["users", "Public read (is_public=true)", "is_public = true"],
          ["users", "User reads own profile", "auth.uid() = id"],
          ["users", "User updates own profile", "auth.uid() = id"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "SECURITY DEFINER functions bypass RLS — intentionally",
      },
      {
        type: "paragraph",
        content: "The submit_vote function is marked SECURITY DEFINER, which means it runs with the permissions of the function owner (postgres) rather than the calling user. This means it bypasses RLS. This is intentional — the function needs to read contests, artworks, and votes tables atomically, then insert and update. Doing this through RLS-filtered queries would require each table to have policies permitting the anon role to read them in the exact way the function needs.",
      },
      {
        type: "callout",
        variant: "info",
        content: "SECURITY DEFINER functions are the right tool when you need to perform privileged operations on behalf of a less-privileged caller — provided the function itself implements the access control logic. The submit_vote function checks duplicate votes and contest status internally, so it doesn't need RLS to do that job.",
      },
      {
        type: "code",
        language: "sql",
        content: `-- Grant execute only to the roles that need it
-- Do NOT grant to 'public' — only authenticated and anon callers of the vote API
GRANT EXECUTE ON FUNCTION public.submit_vote(UUID, UUID, UUID, TEXT, TEXT)
  TO authenticated, anon;

-- Verify the grant
SELECT grantee, privilege_type
FROM information_schema.role_routine_grants
WHERE routine_name = 'submit_vote';`,
      },
    ],
  },

  {
    slug: "structured-logging-pino-request-id",
    title: "Structured logging in Next.js with pino: why the request ID is the whole point",
    excerpt: "A Sentry stack trace tells you what broke. A structured pino log with a request ID tells you everything else: which request, what input, how long it ran, what preceded the failure. Here is how to build that in Next.js API routes.",
    publishedAt: "2026-05-04",
    readingTime: 6,
    tags: ["Observability", "Pino", "Logging", "Next.js"],
    sections: [
      {
        type: "paragraph",
        content: "A Sentry stack trace tells you what broke. It does not tell you which request, what the input was, how long the request had been running, or what happened immediately before the failure. Structured logging with a thread-through request ID fills that gap. Here is the full pattern for Next.js API routes.",
      },
      {
        type: "heading",
        level: 2,
        content: "The problem with console.log",
      },
      {
        type: "paragraph",
        content: "console.log in a production API route produces unstructured text. It's not searchable by field, not parseable by log aggregators, and doesn't capture structured metadata like request ID, user ID, or duration. When you have multiple concurrent requests, log lines from different requests interleave with no way to correlate them.",
      },
      {
        type: "comparison",
        left: {
          label: "console.log",
          items: [
            "Unstructured text — can't filter by field",
            "No correlation across concurrent requests",
            "Can't parse for monitoring or alerting",
            "Duration requires manual calculation",
            "Stripped from some serverless runtimes",
          ],
        },
        right: {
          label: "pino structured JSON",
          items: [
            "JSON fields — filter by requestId, status, userId",
            "Every log line has the same requestId",
            "Parseable by Datadog, Grafana, Axiom",
            "Duration field calculated and included",
            "Works correctly in Node.js and Edge runtimes",
          ],
        },
      },
      {
        type: "heading",
        level: 2,
        content: "The logger setup",
      },
      {
        type: "code",
        language: "typescript",
        content: `// lib/logger.ts
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  // pino-pretty for human-readable dev output, raw JSON in production
  transport: process.env.NODE_ENV === 'development'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
});

export function generateRequestId(): string {
  return \`req_\${Date.now()}_\${Math.random().toString(36).slice(2, 9)}\`;
}`,
      },
      {
        type: "heading",
        level: 2,
        content: "Threading requestId through every route",
      },
      {
        type: "code",
        language: "typescript",
        content: `// app/api/v1/vote/route.ts — the full logging pattern
export async function POST(request: Request) {
  const requestId = generateRequestId();
  const start = Date.now();

  logger.info({ requestId }, 'vote request received');

  // ... validation, rate limiting ...

  const { data, error } = await supabase.rpc('submit_vote', { ... });

  if (error) {
    logger.error({ requestId, error: error.message, durationMs: Date.now() - start }, 'rpc failed');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }

  logger.info(
    { requestId, success: data[0].success, errorCode: data[0].error_code, durationMs: Date.now() - start },
    'vote request complete'
  );

  return NextResponse.json({ success: true, vote_count: data[0].vote_count });
}`,
      },
      {
        type: "callout",
        variant: "tip",
        content: "Include requestId in the response as an X-Request-Id header. This lets you correlate a client-side error (the user screenshots the browser console) with the server-side log entry — no guessing which of 50 concurrent requests failed.",
      },
      {
        type: "heading",
        level: 2,
        content: "What a structured log entry looks like",
      },
      {
        type: "table",
        headers: ["Field", "Type", "Example", "Purpose"],
        rows: [
          ["requestId", "string", "req_1715012345678_abc1234", "Correlate all logs for one request"],
          ["level", "string", "info / error / warn", "Filter by severity"],
          ["msg", "string", "vote request complete", "Human-readable event"],
          ["durationMs", "number", "42", "Performance monitoring"],
          ["success", "boolean", "true", "Outcome tracking"],
          ["errorCode", "string | null", "ALREADY_VOTED", "Error classification"],
          ["time", "number", "1715012345678", "Timestamp (Unix ms)"],
        ],
      },
    ],
  },

  {
    slug: "inngest-background-jobs-serverless",
    title: "Background jobs in a serverless Next.js app with Inngest: why Vercel cron isn't enough",
    excerpt: "Vercel cron functions fire and forget — no retries, no event chaining, no step-level observability. Inngest adds all three. Here is how the contest automation chain works: archive fires an event, that event triggers create-next-contest, with automatic retries throughout.",
    publishedAt: "2026-05-03",
    readingTime: 7,
    tags: ["Inngest", "Background Jobs", "Next.js", "Serverless"],
    sections: [
      {
        type: "paragraph",
        content: "AI Art Arena runs on Vercel. Vercel is serverless — there's no persistent Node.js process staying alive between requests. This creates a problem: contests need to archive automatically when their end date passes, and a new contest needs to open immediately after. These are time-based operations that can't run inside a web request.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why a simple cron doesn't work",
      },
      {
        type: "paragraph",
        content: "Vercel does support cron jobs — you can configure a function to run on a schedule in vercel.json. But cron functions are fire-and-forget. They run, they finish, and if they fail, they fail silently. There's no built-in retry, no event chaining, no state persistence across steps, and no way to trigger one job from the output of another.",
      },
      {
        type: "table",
        headers: ["Requirement", "Simple cron", "Inngest"],
        rows: [
          ["Automatic retries on failure", "No", "Yes — configurable backoff"],
          ["Chain jobs (A triggers B)", "No", "Yes — event-driven"],
          ["Step-level observability", "No", "Yes — per-step logs in dashboard"],
          ["Long-running (>10s) support", "No", "Yes — steps can each take minutes"],
          ["Local development", "Awkward", "npx inngest-cli dev — full local runtime"],
          ["Type-safe event payloads", "No", "Yes — TypeScript throughout"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "The contest automation chain",
      },
      {
        type: "paragraph",
        content: "The automation is an event chain, not a monolithic cron. Each function does one thing and fires an event that triggers the next:",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "archive-contest: runs hourly, checks for any active contest past its end_date, sets status = 'archived', fires contest/archived event",
          "create-next-contest: triggered by contest/archived event, reads contest duration from system_config, creates the new contest row with contest_number + 1",
          "send-vote-reminder: runs hourly, finds contests ending in the next 24–25 hours, emails subscribed users via Resend",
        ],
      },
      {
        type: "code",
        language: "typescript",
        content: `// inngest/functions/archive-contest.ts
import { inngest } from '../client';
import { createAdminClient } from '@/lib/supabase/server';

export const archiveContest = inngest.createFunction(
  { id: 'archive-contest', name: 'Archive ended contests' },
  { cron: '0 * * * *' }, // hourly
  async ({ step }) => {
    const supabase = createAdminClient();

    const expired = await step.run('find-expired-contests', async () => {
      const { data } = await supabase
        .from('contests')
        .select('id, week_number')
        .eq('status', 'active')
        .lt('end_date', new Date().toISOString());
      return data ?? [];
    });

    for (const contest of expired) {
      await step.run(\`archive-contest-\${contest.id}\`, async () => {
        await supabase
          .from('contests')
          .update({ status: 'archived' })
          .eq('id', contest.id);
      });

      // Fire event — create-next-contest will pick this up
      await step.sendEvent('contest-archived', {
        name: 'contest/archived',
        data: { contestId: contest.id, weekNumber: contest.week_number },
      });
    }
  }
);`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "Never instantiate Resend at the module top level in an Inngest function. Inngest imports all function files at startup to register them — if Resend is constructed at import time and RESEND_API_KEY isn't set in that environment, the import fails and all functions break. Always create the client inside the handler.",
      },
      {
        type: "heading",
        level: 2,
        content: "Reading config from the database, not the code",
      },
      {
        type: "paragraph",
        content: "Contest duration, voting cooldown, and reminder timing all come from the system_config table — not from hardcoded constants. This means changing the contest cycle from 7 days to 14 days requires one SQL update, not a code deploy:",
      },
      {
        type: "code",
        language: "typescript",
        content: `// Reading contest_duration_days from system_config
const { data: config } = await supabase
  .from('system_config')
  .select('key, value')
  .in('key', ['contest_duration_days', 'voting_cooldown_hours']);

const configMap = Object.fromEntries(config?.map(r => [r.key, r.value]) ?? []);
const durationDays = parseInt(configMap.contest_duration_days ?? '7', 10);

const endDate = new Date(startDate);
endDate.setDate(endDate.getDate() + durationDays);`,
      },
    ],
  },

  {
    slug: "typescript-zod-api-validation",
    title: "Zod runtime validation in Next.js API routes: what TypeScript alone can't catch",
    excerpt: "TypeScript catches type errors at compile time. At the API boundary — HTTP request bodies, query parameters, webhook payloads — TypeScript has no power. Zod validates at runtime, before anything touches Redis or the database.",
    publishedAt: "2026-05-02",
    readingTime: 6,
    tags: ["TypeScript", "Zod", "Validation", "API Design"],
    sections: [
      {
        type: "paragraph",
        content: "At the API boundary — HTTP request bodies, query parameters, webhook payloads — TypeScript has no power. It enforces types within your codebase at compile time, but it cannot verify what arrives over the network at runtime. Zod fills that gap: it validates inputs at the edge of your system, before any Redis call or database query forms.",
      },
      {
        type: "heading",
        level: 2,
        content: "What TypeScript can't protect you from",
      },
      {
        type: "paragraph",
        content: "Consider this vote API handler. TypeScript is happy — it compiles cleanly. But what happens when an attacker sends a malformed request?",
      },
      {
        type: "code",
        language: "typescript",
        content: `// ❌ TypeScript thinks this is fine — it will runtime-error in production
export async function POST(request: Request) {
  const body = await request.json();
  // TypeScript assumes body has the shape you expect — it doesn't verify it
  const { artwork_id, contest_id } = body as { artwork_id: string; contest_id: string };

  // What if artwork_id is undefined? Or a SQL injection string? Or 50,000 characters long?
  await supabase.rpc('submit_vote', { p_artwork_id: artwork_id, p_contest_id: contest_id });
}`,
      },
      {
        type: "heading",
        level: 2,
        content: "Zod validates at runtime, not compile time",
      },
      {
        type: "code",
        language: "typescript",
        content: `// lib/validators.ts
import { z } from 'zod';

export const VoteSchema = z.object({
  artwork_id: z.string().uuid('Invalid artwork ID'),
  contest_id: z.string().uuid('Invalid contest ID'),
});

// app/api/v1/vote/route.ts
export async function POST(request: Request) {
  const requestId = generateRequestId();

  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const parsed = VoteSchema.safeParse(body);
  if (!parsed.success) {
    logger.warn({ requestId, errors: parsed.error.flatten() }, 'validation failed');
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  // parsed.data is now typed AND validated at runtime
  const { artwork_id, contest_id } = parsed.data;
  // ...
}`,
      },
      {
        type: "table",
        headers: ["Input", "TypeScript (compile-time)", "Zod (runtime)"],
        rows: [
          ['"valid-uuid-here"', "✓ accepts string", "✓ accepts valid UUID"],
          ['"not-a-uuid"', "✓ accepts string", "✗ rejects — not UUID format"],
          ["undefined", "✗ type error (if typed)", "✗ rejects — required field"],
          ["null", "✗ type error (if typed)", "✗ rejects — not a string"],
          ['"; DROP TABLE votes;"', "✓ accepts string", "✗ rejects — not UUID format"],
          ["12345 (number)", "✗ type error", "✗ rejects — not a string"],
        ],
      },
      {
        type: "callout",
        variant: "success",
        content: "UUIDs have a strict format: 8-4-4-4-12 hexadecimal characters. z.string().uuid() rejects anything that doesn't match — including SQL injection attempts, oversized strings, and type confusions. This eliminates an entire class of injection risk before the query even forms.",
      },
      {
        type: "heading",
        level: 2,
        content: "The validation order matters",
      },
      {
        type: "paragraph",
        content: "Every API route in AI Art Arena follows the same order: parse JSON, Zod validate, rate limit check, auth check, database call. This sequence is not arbitrary — it's designed to fail fast on cheap checks before doing expensive ones:",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Parse JSON — free, catches malformed payloads immediately",
          "Zod validate — cheap CPU, catches invalid inputs before any I/O",
          "Rate limit — one Redis read, protects downstream from abuse",
          "Auth check — session validation, gates privileged operations",
          "Database call — most expensive, only runs if everything above passes",
        ],
      },
      {
        type: "paragraph",
        content: "An attacker sending malformed payloads never touches Redis or the database. An anonymous user hitting the rate limit never triggers a database query. The order enforces a performance and security pyramid.",
      },
    ],
  },

  {
    slug: "vercel-nextjs-image-optimization",
    title: "How Vercel's image pipeline turned a 4MB PNG into a ~180KB WebP",
    excerpt: "next/image is an image transformation pipeline, not just a component. Here is what actually happens when you configure remotePatterns, formats, and minimumCacheTTL — and how priority, sizes, and aspect-ratio wrappers affect LCP and CLS.",
    publishedAt: "2026-05-01",
    readingTime: 7,
    tags: ["Vercel", "Performance", "next/image", "Core Web Vitals"],
    sections: [
      {
        type: "paragraph",
        content: "Every artwork image on AI Art Arena is stored in Supabase Storage as the original upload — whatever format, whatever size the artist submitted. On the contest page, those images need to load fast. A 4MB PNG at full resolution would tank the LCP score and drive visitors away before the vote button renders.",
      },
      {
        type: "heading",
        level: 2,
        content: "What next/image actually does",
      },
      {
        type: "paragraph",
        content: "When you use the next/image component with a remote image URL, Vercel intercepts the request, downloads the original from the source, transforms it to the optimal format and size, and caches the result at the edge. The browser receives a transformed image — not the original.",
      },
      {
        type: "list",
        ordered: true,
        items: [
          "Browser requests /next/image?url=supabase.co/...&w=750&q=75",
          "Vercel checks its edge cache — if hit, returns immediately",
          "On miss: Vercel downloads the original from Supabase Storage",
          "Converts to WebP (or AVIF if the browser supports it)",
          "Resizes to the requested width (750px in this case)",
          "Caches at edge with Cache-Control: public, max-age=31536000, immutable",
          "Returns the transformed image to the browser",
        ],
      },
      {
        type: "metric-grid",
        items: [
          { label: "Original PNG", value: "4.1MB", sub: "as uploaded" },
          { label: "WebP (750px)", value: "~180KB", sub: "after transformation" },
          { label: "Size reduction", value: "96%", sub: "same visual quality" },
          { label: "Edge cache TTL", value: "1 year", sub: "immutable after first hit" },
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "The configuration that makes this work",
      },
      {
        type: "code",
        language: "typescript",
        content: `// next.config.ts
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
    ],
    // Try AVIF first (smaller), fall back to WebP
    formats: ['image/avif', 'image/webp'],
    // Cache transformed images for 1 year — artworks never change after upload
    minimumCacheTTL: 31536000,
  },
};`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "remotePatterns is a security allowlist — only images from approved hostnames are transformed. If you omit a hostname, next/image will return a 400 error instead of the image. This prevents your image optimization endpoint from being used as an open proxy to transform arbitrary external images.",
      },
      {
        type: "heading",
        level: 2,
        content: "Priority, sizes, and CLS prevention",
      },
      {
        type: "code",
        language: "typescript",
        content: `// The full correct pattern for every artwork image
<div style={{ position: 'relative', aspectRatio: '1', overflow: 'hidden' }}>
  <Image
    src={artwork.image_url}
    alt={artwork.title}
    fill
    // priority={true} on first 2 images — triggers <link rel="preload"> in <head>
    // Remaining images lazy-load by default
    priority={index < 2}
    // Tell the browser how wide the image will be at each breakpoint
    // Without this, it downloads the largest size unnecessarily
    sizes="(max-width: 768px) 50vw, 33vw"
    className="object-cover"
  />
</div>`,
      },
      {
        type: "table",
        headers: ["Attribute", "What it does", "CWV impact"],
        rows: [
          ["fill", "Image fills its container via position:absolute", "CLS: none — container defines dimensions"],
          ["priority", "Adds <link rel=preload> to <head> for the image", "LCP: significant — first images load earlier"],
          ["sizes", "Tells browser actual render size for srcset selection", "Performance: browser picks correct size variant"],
          ["aspectRatio wrapper", "Reserves space before image loads", "CLS: eliminated — no layout shift on load"],
          ["minimumCacheTTL=31536000", "1-year edge cache for transformed images", "TTFB: near-zero on cache hit"],
        ],
      },
      {
        type: "paragraph",
        content: "The combination of these attributes targets the three most impactful Core Web Vitals: LCP (Largest Contentful Paint) via preloading, CLS (Cumulative Layout Shift) via aspect-ratio containers, and FID (First Input Delay) via reduced JavaScript by keeping images in Server Components.",
      },
    ],
  },
];

// ─── Directed Output build log posts ─────────────────────────────────────────

export const BUILD_LOG_POSTS: BlogPost[] = [
  {
    slug: "i-built-a-live-voting-platform-in-public",
    title: "I built a live AI art voting platform in public — 33 migrations, one atomic RPC, and a methodology for working with AI that actually holds up",
    excerpt: "A production Next.js + Supabase voting platform, built entirely in public with every decision documented. Here is what that actually looked like — the architecture, the bugs that got shipped, the things that only broke under concurrency, and what Directed Output means in practice.",
    publishedAt: "2026-05-26",
    readingTime: 12,
    featured: true,
    tags: ["Architecture", "Supabase", "Next.js", "PostgreSQL"],
    sections: [
      {
        type: "paragraph",
        content: "AI Art Arena is a live voting platform for AI-generated art contests. It is built on Next.js 14 App Router, Supabase PostgreSQL with RLS, Upstash Redis rate limiting, NextAuth v5, Inngest background jobs, and Vercel. Every architectural choice — including the wrong ones — is documented in the posts below. One of those choices contains a footgun that silently breaks ISR in any Next.js + Supabase app: calling cookies() inside a Server Component opts the entire route into dynamic rendering, and the Supabase docs do not warn you.",
      },
      {
        type: "paragraph",
        content: "This post is the overview. The context for why it exists. The thing I would have wanted to read before I started.",
      },
      {
        type: "heading",
        level: 2,
        content: "What Directed Output actually means",
      },
      {
        type: "paragraph",
        content: "I started with vibe coding. Describing what I wanted, accepting what the AI gave me, shipping it. It worked, right up until it did not. When something broke in a way that mattered — a race condition in the vote handler, a silent double-increment bug in a PostgreSQL trigger, a session token that did not update because I misread what a single function call actually did — I had no idea why. Because I had never understood what I built.",
      },
      {
        type: "paragraph",
        content: "The shift was not to stop using AI tools. The shift was to refuse to stop until I genuinely understood every line — what it does, why it is structured that way, and what breaks if the assumption behind it is wrong. That is Directed Output. Not a framework. Not a set of rules. Just the decision to never accept the first response as the final answer.",
      },
      {
        type: "callout",
        variant: "info",
        content: "Directed Output is not about accepting every suggestion from an AI assistant. It is about knowing which shortcut to refuse — and being able to explain why. The full methodology is at [/process](/process).",
      },
      {
        type: "heading",
        level: 2,
        content: "Why this stack, not something else",
      },
      {
        type: "table",
        headers: ["Layer", "Tool", "Why this, not something else"],
        rows: [
          ["Framework", "Next.js 14 App Router", "Server Components give you ISR and auth without fighting the same battle twice on client and server"],
          ["Database", "Supabase PostgreSQL + RLS", "Row Level Security at the database layer means a missed auth check in application code cannot become a data breach"],
          ["Auth", "NextAuth v5", "GitHub OAuth + credentials + magic links in one config; session available in middleware, Server Components, and API routes with no prop-drilling"],
          ["Rate limiting", "Upstash Redis sliding window", "Fixed window has an exploitable reset boundary; sliding window has none"],
          ["Background jobs", "Inngest", "Vercel cron is fire-and-forget with no retries; Inngest gives step-level observability and event chaining"],
          ["Validation", "Zod", "TypeScript catches type errors at compile time; Zod catches them at the API boundary at runtime — they are not the same thing"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "The vote endpoint: why five queries became one",
      },
      {
        type: "paragraph",
        content: "The first version of the vote handler was five sequential database calls: check the contest is active, verify the artwork exists, check for a duplicate vote by IP, insert the vote row, increment the artwork vote count. It worked in testing. It had a race condition that would only fire under concurrency.",
      },
      {
        type: "paragraph",
        content: "The gap between the duplicate-vote check and the insert is a TOCTOU window. Two requests arriving at the same millisecond both pass the check — neither sees the other's vote yet. Both insert. One user gets counted twice. The vote count is wrong permanently, and there is no clean way to fix it without auditing every row.",
      },
      {
        type: "code",
        language: "sql",
        content: `-- The fix: one atomic SECURITY DEFINER function
-- Current signature after migration 20240020 removed p_contest_id
-- (the function derives contest_id from artwork_id internally)
CREATE OR REPLACE FUNCTION public.submit_vote(
  p_artwork_id  UUID,
  p_user_id     UUID DEFAULT NULL,
  p_ip_hash     TEXT,
  p_email_hash  TEXT DEFAULT NULL
) RETURNS TABLE (success BOOLEAN, error_code TEXT, vote_count INTEGER)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_contest_id     UUID;
  v_contest_status TEXT;
  v_already_voted  BOOLEAN;
  v_new_count      INTEGER;
BEGIN
  SELECT a.contest_id, c.status
  INTO v_contest_id, v_contest_status
  FROM artworks a JOIN contests c ON c.id = a.contest_id
  WHERE a.id = p_artwork_id;

  IF v_contest_id IS NULL THEN RETURN QUERY SELECT FALSE, 'ARTWORK_NOT_FOUND'::TEXT, 0; RETURN; END IF;
  IF v_contest_status != 'active' THEN RETURN QUERY SELECT FALSE, 'CONTEST_NOT_ACTIVE'::TEXT, 0; RETURN; END IF;

  SELECT EXISTS(
    SELECT 1 FROM votes v WHERE v.contest_id = v_contest_id
    AND (
      v.ip_hash = p_ip_hash
      OR (p_user_id IS NOT NULL AND v.user_id = p_user_id)
      OR (p_email_hash IS NOT NULL AND v.email_hash = p_email_hash)
    )
  ) INTO v_already_voted;

  IF v_already_voted THEN RETURN QUERY SELECT FALSE, 'ALREADY_VOTED'::TEXT, 0; RETURN; END IF;

  INSERT INTO votes (artwork_id, contest_id, user_id, ip_hash, email_hash)
  VALUES (p_artwork_id, v_contest_id, p_user_id, p_ip_hash, p_email_hash);

  -- Table alias required: RETURNS TABLE has a column also named vote_count
  -- Without it PostgreSQL throws error 42702: ambiguous column reference
  UPDATE artworks AS aw SET vote_count = aw.vote_count + 1
  WHERE aw.id = p_artwork_id
  RETURNING aw.vote_count INTO v_new_count;

  RETURN QUERY SELECT TRUE, NULL::TEXT, v_new_count;
END;
$$;`,
      },
      {
        type: "paragraph",
        content: "SECURITY DEFINER means the function runs as the function owner, not the calling user. More importantly: it executes as a single atomic transaction. No interleaving is possible. The duplicate check and the insert are the same operation from PostgreSQL's perspective. The full write-up of this race condition — including how the bug was found and every migration that followed — is in [Submit, vote, race condition: how a PostgreSQL function replaced five queries and fixed a concurrency bug](/blog/submit-vote-postgresql-race-condition).",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Before (5 queries)", value: "~200ms", sub: "sequential round trips" },
          { label: "After (1 RPC)", value: "~40ms", sub: "single atomic transaction" },
          { label: "Race condition risk", value: "0", sub: "atomicity eliminates TOCTOU" },
          { label: "Migrations to get it right", value: "5", sub: "20240003 through 20240024" },
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "The ambiguous column bug that shipped to production",
      },
      {
        type: "paragraph",
        content: "The RETURNS TABLE declaration includes a column named vote_count. The UPDATE clause does RETURNING vote_count. PostgreSQL cannot resolve which one you mean — the output column or the table column — and throws error 42702: column reference is ambiguous. Every vote submission returned a 500.",
      },
      {
        type: "paragraph",
        content: "Fix: alias the table in the UPDATE clause. UPDATE artworks AS aw ... RETURNING aw.vote_count. One token, and PostgreSQL has an unambiguous reference. This is now documented at the top of every function that touches a RETURNS TABLE column. Migration 20240023 is the fix. It should have been in migration 20240003.",
      },
      {
        type: "heading",
        level: 2,
        content: "ISR and realtime in the same app without breaking either",
      },
      {
        type: "paragraph",
        content: "The contest page needs to be ISR-cached — revalidate=60 so Vercel's CDN serves it without a cold database hit on every request. It also needs live vote counts — Supabase Realtime subscription so the numbers update as votes come in. These two requirements conflict at a specific point: the Supabase client.",
      },
      {
        type: "paragraph",
        content: "The standard Supabase server client calls cookies() to read the user session. Calling cookies() inside a Next.js Server Component opts that route into dynamic rendering — the CDN cache is bypassed, ISR is silently ignored, and every request hits the database. This is not a documented footgun. It is the kind of thing you find by noticing that your 'cached' page is as slow as a dynamic one.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// lib/supabase/server.ts — three clients, three different rendering contexts

// Dynamic pages: reads user session from cookies()
// Opts the route into dynamic rendering — do NOT use on ISR pages
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: { getAll: () => cookieStore.getAll() },
  });
}

// ISR pages: no cookies() call — stays CDN-cacheable
// Use on homepage, contest pages, archive, leaderboard
export function createPublicClient() {
  return createSupabaseClient(url, anonKey);
}

// Admin routes + auth callbacks: service role, bypasses RLS entirely
// Never use in a Server Component that serves public content
export function createAdminClient() {
  return createSupabaseClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "Using createClient() (which calls cookies()) inside a page with export const revalidate = 60 silently breaks ISR. Next.js ignores the revalidate directive and goes dynamic. Use createPublicClient() on any page that needs CDN caching. This is not obvious and it is not in the Supabase docs.",
      },
      {
        type: "paragraph",
        content: "The live vote counts work differently. They come from a Client Component — LiveVoteCount.tsx — that receives the initial count as a prop from the Server Component (no flash of zero, no extra fetch), then opens a Supabase Realtime subscription filtered to the specific artwork row. The subscription fires on UPDATE events to that artwork and updates the displayed count. The Server Component handles ISR. The Client Component handles live updates. Neither breaks the other.",
      },
      {
        type: "heading",
        level: 2,
        content: "Three layers of duplicate-vote detection",
      },
      {
        type: "paragraph",
        content: "One IP hash is not enough. VPNs change IPs. Shared networks mean one IP covers an office building. The submit_vote function checks three independent vectors in a single query:",
      },
      {
        type: "table",
        headers: ["Layer", "Key", "Catches"],
        rows: [
          ["IP hash", "SHA-256(ip + IP_HASH_SALT), 32 chars", "Anonymous visitors, most casual cases"],
          ["User ID", "auth.users.id + contest_id", "Any signed-in user regardless of which IP they use"],
          ["Email hash", "SHA-256(email + VOTE_HASH_SALT)", "Authenticated users on different devices or behind rotating IPs"],
        ],
      },
      {
        type: "paragraph",
        content: "Two separate salts, deliberately. IP_HASH_SALT and VOTE_HASH_SALT are different environment variables. If one is compromised, the other is not affected. And both are write-once: rotate either salt after launch and every existing hash becomes unmatchable — the duplicate detection breaks, and every user who already voted can vote again. The .env file says, explicitly: generate once, never change.",
      },
      {
        type: "heading",
        level: 2,
        content: "The double-increment trigger that silently corrupted vote counts",
      },
      {
        type: "paragraph",
        content: "At some point, vote_count values were roughly double what they should have been. The submit_vote function increments artworks.vote_count. There was also a PostgreSQL trigger on the votes table that incremented artworks.vote_count on INSERT. Both were running. Both were incrementing. Every vote was counted twice.",
      },
      {
        type: "code",
        language: "sql",
        content: `-- Migration 20240018: drop the trigger that was double-counting votes
DROP TRIGGER IF EXISTS increment_vote_count ON votes;
DROP FUNCTION IF EXISTS trigger_increment_vote_count();

-- Corrective UPDATE: vote counts were exactly 2x reality
-- Halve every artwork's count to restore the true state
UPDATE artworks SET vote_count = vote_count / 2;`,
      },
      {
        type: "paragraph",
        content: "Migration 20240018 dropped the trigger and included that corrective UPDATE. The lesson: when a SECURITY DEFINER function manages a denormalized counter, do not also have a trigger managing the same counter. Pick one mechanism and make it authoritative. The trigger was the legacy approach; the RPC replaced it. Having both running simultaneously was the bug.",
      },
      {
        type: "heading",
        level: 2,
        content: "33 migrations",
      },
      {
        type: "paragraph",
        content: "The schema reached its current state through 33 migrations. That number is not embarrassing — it is the record of how the system was actually built. Each migration either added a feature, fixed a bug, or corrected a design decision that turned out to be wrong under real conditions.",
      },
      {
        type: "list",
        ordered: false,
        items: [
          "Migration 1: initial schema — contests, artworks, votes, system_config",
          "Migration 3: submit_vote RPC — replaced 5 sequential queries with 1 atomic function",
          "Migration 17: fixed ambiguous column reference — error 42702 on every vote",
          "Migration 18: dropped double-increment trigger — vote counts were 2x reality",
          "Migration 20: removed p_contest_id parameter — client was sending data the function should derive itself",
          "Migration 25: added artworks.submitted_by FK to public.users — PostgREST could not resolve the join without it; photo contest showed 0 artworks",
          "Migration 31: prompt_forward voting — second voting axis, junction table, atomic RPC, same pattern as the main vote",
          "Migration 32: reverted to one-vote-per-user — multi-vote experiment was correct architecturally but wrong for the product",
          "Migration 33: added unique index idx_votes_unique_user_contest — applied separately after the migration it should have been in failed mid-run",
        ],
      },
      {
        type: "callout",
        variant: "tip",
        content: "Migration 20 is worth reading specifically. The original submit_vote accepted p_contest_id from the client. A client could pass any contest_id — including one the artwork does not belong to. Removing the parameter and deriving contest_id from artwork_id internally means the client cannot lie about which contest it is voting on.",
      },
      {
        type: "heading",
        level: 2,
        content: "The second voting axis: prompt-forward voting",
      },
      {
        type: "paragraph",
        content: "Every AI art voting platform asks one question: which image looks better? AI Art Arena now asks two. The main vote is aesthetic preference — which artwork do you want to win. The prompt vote is a separate signal: did this image actually nail the prompt that generated it. These are not the same question.",
      },
      {
        type: "paragraph",
        content: "The implementation follows the same pattern as the main vote: a junction table (prompt_votes) rather than just a counter column, a SECURITY DEFINER function (submit_prompt_vote) that checks deduplication and increments atomically, and a denormalized counter (artworks.prompt_score) that can always be recomputed from the junction table if the counter drifts. The obvious approach — just add a counter column — was considered and refused for the same reason the original sequential queries were replaced: race conditions.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why documenting mistakes is the whole point",
      },
      {
        type: "paragraph",
        content: "Every post in this build log documents a decision: what the problem was, what the wrong approach looked like, what the right approach looks like, and why the difference matters. Not as a tutorial. As a record of how a specific system was built by a specific person under specific constraints — including the migrations that fixed bugs that should not have shipped.",
      },
      {
        type: "paragraph",
        content: "The point is not to look like someone who never makes mistakes. The point is that every mistake in this log was understood before the fix was written. That understanding is the whole argument for Directed Output. You can use AI to build things you do not understand. You cannot own them when they break.",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Migrations", value: "33", sub: "schema evolution, documented" },
          { label: "Blog posts", value: "13", sub: "technical decisions, not marketing" },
          { label: "Test files", value: "13", sub: "6 Playwright E2E + 7 Vitest unit" },
          { label: "Rate limiters", value: "7", sub: "sliding window, unique prefix each" },
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "What is live right now",
      },
      {
        type: "list",
        ordered: false,
        items: [
          "Contest system: upcoming → active → archived lifecycle, AI art and photo contest types, admin creates contests manually",
          "Voting: one vote per user per contest, three-layer deduplication, atomic RPC, ~40ms p50",
          "Prompt-forward voting: second axis on every artwork with a prompt, same atomic RPC pattern",
          "Real-time vote counts: Supabase Realtime subscription, SSR-hydrated initial value, no flash of zero",
          "Leaderboard: all-time top artworks by vote count across every contest",
          "Archive: every past contest with final results",
          "User profiles: username handles, activity feeds, avatar uploads",
          "Comments and reactions: per-artwork, IP-hashed moderation",
          "Admin dashboard: contest management, artwork upload, analytics, submission review",
          "Blog: 13 posts documenting every major architectural decision",
        ],
      },
      {
        type: "callout",
        variant: "success",
        content: "Thirty-three migrations later, the vote count is correct. That is the record. The platform is live at [olliedoesis.dev](/) — the [active contest](/contests) is open for votes, the [build log](/blog) documents every decision, and the [methodology](/process) is at /process.",
      },
    ],
  },
  {
    slug: "the-day-i-stopped-fixing-bugs-and-started-fixing-systems",
    title: "The day I stopped fixing bugs and started fixing systems",
    excerpt: "Every link on my profile page was broken. After an afternoon of chasing URLs, I understood why — and instead of patching the links, I built a tool that makes this class of bug impossible to miss. That is the difference.",
    publishedAt: "2026-05-21",
    readingTime: 7,
    featured: true,
    tags: ["Next.js", "TypeScript", "Architecture"],
    sections: [
      {
        type: "paragraph",
        content: "Every link on my profile page was broken. Not visibly broken — no error message, no red text. Just a 404 every time a user clicked their own vote history or a comment they had left. The kind of broken that could have been sitting there for days while I was shipping other things, and I would not have known. The URL in the browser showed why: /contest/30a12070-ec63-467d-b832-6748a4be90f2. The route that actually existed was /contests/ai-art/30a12070-ec63-467d-b832-6748a4be90f2.",
      },
      {
        type: "callout",
        variant: "info",
        content: "This is part of the Directed Output build log. The full methodology lives at /process.",
      },
      {
        type: "heading",
        level: 2,
        content: "The root cause was not the links — it was the moment the routes branched",
      },
      {
        type: "paragraph",
        content: "When I added photo contests alongside AI art contests, the URL structure had to branch. /contest/[id] became /contests/ai-art/[id] and /contests/photo/[id]. That change was correct. What I did not do — and this is embarrassing in retrospect — was audit every piece of downstream code that had the old path baked in. The profile activity feed. The vote history component. The comment history component. The vote reminder emails. The share button on artwork cards. Every one of them still pointing at the old path like nothing had changed. The schema evolved; the references did not.",
      },
      {
        type: "comparison",
        left: {
          label: "What existed after the change",
          items: [
            "/contests/ai-art/[id] — new route",
            "/contests/photo/[id] — new route",
            "Artwork cards: /contests/ai-art/[id] hardcoded",
            "Profile page links: /contest/[id] — old path",
            "Vote reminder emails: /contest/[id] — old path",
            "Share buttons: /contest/[id] — old path",
          ],
        },
        right: {
          label: "What it should have been",
          items: [
            "/contests/ai-art/[id] — new route",
            "/contests/photo/[id] — new route",
            "Artwork cards: derived from contest_type",
            "Profile page links: derived from contest_type",
            "Vote reminder emails: derived from contest_type",
            "Share buttons: derived from contest_type",
          ],
        },
      },
      {
        type: "heading",
        level: 2,
        content: "What the broken pattern looked like — and what replaced it",
      },
      {
        type: "code",
        language: "typescript",
        content: `// Before — hardcoded type segment, wrong for half your contests
href={\`/contest/\${item.contest_id}\`}

// After — derived from the actual data
const typePath = item.contest_type === "photo" ? "photo" : "ai-art";
href={\`/contests/\${typePath}/\${item.contest_id}\`}`,
      },
      {
        type: "paragraph",
        content: "The fix itself is five characters removed and one variable added. Trivial. The non-trivial part is being confident you have found every place this pattern exists — profile components, email functions, Inngest background jobs, share buttons — without just doing a grep and hoping you got them all. That is the part that chews through an afternoon.",
      },
      {
        type: "heading",
        level: 2,
        content: "I could not describe the problem — so I built something that could",
      },
      {
        type: "paragraph",
        content: "Partway through this, I hit a wall that I think most people in my position hit and do not talk about. I said out loud — and I am paraphrasing only slightly:",
      },
      {
        type: "callout",
        variant: "info",
        content: "I have a hard time crafting prompts or even knowing exactly what all the issues involve might be. So would there be, like, a way through the command line interface to extract information about my code that you would be able to then implement the improvements for?",
      },
      {
        type: "paragraph",
        content: "That question is the actual story of this session. Not the broken links — those were symptoms. The story is what happens when you cannot clearly articulate a problem but you know it exists. The answer I landed on was to stop trying to describe the problem and instead build something that reads the code directly and surfaces it. /audit is a Claude Code skill that scans the live codebase and produces a numbered punch list with file and line citations. No description required. You run it, it tells you what is wrong.",
      },
      {
        type: "heading",
        level: 2,
        content: "The first version of /audit was not forward-aware enough",
      },
      {
        type: "paragraph",
        content: "The first draft of /audit checked for things that were already broken — missing routes, hardcoded hex values, console.log in API routes. Useful, but not enough. I pushed back on it: is everything in this dynamic? It turned out the skill itself had hardcoded CLAUDE.md section numbers that would silently drift if the file was ever reorganized. Fixed. Then I pushed again: does this catch things we have not built yet, or only things that are already wrong? That question produced Scan 2.",
      },
      {
        type: "callout",
        variant: "tip",
        content: "Scan 2 is the forward-looking fragility check. It does not look for what is broken today. It looks for patterns that will produce the same class of bug when the codebase grows — a new contest type, a new email trigger, a new component that builds a contest link.",
      },
      {
        type: "heading",
        level: 2,
        content: "Scan 2: what it catches before things break",
      },
      {
        type: "paragraph",
        content: "Here is the exact spec Scan 2 runs against the live codebase:",
      },
      {
        type: "code",
        language: "markdown",
        content: `## SCAN 2 — URL FRAGILITY (future breakage)

A. Inline contest URL construction without contest_type
   Any component building /contests/... by hardcoding "ai-art" or "photo"
   as a string literal rather than deriving it from a contest_type variable.

B. Email functions missing contest_type in their signature
   Any function in lib/email.ts that constructs a /contests/... URL
   but does NOT receive contestType as a parameter.

C. Inngest functions building contest URLs without fetching contest_type
   Any function in inngest/functions/ that builds a contest URL but does
   not select contest_type from the DB query before constructing it.

D. Components that link to a contest but lack contest_type in props
   Any component that receives contest_id as a prop and builds a
   /contests/... link, but does NOT also receive contest_type as a prop.`,
      },
      {
        type: "paragraph",
        content: "These are not hypothetical. They are exactly the patterns that caused every broken link in this session. The difference with Scan 2 is timing: it catches them when the code is written, not when a user eventually clicks something and gets a 404.",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Broken link sources", value: "10+", sub: "found and fixed" },
          { label: "DB migrations", value: "1", sub: "user_activity_feed view rebuilt" },
          { label: "Files changed", value: "14", sub: "components, emails, Inngest" },
          { label: "Audit scans built", value: "8", sub: "including 1 forward-looking" },
        ],
      },
      {
        type: "paragraph",
        content: "Ten sources. Fourteen files. One root cause.",
      },
      {
        type: "heading",
        level: 2,
        content: "URL structure is a contract — design it before writing the first route",
      },
      {
        type: "paragraph",
        content: "I am not going to pretend the lesson here is subtle. /contest/[id] was the obvious first choice and it was wrong by the time photo contests existed. The new structure — /contests/[type]/[id] — handles every future contest type without touching a URL. The time to make that call is before the first route is written, not after you have spent an afternoon tracing 404s back to a decision you made three months ago.",
      },
      {
        type: "table",
        headers: ["Decision point", "Action", "Consequence"],
        rows: [
          ["Before first route", "Design /contests/[type]/[id]", "All downstream code is correct by default"],
          ["At photo contest launch", "Rename /contest/ to /contests/ai-art/", "10+ downstream references break silently"],
          ["After broken links found", "Fix each reference individually", "Works today, will break again for the next type"],
          ["After /audit Scan 2 built", "Catch the pattern at the source", "New contest types cannot introduce this bug"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "I had been fixing symptoms for an afternoon",
      },
      {
        type: "paragraph",
        content: "At some point in this session I stopped fixing links and started asking why there were so many of them. That question has a short answer: I had been treating a structural problem as a collection of individual bugs. Each fix felt complete because the link worked again. None of them addressed why the link was wrong in the first place. The root cause was one route change that propagated silently through a dozen references I did not know to check.",
      },
      {
        type: "paragraph",
        content: "When I stopped asking what is broken and started asking why does this keep happening, the answer was one sentence. That is the difference between an afternoon of patches and a system that cannot produce this bug again. /audit is what makes that question answerable without having to hold the entire codebase in your head first.",
      },
    ],
  },

  {
    slug: "supabase-rpc-replace-multiple-queries",
    title: "Why I replaced 5 database queries with one atomic Supabase function",
    excerpt: "Five sequential database queries in a vote handler create race conditions and ~200ms latency. One atomic PostgreSQL function eliminates both. Here is the exact problem, the fix, and what the refinement loop looked like getting there.",
    publishedAt: "2026-05-19",
    readingTime: 8,
    tags: ["Supabase", "PostgreSQL", "Performance"],
    sections: [
      {
        type: "paragraph",
        content: "The vote endpoint started as five sequential database calls: check the contest is active, verify the artwork exists, check for a duplicate vote, insert the vote row, increment the artwork count. It worked in testing. It was also fragile, slow, and had a race condition hiding in plain sight — the kind that only fires when two users click at the same millisecond.",
      },
      {
        type: "callout",
        variant: "info",
        content: "This is part of the Directed Output build log — every architectural decision behind AI Art Arena documented as it happened. The methodology that drives these decisions lives at /process.",
      },
      {
        type: "heading",
        level: 2,
        content: "What five sequential queries actually cost",
      },
      {
        type: "paragraph",
        content: "Each database query from a Vercel serverless function to Supabase involves a network round trip. On a good day that is 30-50ms per hop. Five hops means 150-250ms minimum before a response leaves the server — before rate limiting, before the response is serialised, before the client receives anything. For a vote button that should feel instant, that is a long time to wait.",
      },
      {
        type: "paragraph",
        content: "But the latency was not the real problem. The real problem was the gap between the duplicate-vote check and the vote insert. Two requests arriving within the same millisecond both pass the check — neither sees the other's vote yet, because neither has been written. Both insert. One user gets counted twice. The vote count is wrong, permanently, and there is no clean way to fix it without auditing every vote.",
      },
      {
        type: "comparison",
        left: {
          label: "5 sequential queries",
          items: [
            "~200ms minimum latency",
            "Race condition between check and insert",
            "Any query can fail independently",
            "No atomicity — partial writes possible",
            "Vote count can be wrong under concurrency",
          ],
        },
        right: {
          label: "1 atomic RPC function",
          items: [
            "~40ms — single round trip",
            "No race condition — atomicity guaranteed",
            "All-or-nothing transaction",
            "PostgreSQL enforces the invariants",
            "Vote count always correct",
          ],
        },
      },
      {
        type: "heading",
        level: 2,
        content: "The SECURITY DEFINER function",
      },
      {
        type: "paragraph",
        content: "PostgreSQL SECURITY DEFINER functions run as the function owner, not the calling user. More importantly for this use case: they execute as a single atomic transaction. No other query can interleave with them. The check-then-write pattern that creates a race condition in application code is immune to races inside a single transaction.",
      },
      {
        type: "code",
        language: "sql",
        content: `CREATE OR REPLACE FUNCTION public.submit_vote(
  p_artwork_id  UUID,
  p_user_id     UUID DEFAULT NULL,
  p_ip_hash     TEXT,
  p_email_hash  TEXT DEFAULT NULL
) RETURNS TABLE (success BOOLEAN, error_code TEXT, vote_count INTEGER)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_contest_id     UUID;
  v_contest_status TEXT;
  v_already_voted  BOOLEAN;
  v_new_count      INTEGER;
BEGIN
  -- Derive contest_id from artwork — prevents client from lying about which contest
  SELECT a.contest_id, c.status
  INTO v_contest_id, v_contest_status
  FROM artworks a JOIN contests c ON c.id = a.contest_id
  WHERE a.id = p_artwork_id;

  IF v_contest_id IS NULL  THEN RETURN QUERY SELECT FALSE, 'ARTWORK_NOT_FOUND'::TEXT,  0; RETURN; END IF;
  IF v_contest_status != 'active' THEN RETURN QUERY SELECT FALSE, 'CONTEST_NOT_ACTIVE'::TEXT, 0; RETURN; END IF;

  -- Check all three duplicate-vote vectors atomically
  SELECT EXISTS(
    SELECT 1 FROM votes v WHERE v.contest_id = v_contest_id
    AND (
      v.ip_hash    = p_ip_hash
      OR (p_user_id    IS NOT NULL AND v.user_id    = p_user_id)
      OR (p_email_hash IS NOT NULL AND v.email_hash = p_email_hash)
    )
  ) INTO v_already_voted;

  IF v_already_voted THEN RETURN QUERY SELECT FALSE, 'ALREADY_VOTED'::TEXT, 0; RETURN; END IF;

  INSERT INTO votes (artwork_id, contest_id, user_id, ip_hash, email_hash)
  VALUES (p_artwork_id, v_contest_id, p_user_id, p_ip_hash, p_email_hash);

  -- Alias table to avoid ambiguity with RETURNS TABLE column 'vote_count'
  UPDATE artworks AS aw SET vote_count = aw.vote_count + 1
  WHERE aw.id = p_artwork_id
  RETURNING aw.vote_count INTO v_new_count;

  RETURN QUERY SELECT TRUE, NULL::TEXT, v_new_count;
END;
$$;`,
      },
      {
        type: "heading",
        level: 2,
        content: "The ambiguous column bug that cost an hour",
      },
      {
        type: "paragraph",
        content: "The first working version of this function shipped a bug that only surfaced after the first real votes were cast. When the RETURNS TABLE declaration includes a column named vote_count, and the UPDATE clause does RETURNING vote_count, PostgreSQL cannot resolve which one you mean. It throws ERROR 42702: column reference is ambiguous — and every single vote submission returned a 500.",
      },
      {
        type: "callout",
        variant: "warning",
        content: "Fix: alias the table in the UPDATE clause. UPDATE artworks AS aw SET vote_count = aw.vote_count + 1 RETURNING aw.vote_count. The table alias gives PostgreSQL an unambiguous reference. Without the alias, it sees two columns named vote_count and refuses to proceed.",
      },
      {
        type: "paragraph",
        content: "This is the kind of bug the refinement loop catches — not by anticipating every edge case upfront, but by refusing to stop at 'it compiles and passes tests.' You push until you understand every line, then you push a bit further. The ambiguous column reference was not in the first version. It appeared in migration 17, after an iteration that changed the function signature. Catching it required reading the error, understanding what PostgreSQL was complaining about, and writing a migration that fixed it cleanly.",
      },
      {
        type: "heading",
        level: 2,
        content: "What the refinement loop looked like",
      },
      {
        type: "paragraph",
        content: "The function went through five migrations before it reached its current form. Each migration fixed something the previous version got wrong: the first added the function, the second fixed a double-increment trigger that was running alongside it, the third resolved the ambiguous column reference, the fourth removed a parameter that the client should never have been providing (contest_id — the function now derives it from artwork_id to prevent a client from lying about which contest it is voting on), and the fifth fixed a search_path security regression introduced by the fourth.",
      },
      {
        type: "callout",
        variant: "tip",
        content: "The full Directed Output methodology — how the refinement loop works and why the first response is never the answer — is at /process.",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Before (5 queries)", value: "~200ms", sub: "sequential round trips" },
          { label: "After (1 RPC)", value: "~40ms", sub: "single atomic transaction" },
          { label: "Latency reduction", value: "80%", sub: "p50 vote endpoint" },
          { label: "Migrations to get it right", value: "5", sub: "each one caught something real" },
        ],
      },
    ],
  },

  {
    slug: "privacy-safe-rate-limiting-nextjs",
    title: "How I enforced rate limits in Next.js without ever storing an IP address",
    excerpt: "Storing raw IP addresses is a GDPR liability. Hashing them one-way with a secret salt gives you everything you need for rate limiting with none of the exposure. Here is the exact implementation — and why the salt can never change after launch.",
    publishedAt: "2026-05-18",
    readingTime: 7,
    tags: ["Security", "Rate Limiting", "Upstash", "Next.js"],
    sections: [
      {
        type: "paragraph",
        content: "Rate limiting a voting system requires a stable identifier for each visitor. The obvious choice is the IP address. The problem: storing IP addresses is a GDPR liability. They are personal data in most EU interpretations. You need them for rate limiting but you should not keep them in plaintext — not in Redis, not in the database, not in logs.",
      },
      {
        type: "callout",
        variant: "info",
        content: "This is part of the Directed Output build log — every architectural decision behind AI Art Arena documented as it happened. The methodology lives at /process.",
      },
      {
        type: "heading",
        level: 2,
        content: "One-way hashing with a secret salt",
      },
      {
        type: "paragraph",
        content: "The solution is SHA-256 with a secret salt, truncated to 32 hex characters. The hash is deterministic — the same IP always produces the same hash — so you can use it as a stable rate-limit key. But it is not reversible. Given the hash, you cannot recover the original IP. The salt makes it resistant to rainbow table attacks.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// lib/utils.ts
import crypto from 'crypto';

export function hashIP(ip: string): string {
  return crypto
    .createHash('sha256')
    .update(ip + process.env.IP_HASH_SALT)
    .digest('hex')
    .slice(0, 32);
}

// lib/utils.ts — reading the real client IP from Next.js headers
export function getClientIP(request: Request): string {
  const headers = new Headers(request.headers);
  return (
    headers.get('x-real-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    '127.0.0.1'
  );
}`,
      },
      {
        type: "table",
        headers: ["Approach", "Reversible?", "GDPR risk", "Rate limiting works?"],
        rows: [
          ["Store raw IP", "Yes — plaintext", "High — PII in database and Redis", "Yes"],
          ["Hash without salt", "Partially — rainbow tables exist", "Medium", "Yes"],
          ["Hash with secret salt", "No — computationally infeasible", "Minimal", "Yes"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "Two separate salts for two separate purposes",
      },
      {
        type: "paragraph",
        content: "AI Art Arena uses two hash salts. IP_HASH_SALT is used for IP addresses throughout the application. VOTE_HASH_SALT is used exclusively for hashing email addresses into the votes table as a third duplicate-vote detection layer. They are separate environment variables deliberately: if one is compromised, the other is not affected. Using a single shared salt would mean a single leaked secret breaks both protections simultaneously.",
      },
      {
        type: "callout",
        variant: "warning",
        content: "Never use the same salt for IP hashes and email hashes. A compromised salt allows constructing a lookup table for that salt's hash space. Separate salts mean a single breach is contained.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why the salt can never change after launch",
      },
      {
        type: "paragraph",
        content: "This is the constraint that is easy to miss until it is too late. The salt is a secret input to a one-way hash. Every existing hash in the system was produced using the current salt. If you change the salt, all existing hashes become orphaned — the new salt produces different hashes for the same inputs, so the system cannot match a new vote attempt against existing vote records.",
      },
      {
        type: "table",
        headers: ["If you change IP_HASH_SALT after launch...", "Effect"],
        rows: [
          ["Redis rate limit keys", "All orphaned — every visitor can vote again immediately"],
          ["votes.ip_hash column", "Existing hashes unmatchable — IP duplicate detection broken"],
          ["Recovery path", "Must wipe all votes and Redis keys — full integrity reset"],
        ],
      },
      {
        type: "paragraph",
        content: "The env var file has a comment that reads: 'Generate once with openssl rand -base64 32. Never change after the first vote is cast.' That comment is not convention — it is a hard constraint. Rotating the salt is equivalent to deleting your vote history.",
      },
      {
        type: "heading",
        level: 2,
        content: "The sliding window vs fixed window decision",
      },
      {
        type: "paragraph",
        content: "Upstash Ratelimit offers both fixed window and sliding window algorithms. Fixed window has an exploitable boundary: vote at 11:59pm, vote again at 12:00am — two votes in two minutes, both within their respective windows. Sliding window tracks the rolling 24 hours and has no such boundary. For a system where one vote per contest is the core integrity guarantee, fixed window is not acceptable. All five rate limiters in this project use sliding window.",
      },
      {
        type: "callout",
        variant: "tip",
        content: "Rate limit keys are scoped per-contest, not per-day. The key format is ipHash:contestId — so the window resets per contest, not at midnight. An anonymous voter gets exactly one vote per contest regardless of when the contest runs.",
      },
    ],
  },

  {
    slug: "nextauth-v5-oauth-credentials-magic-link",
    title: "NextAuth v5: running GitHub OAuth, credentials, and magic links in the same app",
    excerpt: "Most NextAuth v5 tutorials cover one provider in isolation. Running all three in the same app — shared session types, a users table that handles all three, middleware that covers every case — is a different problem. Here is what the integration actually looks like.",
    publishedAt: "2026-05-17",
    readingTime: 9,
    tags: ["NextAuth", "Authentication", "Next.js", "App Router"],
    sections: [
      {
        type: "paragraph",
        content: "The auth requirements for AI Art Arena were straightforward on paper: GitHub OAuth for developers who want to sign in quickly, email/password for users who prefer not to use OAuth, and magic links for users who want passwordless but do not have a GitHub account. In practice, combining all three in a single NextAuth v5 setup with a shared users table and consistent session shape took considerably more refinement than any single tutorial covers.",
      },
      {
        type: "callout",
        variant: "info",
        content: "This is part of the Directed Output build log. The methodology — how the refinement loop turns undocumented problems into solutions you actually own — is at /process.",
      },
      {
        type: "heading",
        level: 2,
        content: "The three-provider problem",
      },
      {
        type: "paragraph",
        content: "Each provider has a different relationship with user creation. GitHub OAuth creates a user row on first sign-in if one does not exist. Credentials authentication requires the user to already exist — it is verifying an existing identity, not creating a new one. Magic links need to create the user if they do not exist, then send a tokenised email link. All three flows need to land in the same users table, produce the same session shape, and be treated identically downstream.",
      },
      {
        type: "table",
        headers: ["Provider", "Creates user?", "Requires existing user?", "Gotcha"],
        rows: [
          ["GitHub OAuth", "Yes — first sign-in", "No", "GitHub email can be null if set to private — must handle the null case"],
          ["Credentials", "No", "Yes", "Password must be hashed with bcrypt — never store plaintext, never compare plaintext"],
          ["Magic link", "Yes — if not exists", "No", "Resend client must be instantiated inside the handler, never at module level"],
        ],
      },
      {
        type: "heading",
        level: 2,
        content: "The auth.ts configuration",
      },
      {
        type: "paragraph",
        content: "In NextAuth v5, the entire configuration moves from app/api/auth/[...nextauth]/route.ts to a top-level auth.ts file. The route file becomes a one-liner that re-exports the handlers. This separation matters because auth.ts can be imported directly by Server Components, middleware, and API routes — no more passing authOptions around.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// auth.ts
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    GitHub({ clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! }),
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async ({ email, password }) => {
        const { data: user } = await supabase
          .from('users').select('id, email, password_hash, role').eq('email', email).single();
        if (!user || !user.password_hash) return null;
        const valid = await bcrypt.compare(password as string, user.password_hash);
        return valid ? { id: user.id, email: user.email, role: user.role } : null;
      },
    }),
    // Magic link — uses Resend. Client instantiated inside sendVerificationRequest, not here.
    Resend({ apiKey: process.env.RESEND_API_KEY, from: 'noreply@olliedoesis.dev' }),
  ],
  callbacks: {
    async session({ session, token }) {
      if (token.sub) {
        const { data: user } = await supabase
          .from('users').select('id, role').eq('id', token.sub).single();
        session.user.id   = user?.id   ?? token.sub;
        session.user.role = user?.role ?? 'user';
      }
      return session;
    },
  },
});`,
      },
      {
        type: "heading",
        level: 2,
        content: "Middleware: wrapping auth() instead of withAuth()",
      },
      {
        type: "paragraph",
        content: "The v4 middleware used withAuth() from next-auth/middleware. In v5 that export is gone. The new pattern exports a default function that wraps auth() — your middleware logic runs as a callback inside the NextAuth auth handler. This means security headers, redirects, and auth checks all live in one file and share the same request context.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// middleware.ts
import { auth } from '@/auth';

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;

  // Admin route protection — redirect to sign-in if not admin
  if (nextUrl.pathname.startsWith('/admin')) {
    if (!session?.user || session.user.role !== 'admin') {
      return NextResponse.redirect(new URL('/signin', nextUrl));
    }
  }

  // Apply security headers to every response
  return applySecurityHeaders(NextResponse.next());
});

export const config = {
  // Exclude static assets from auth processing — saves ~40ms per static request
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)'],
};`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "The session callback fires on every request when using the JWT strategy. Keep it fast — a slow session callback adds latency to every authenticated page load. The Supabase query inside it should hit a cached row in practice, but watch this with profiling if latency becomes a problem.",
      },
      {
        type: "heading",
        level: 2,
        content: "Session type augmentation",
      },
      {
        type: "paragraph",
        content: "By default NextAuth's Session type only includes name, email, and image. Adding id and role requires TypeScript module augmentation. Without it, every access to session.user.role will produce a type error — and you will be tempted to add 'as any' casts, which defeats the purpose of having types at all.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// types/next-auth.d.ts
import 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id:    string;
      email: string;
      name:  string | null;
      image: string | null;
      role:  'user' | 'admin';
    };
  }
}`,
      },
    ],
  },

  {
    slug: "supabase-realtime-vote-counter-ssr-hydration",
    title: "Building a live vote counter that hydrates from SSR without a flash",
    excerpt: "A Supabase Realtime subscription updates vote counts live. The initial count comes from SSR. Get the handoff wrong and users see a flash of zero. Get it right and there is no visible transition at all — the count is correct from the first render.",
    publishedAt: "2026-05-16",
    readingTime: 7,
    tags: ["Supabase", "Next.js", "App Router", "Performance"],
    sections: [
      {
        type: "paragraph",
        content: "The contest page renders vote counts on the server — a Server Component fetches artworks and their current vote totals at request time. Then a Client Component takes over and subscribes to Supabase Realtime so the counts update live as other users vote. The problem is the gap between those two moments: if the Client Component fetches its own initial data, there is a window where it shows zero before the real count arrives.",
      },
      {
        type: "callout",
        variant: "info",
        content: "This is part of the Directed Output build log. The full methodology lives at /process.",
      },
      {
        type: "heading",
        level: 2,
        content: "The wrong approach: fetch in useEffect",
      },
      {
        type: "paragraph",
        content: "The intuitive approach when building a real-time counter is to fetch the initial count in a useEffect and then subscribe to updates. This is the pattern most Supabase Realtime examples show. It has a visible flaw: the component renders with whatever initial state you provide (usually 0 or undefined), then the useEffect fires after hydration, the fetch resolves, and the count updates. On a slow connection this flash is obvious. Even on a fast connection it introduces an unnecessary network request.",
      },
      {
        type: "comparison",
        left: {
          label: "Fetch in useEffect",
          items: [
            "Count is 0 on first render",
            "Visible jump when fetch resolves",
            "Extra network round trip per component",
            "Duplicates work the Server Component already did",
            "Cannot benefit from SSR caching",
          ],
        },
        right: {
          label: "initialCount prop from SSR",
          items: [
            "Count is correct on first render",
            "No visible transition",
            "No additional network request",
            "Server Component's fetch is the source of truth",
            "ISR cache (revalidate=60) applies to the initial fetch",
          ],
        },
      },
      {
        type: "heading",
        level: 2,
        content: "The correct pattern",
      },
      {
        type: "paragraph",
        content: "The Server Component fetches artworks and passes vote_count as a prop to the Client Component. The Client Component uses that value as the useState initial value. The Realtime subscription only updates the state when a new vote arrives — it never needs to fetch the current count because it already has it.",
      },
      {
        type: "code",
        language: "typescript",
        content: `// ✅ LiveVoteCount.tsx — Client Component
'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function LiveVoteCount({ artworkId, initialCount }: {
  artworkId: string;
  initialCount: number; // comes from SSR — never 0
}) {
  const [count, setCount] = useState(initialCount); // correct from first render

  useEffect(() => {
    const supabase = createClient(); // browser client — inside useEffect only
    const channel = supabase
      .channel(\`artwork-votes-\${artworkId}\`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'artworks',
        filter: \`id=eq.\${artworkId}\`,
      }, (payload) => {
        setCount((payload.new as { vote_count: number }).vote_count);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); }; // cleanup on unmount
  }, [artworkId]);

  return <span>{count.toLocaleString()}</span>;
}`,
      },
      {
        type: "callout",
        variant: "warning",
        content: "Create the Supabase browser client inside useEffect, never at module level. The browser client calls createBrowserClient which accesses environment variables that only exist in the browser context. Creating it at module level causes SSR errors during build.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why the channel filter matters for performance",
      },
      {
        type: "paragraph",
        content: "Without the filter clause, a Supabase Realtime subscription on the artworks table receives every UPDATE to every artwork row in the database. With filter: id=eq.artworkId, the subscription only fires when the specific artwork this component is displaying gets updated. On a contest page with 6 artworks, that is 6 filtered subscriptions rather than 6 unfiltered subscriptions each receiving all 6 updates on every vote.",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Realtime events per vote", value: "1 per component", sub: "with filter — targeted" },
          { label: "Without filter", value: "6x per vote", sub: "every component gets every update" },
          { label: "Network messages saved", value: "83%", sub: "on a 6-artwork contest" },
          { label: "Initial render flash", value: "0", sub: "count correct from first paint" },
        ],
      },
    ],
  },

  {
    slug: "nextjs-og-image-edge-runtime-gotchas",
    title: "Dynamic OG images in Next.js: every edge runtime constraint in one place",
    excerpt: "The next/og ImageResponse API looks simple until you hit the edge runtime. No fs module. No Node.js crypto. CSS limited to flexbox. Font loading via fetch only. Remote images need base64 encoding. Here is every gotcha encountered building contest preview images for AI Art Arena.",
    publishedAt: "2026-05-15",
    readingTime: 6,
    tags: ["Next.js", "Performance", "App Router"],
    sections: [
      {
        type: "paragraph",
        content: "Every archived contest on AI Art Arena has a unique social preview — the winning artwork, the vote count, the contest number. When the page is shared on Twitter or pasted in Slack, the preview shows the actual winner rather than a generic site thumbnail. Building this with next/og is the right tool, but the edge runtime has constraints that the official documentation glosses over. Here is every one of them.",
      },
      {
        type: "callout",
        variant: "info",
        content: "This is part of the Directed Output build log. The methodology — how the refinement loop turns undocumented constraints into working solutions — is at /process.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why this route lives outside /api/v1/",
      },
      {
        type: "paragraph",
        content: "Every API route in this project uses the /api/v1/ prefix — it is the versioning convention and it signals that the endpoint is a typed, structured API that accepts and returns JSON. The OG image route returns a PNG, not JSON. It is a public media endpoint, not an API. Putting it at /api/v1/og would be misleading. It lives at /api/og/ — same /api/ prefix, different intent.",
      },
      {
        type: "heading",
        level: 2,
        content: "The constraints, one by one",
      },
      {
        type: "table",
        headers: ["Constraint", "What breaks", "Fix"],
        rows: [
          ["No fs module", "Cannot read font files from disk", "Fetch the font from a public URL or from /public/ via fetch()"],
          ["CSS: flexbox only", "Grid, position:absolute, many properties unsupported", "Satori (the underlying renderer) only supports a subset of CSS — plan layouts in flexbox"],
          ["No Node.js crypto", "crypto.createHash() does not exist", "Use Web Crypto API: await crypto.subtle.digest('SHA-256', buffer)"],
          ["Remote images", "Cannot use an <img> src directly from Supabase Storage", "Fetch the image, convert to base64 data URL, use that as src"],
          ["Font loading", "Fonts must be ArrayBuffer, not file paths", "fetch('/fonts/Syne-Bold.ttf').then(r => r.arrayBuffer())"],
        ],
      },
      {
        type: "code",
        language: "typescript",
        content: `// app/api/og/archive/[contestNumber]/route.tsx
import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ contestNumber: string }> }
) {
  const { contestNumber } = await params;

  // Fetch contest data — supabase public client works in edge runtime
  const supabase = createPublicClient();
  const { data: contest } = await supabase
    .from('contests')
    .select('title, artworks(title, image_url, vote_count)')
    .eq('contest_number', parseInt(contestNumber))
    .eq('status', 'archived')
    .maybeSingle();

  // Load font as ArrayBuffer — no fs module in edge runtime
  const fontData = await fetch(new URL('/fonts/Syne-Bold.ttf', process.env.NEXT_PUBLIC_SITE_URL!))
    .then(r => r.arrayBuffer());

  // Load winner image as base64 — remote images need this
  const winner = contest?.artworks?.[0];
  let imageData = '';
  if (winner?.image_url) {
    const imgResponse = await fetch(winner.image_url);
    const buffer = await imgResponse.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    imageData = \`data:image/jpeg;base64,\${base64}\`;
  }

  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#08080e' }}>
        {imageData && <img src={imageData} style={{ width: '50%', height: '100%', objectFit: 'cover' }} />}
        <div style={{ display: 'flex', flexDirection: 'column', padding: '48px', flex: 1 }}>
          <span style={{ color: '#a78bfa', fontSize: 14, fontWeight: 700, letterSpacing: '0.15em' }}>
            CONTEST #{contestNumber} WINNER
          </span>
          <span style={{ color: '#eeeeff', fontSize: 32, fontWeight: 800, marginTop: 16 }}>
            {winner?.title ?? 'AI Art Arena'}
          </span>
          <span style={{ color: '#7878a0', fontSize: 18, marginTop: 12 }}>
            {winner?.vote_count?.toLocaleString()} votes
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'Syne', data: fontData, weight: 800 }] }
  );
}`,
      },
      {
        type: "callout",
        variant: "success",
        content: "Edge OG image routes are cached aggressively by Vercel. The first request for a given contest number generates the image and pays the fetch cost. Every subsequent share serves the cached version from the edge. For archived contests that never change, this generation cost is paid exactly once per contest.",
      },
      {
        type: "heading",
        level: 2,
        content: "What the refinement looked like",
      },
      {
        type: "paragraph",
        content: "The first version used a local font file via fs.readFileSync. It compiled. It threw a runtime error on the first request because fs does not exist in the edge runtime. The second version fetched the font from a URL. It worked locally but timed out in production because the fetch was hitting the production URL during a cold start — a circular dependency. The third version fetched the font from a relative path using the NEXT_PUBLIC_SITE_URL environment variable, which resolved correctly in both environments. That is three iterations to get font loading right — none of which were caught by TypeScript or the test suite.",
      },
      {
        type: "paragraph",
        content: "This is the pattern that Directed Output is built around. The first response gets you to a version that compiles. The second gets you to a version that works in development. The third gets you to a version you actually understand and can maintain. Stopping at the first working version means you are one cold start away from a production failure.",
      },
    ],
  },
  {
    slug: "prompt-forward-voting-two-axis-schema",
    title: "Why I added a second voting axis — and the schema trade-off that almost didn't work",
    excerpt: "Every AI art voting platform asks one question: which image is better? We added a second: did it nail the prompt? Here is exactly what that required at the schema level, why a junction table beats a simple counter, and the one design decision the obvious approach gets wrong.",
    publishedAt: "2026-05-21",
    readingTime: 8,
    featured: true,
    tags: ["PostgreSQL", "Supabase", "Product", "Architecture"],
    sections: [
      {
        type: "paragraph",
        content: "Every AI art voting platform asks one question: which image is prettier? AI Art Arena now asks two. The first is the main vote — which artwork do you want to win? The second is a separate signal: did this image actually nail the prompt that generated it? Those are not the same question, and conflating them is why most platforms surface beautiful-but-off-topic images at the top of their rankings.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why two axes instead of one",
      },
      {
        type: "paragraph",
        content: "The insight comes from how AI art is actually evaluated by practitioners. A technically impressive generation that ignores the prompt is a failure. A less flashy image that hits every element of a complex prompt is a success. If your voting system only captures aesthetic preference, you are not measuring skill — you are measuring luck and style popularity. Separating the two signals lets the leaderboard mean something beyond 'which image looked nicest this week.'",
      },
      {
        type: "callout",
        variant: "info",
        content: "The prompt-execution rating is intentionally one-way and one-per-user: you either think it nailed the prompt or you do not weigh in. There is no downvote. This keeps the signal clean — it measures confidence in prompt execution, not comparative preference.",
      },
      {
        type: "heading",
        level: 2,
        content: "The schema decision: junction table vs. counter column",
      },
      {
        type: "paragraph",
        content: "The obvious approach is a single integer column: add prompt_score to artworks, increment it on each rating. Two lines of SQL, done. The problem is deduplication. With only a counter, there is no way to enforce one-rating-per-user at the database level. You need application logic, and application logic has race conditions.",
      },
      {
        type: "comparison",
        left: {
          label: "Counter column only",
          items: [
            "Two lines of SQL",
            "No dedup at DB level — relies on application check",
            "Race condition: two concurrent requests both pass the check, both increment",
            "No audit trail — cannot query who rated what",
            "Cannot retroactively verify or correct counts",
          ],
        },
        right: {
          label: "Junction table + counter",
          items: [
            "More schema to maintain",
            "UNIQUE INDEX enforces one-per-IP and one-per-user at DB level",
            "Atomic RPC: INSERT then UPDATE in one transaction, no race possible",
            "Full audit trail in prompt_votes",
            "Counter can always be recomputed from the junction table",
          ],
        },
      },
      {
        type: "paragraph",
        content: "The junction table wins. It is more schema to write once, and it eliminates an entire class of bugs permanently. The same reasoning applied to the main vote system — migration 20240001 introduced the votes table, and migration 20240003 replaced five sequential queries with a single atomic SECURITY DEFINER function. Prompt votes follow the same pattern.",
      },
      {
        type: "heading",
        level: 2,
        content: "The RPC: submit_prompt_vote",
      },
      {
        type: "code",
        language: "sql",
        content: `CREATE OR REPLACE FUNCTION submit_prompt_vote(
  p_artwork_id UUID,
  p_user_id    UUID DEFAULT NULL,
  p_ip_hash    TEXT DEFAULT ''
)
RETURNS TABLE (
  success       BOOLEAN,
  error_code    TEXT,
  prompt_score  INTEGER,
  contest_id    UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_contest_id UUID;
  v_status     TEXT;
  v_score      INTEGER;
BEGIN
  -- Resolve artwork → contest in one join
  SELECT a.contest_id, c.status
    INTO v_contest_id, v_status
    FROM artworks a JOIN contests c ON c.id = a.contest_id
   WHERE a.id = p_artwork_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'ARTWORK_NOT_FOUND'::TEXT, 0, NULL::UUID;
    RETURN;
  END IF;

  IF v_status <> 'active' THEN
    RETURN QUERY SELECT FALSE, 'CONTEST_NOT_ACTIVE'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  -- Dedup: IP already rated this artwork?
  IF EXISTS (SELECT 1 FROM prompt_votes pv
              WHERE pv.artwork_id = p_artwork_id AND pv.ip_hash = p_ip_hash) THEN
    RETURN QUERY SELECT FALSE, 'ALREADY_PROMPT_VOTED'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  -- Dedup: authenticated user already rated?
  IF p_user_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM prompt_votes pv
     WHERE pv.artwork_id = p_artwork_id AND pv.user_id = p_user_id
  ) THEN
    RETURN QUERY SELECT FALSE, 'ALREADY_PROMPT_VOTED'::TEXT, 0, v_contest_id;
    RETURN;
  END IF;

  INSERT INTO prompt_votes (artwork_id, contest_id, user_id, ip_hash)
    VALUES (p_artwork_id, v_contest_id, p_user_id, p_ip_hash);

  UPDATE artworks AS aw SET prompt_score = aw.prompt_score + 1
   WHERE aw.id = p_artwork_id
  RETURNING aw.prompt_score INTO v_score;

  RETURN QUERY SELECT TRUE, NULL::TEXT, v_score, v_contest_id;
END;
$$;`,
      },
      {
        type: "paragraph",
        content: "The function is SECURITY DEFINER with SET search_path = public, pg_temp. This is required any time you write a function that touches tables the caller's role cannot directly access — without it, a schema search path attack can redirect table lookups to attacker-controlled objects. The same flag appears on submit_vote. It is not optional.",
      },
      {
        type: "heading",
        level: 2,
        content: "The design decision that almost went wrong",
      },
      {
        type: "paragraph",
        content: "The first version of the RETURNS TABLE included a column also named contest_id. The function body uses a local variable named v_contest_id, and the RETURN QUERY selects v_contest_id into the output column named contest_id. This looks fine. PostgreSQL sees it differently: inside a plpgsql function, when you reference contest_id unqualified, the engine cannot determine whether you mean the output column or a table column. This is error 42702 — ambiguous column reference — and it is the same class of bug that required migration 20240022 on the main submit_vote function.",
      },
      {
        type: "callout",
        variant: "warning",
        content: "PostgreSQL error 42702 (ambiguous column reference) inside RETURNS TABLE functions: always prefix local variables with a letter that cannot collide with column names. The convention here is v_ for local variables and p_ for parameters. Both prefixes were applied from the start on submit_prompt_vote, which is why it compiled cleanly — the lesson from migration 20240022 was already in the pattern.",
      },
      {
        type: "heading",
        level: 2,
        content: "The API route: same pattern as submit_vote",
      },
      {
        type: "code",
        language: "typescript",
        content: `// POST /api/v1/prompt-vote — follows the same op order as /api/v1/vote:
// 1. Parse body
// 2. Zod validate (PromptVoteSchema — just artwork_id, same as VoteSchema)
// 3. Resolve identity (auth() — non-fatal, falls back to anonymous)
// 4. Hash IP — reject if no headers
// 5. Rate limit (promptVoteRateLimit — 50/IP/24h, separate prefix in Redis)
// 6. Verify artwork exists via publicClient (no-cookie, ISR-safe)
// 7. Call submit_prompt_vote RPC
// 8. revalidatePath on success`,
      },
      {
        type: "paragraph",
        content: "The rate limit key for prompt votes is the raw IP hash — no contest scoping, because prompt votes are per-artwork, not per-contest. A single IP can rate-vote every artwork in a contest (each is a distinct rating), so the 50/24h cap is generous enough not to block normal behavior while still preventing scripted flooding.",
      },
      {
        type: "heading",
        level: 2,
        content: "What this unlocks on the product side",
      },
      {
        type: "metric-grid",
        items: [
          { label: "Voting axes", value: "2", sub: "aesthetic + prompt execution" },
          { label: "DB round trips per prompt vote", value: "1", sub: "atomic RPC" },
          { label: "Race condition vectors", value: "0", sub: "UNIQUE INDEX + transaction" },
          { label: "Lines of new application code", value: "~130", sub: "route + component + schema" },
        ],
      },
      {
        type: "paragraph",
        content: "The prompt score is displayed on every artwork card that has a prompt attached. During an active contest, voters see a small 'Nailed the prompt' button below the prompt text. After voting, it shows the current count. When a contest ends, cards show the final tally. The data is now available to drive future features: a 'prompt accuracy' filter on the leaderboard, a combined score that weights both axes, or a dedicated 'most technically precise' award alongside the main winner.",
      },
      {
        type: "heading",
        level: 2,
        content: "Why this is the Directed Output approach in practice",
      },
      {
        type: "paragraph",
        content: "The first instinct — from both a developer and from an AI assistant given a loose spec — is to add a counter column and move on. That is the path of least resistance. It works until two users click at the same millisecond, and then it does not. The junction table approach required writing more SQL up front, but it eliminates the race condition class entirely and gives us an audit trail we did not know we needed until we started thinking about how to recompute counts after a data integrity issue.",
      },
      {
        type: "paragraph",
        content: "Directed Output is not about accepting every suggestion. It is about knowing which shortcut to refuse. The counter-only approach was refused. The junction table + RPC pattern was already proven by the main vote system. The only question was whether to copy the pattern or invent a new one — and copying a proven pattern is almost always the right call.",
      },
    ],
  },
];

export const ALL_POSTS: BlogPost[] = [...BUILD_LOG_POSTS, ...BLOG_POSTS];

export function getPostBySlug(slug: string): BlogPost | undefined {
  return ALL_POSTS.find((p) => p.slug === slug);
}

export function getAllSlugs(): string[] {
  return ALL_POSTS.map((p) => p.slug);
}

export function getRelatedPosts(slug: string, limit = 2): BlogPost[] {
  const isBuildLog = BUILD_LOG_POSTS.some((p) => p.slug === slug);
  const pool = isBuildLog ? BUILD_LOG_POSTS : BLOG_POSTS;
  return pool.filter((p) => p.slug !== slug).slice(0, limit);
}
