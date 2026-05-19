import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/server";
import { JsonLd } from "@/components/layout/JsonLd";
import { ArtMosaic } from "@/components/home/ArtMosaic";
import { LastWinner } from "@/components/home/LastWinner";
import { BUILD_LOG_POSTS } from "@/lib/blog";
import { EmailCapture } from "@/components/home/EmailCapture";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Directed Output — AI-assisted development done with intention",
  description:
    "Vibe coding gets you to version one. Directed Output gets you to something you would actually put your name on. Follow the build log as AI Art Arena is built in public.",
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: "Directed Output — AI-assisted development done with intention",
    description:
      "Vibe coding gets you to version one. Directed Output gets you to something you would actually put your name on.",
    url: SITE_URL,
    siteName: "Directed Output",
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "Directed Output" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Directed Output",
    description: "Vibe coding gets you to version one. Directed Output gets you to something you would actually put your name on.",
    images: [`${SITE_URL}/og-image.png`],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Directed Output",
  description: "AI-assisted development done with intention. Building AI Art Arena in public.",
  url: SITE_URL,
  author: { "@type": "Person", name: "Oliver White", url: `${SITE_URL}/about` },
};

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div
      style={{
        background: "var(--color-bg-surface)",
        border: "1px solid var(--color-border-subtle)",
        borderRadius: "14px",
        padding: "24px 28px",
        flex: "1 1 160px",
      }}
    >
      <p
        style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "2rem",
          fontWeight: 500,
          color: "var(--color-purple-light)",
          margin: "0 0 6px",
          letterSpacing: "-0.02em",
        }}
      >
        {value}
      </p>
      <p
        style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "var(--color-text-muted)",
          margin: 0,
        }}
      >
        {label}
      </p>
    </div>
  );
}

// ─── Step card ────────────────────────────────────────────────────────────────

function StepCard({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <div
      style={{
        background: "var(--color-bg-surface)",
        border: "1px solid var(--color-border-subtle)",
        borderRadius: "14px",
        padding: "28px",
        flex: "1 1 180px",
      }}
    >
      <p
        style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "11px",
          fontWeight: 700,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--color-purple-light)",
          margin: "0 0 12px",
        }}
      >
        {number}
      </p>
      <h3
        style={{
          fontFamily: "var(--font-syne)",
          fontSize: "1rem",
          fontWeight: 700,
          color: "var(--color-text)",
          margin: "0 0 8px",
          letterSpacing: "-0.01em",
        }}
      >
        {title}
      </h3>
      <p
        style={{
          fontSize: "0.875rem",
          color: "var(--color-text-muted)",
          margin: 0,
          lineHeight: 1.65,
        }}
      >
        {body}
      </p>
    </div>
  );
}

// ─── Blog post card ───────────────────────────────────────────────────────────

function PostCard({
  slug,
  title,
  excerpt,
  tags,
  readingTime,
}: {
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  readingTime: number;
}) {
  return (
    <Link href={`/blog/${slug}`} style={{ textDecoration: "none", flex: "1 1 280px" }}>
      <article
        className="blog-post-row"
        style={{
          height: "100%",
          background: "var(--color-bg-surface)",
          border: "1px solid var(--color-border-subtle)",
          borderRadius: "14px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          transition: "border-color 0.2s, transform 0.2s",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              style={{
                fontFamily: "var(--font-dm-mono)",
                fontSize: "9px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--color-purple-light)",
                background: "var(--color-purple-dim)",
                padding: "2px 8px",
                borderRadius: "100px",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
        <h3
          style={{
            fontFamily: "var(--font-syne)",
            fontSize: "0.9375rem",
            fontWeight: 700,
            color: "var(--color-text)",
            margin: 0,
            lineHeight: 1.35,
            letterSpacing: "-0.01em",
            flex: 1,
          }}
        >
          {title}
        </h3>
        <p
          style={{
            fontSize: "0.8125rem",
            color: "var(--color-text-muted)",
            margin: 0,
            lineHeight: 1.6,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {excerpt}
        </p>
        <p
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            color: "var(--color-text-dim)",
            margin: 0,
          }}
        >
          {readingTime} min read →
        </p>
      </article>
    </Link>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const supabase = createPublicClient();

  // Stats
  const { data: statsRows } = await supabase.rpc("get_homepage_stats");
  const stats = statsRows?.[0];

  // Mosaic artworks — latest 6 from any active or archived contest
  const { data: mosaicArtworks } = await supabase
    .from("artworks")
    .select("id, title, image_url")
    .order("created_at", { ascending: false })
    .limit(6);

  // Last winner — highest-voted artwork from the most recent archived contest
  const { data: lastContestRows } = await supabase
    .from("contests")
    .select("id, contest_number")
    .eq("status", "archived")
    .order("contest_number", { ascending: false })
    .limit(1);

  const lastContest = lastContestRows?.[0];

  const { data: winnerRows } = lastContest
    ? await supabase
        .from("artworks")
        .select("id, title, image_url, vote_count, contest_id")
        .eq("contest_id", lastContest.id)
        .order("vote_count", { ascending: false })
        .limit(1)
    : { data: null };

  const winner = winnerRows?.[0];

  const recentPosts = BUILD_LOG_POSTS.slice(0, 3);

  return (
    <>
      <JsonLd data={jsonLd} />

      <div className="animate-page" style={{ paddingTop: "0", paddingBottom: "100px" }}>

        {/* ── Mosaic ── */}
        {mosaicArtworks && mosaicArtworks.length > 0 && (
          <ArtMosaic artworks={mosaicArtworks} />
        )}

        <div className="shell">

          {/* ── Hero ── */}
          <section style={{ marginBottom: "80px" }}>
            <p
              style={{
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--color-purple-light)",
                fontFamily: "var(--font-dm-mono)",
                marginBottom: "20px",
              }}
            >
              Directed Output
            </p>

            <h1
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "clamp(2.25rem, 6vw, 3.75rem)",
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: "var(--color-text)",
                margin: "0 0 24px",
                lineHeight: 1.05,
                maxWidth: "780px",
              }}
            >
              Vibe coding gets you to version one.
              <br />
              <span style={{ color: "var(--color-text-muted)" }}>
                Directed Output gets you to something
                you would actually put your name on.
              </span>
            </h1>

            <p
              style={{
                fontSize: "1.0625rem",
                color: "var(--color-text-muted)",
                maxWidth: "560px",
                lineHeight: 1.7,
                margin: "0 0 36px",
              }}
            >
              AI-assisted development done with intention. Every decision
              behind this project is documented in{" "}
              <Link
                href="/blog"
                style={{ color: "var(--color-purple-light)", textDecoration: "none" }}
              >
                the build log
              </Link>
              . The methodology is at{" "}
              <Link
                href="/process"
                style={{ color: "var(--color-purple-light)", textDecoration: "none" }}
              >
                the refinement loop
              </Link>
              .
            </p>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <Link
                href="/process"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "var(--color-purple)",
                  color: "#fff",
                  fontFamily: "var(--font-syne)",
                  fontSize: "0.9375rem",
                  fontWeight: 700,
                  padding: "12px 24px",
                  borderRadius: "100px",
                  textDecoration: "none",
                  letterSpacing: "-0.01em",
                }}
              >
                How Directed Output works →
              </Link>
              <Link
                href="/blog"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "transparent",
                  color: "var(--color-text-muted)",
                  fontFamily: "var(--font-syne)",
                  fontSize: "0.9375rem",
                  fontWeight: 600,
                  padding: "12px 24px",
                  borderRadius: "100px",
                  textDecoration: "none",
                  border: "1px solid var(--color-border-subtle)",
                  letterSpacing: "-0.01em",
                }}
              >
                Follow the build →
              </Link>
            </div>
          </section>

          {/* ── Contrast block ── */}
          <section style={{ marginBottom: "80px" }}>
            <p
              style={{
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--color-purple-light)",
                fontFamily: "var(--font-dm-mono)",
                marginBottom: "24px",
              }}
            >
              The difference
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
              }}
            >
              {/* Vibe coding */}
              <div
                style={{
                  background: "var(--color-status-error-dim)",
                  border: "1px solid rgba(248,113,113,0.15)",
                  borderRadius: "14px",
                  padding: "28px",
                }}
              >
                <p
                  style={{
                    fontFamily: "var(--font-dm-mono)",
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: "var(--color-status-error)",
                    margin: "0 0 20px",
                  }}
                >
                  Vibe coding
                </p>
                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "10px" }}>
                  {[
                    "One prompt, accept all",
                    "Fast to start — slow to fix",
                    "Can not explain what it built",
                    "Breaks in production",
                    "AI drives, you passenger",
                  ].map((item) => (
                    <li
                      key={item}
                      style={{
                        fontSize: "0.875rem",
                        color: "var(--color-text-muted)",
                        lineHeight: 1.5,
                        display: "flex",
                        gap: "10px",
                        alignItems: "flex-start",
                      }}
                    >
                      <span style={{ color: "var(--color-status-error)", flexShrink: 0 }}>·</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Directed Output */}
              <div
                style={{
                  background: "var(--color-status-success-dim)",
                  border: "1px solid rgba(52,211,153,0.15)",
                  borderRadius: "14px",
                  padding: "28px",
                }}
              >
                <p
                  style={{
                    fontFamily: "var(--font-dm-mono)",
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: "var(--color-status-success)",
                    margin: "0 0 20px",
                  }}
                >
                  Directed Output
                </p>
                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "10px" }}>
                  {[
                    "A conversation you refuse to end until it is right",
                    "Fast to start — and finish",
                    "Can explain every line",
                    "Ships with confidence",
                    "You drive, AI builds",
                  ].map((item) => (
                    <li
                      key={item}
                      style={{
                        fontSize: "0.875rem",
                        color: "var(--color-text-muted)",
                        lineHeight: 1.5,
                        display: "flex",
                        gap: "10px",
                        alignItems: "flex-start",
                      }}
                    >
                      <span style={{ color: "var(--color-status-success)", flexShrink: 0 }}>·</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ marginTop: "16px", textAlign: "center" }}>
              <Link
                href="/process"
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "12px",
                  color: "var(--color-purple-light)",
                  textDecoration: "none",
                  letterSpacing: "0.04em",
                }}
              >
                Read how the methodology works →
              </Link>
            </div>
          </section>

          {/* ── Proof strip ── */}
          <section style={{ marginBottom: "80px" }}>
            <p
              style={{
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--color-purple-light)",
                fontFamily: "var(--font-dm-mono)",
                marginBottom: "12px",
              }}
            >
              This methodology built something real
            </p>
            <p
              style={{
                fontSize: "1rem",
                color: "var(--color-text-muted)",
                maxWidth: "560px",
                lineHeight: 1.65,
                margin: "0 0 32px",
              }}
            >
              AI Art Arena is a live voting contest platform built entirely
              through the Directed Output process. Every decision is
              documented. Every line is understood.{" "}
              <Link
                href="/contests"
                style={{ color: "var(--color-purple-light)", textDecoration: "none" }}
              >
                See the project →
              </Link>
            </p>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <StatCard
                value={stats?.total_votes != null ? Number(stats.total_votes).toLocaleString() : "—"}
                label="Total votes cast"
              />
              <StatCard
                value={stats?.total_artworks != null ? Number(stats.total_artworks).toLocaleString() : "—"}
                label="Artworks submitted"
              />
              <StatCard
                value={stats?.total_contests != null ? Number(stats.total_contests).toLocaleString() : "—"}
                label="Contests run"
              />
            </div>
          </section>

          {/* ── Refinement loop ── */}
          <section style={{ marginBottom: "80px" }}>
            <p
              style={{
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "var(--color-purple-light)",
                fontFamily: "var(--font-dm-mono)",
                marginBottom: "24px",
              }}
            >
              How it works
            </p>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <StepCard
                number="01"
                title="Start rough"
                body="Get something on the table. The first prompt does not need to be perfect — it needs to be honest about what you want."
              />
              <StepCard
                number="02"
                title="Evaluate critically"
                body="Do not ask if it works. Ask if you understand it. Could you debug this at 2am when production breaks?"
              />
              <StepCard
                number="03"
                title="Redirect with specificity"
                body="Vague follow-ups get vague results. The more precisely you describe what is wrong, the closer the next response gets."
              />
              <StepCard
                number="04"
                title="Repeat"
                body="As many times as it takes. Each pass deepens your understanding and sharpens the output."
              />
              <StepCard
                number="05"
                title="Ship when you own it"
                body="Not when it looks done — when you can explain every line. That is the difference."
              />
            </div>

            <div style={{ marginTop: "20px" }}>
              <Link
                href="/process"
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "12px",
                  color: "var(--color-purple-light)",
                  textDecoration: "none",
                  letterSpacing: "0.04em",
                }}
              >
                Read the full process →
              </Link>
            </div>
          </section>

          {/* ── Build log teaser ── */}
          <section style={{ marginBottom: "80px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                marginBottom: "24px",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <p
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "var(--color-purple-light)",
                  fontFamily: "var(--font-dm-mono)",
                  margin: 0,
                }}
              >
                From the build log
              </p>
              <Link
                href="/blog"
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "12px",
                  color: "var(--color-text-muted)",
                  textDecoration: "none",
                  letterSpacing: "0.04em",
                }}
              >
                All posts →
              </Link>
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              {recentPosts.map((post) => (
                <PostCard
                  key={post.slug}
                  slug={post.slug}
                  title={post.title}
                  excerpt={post.excerpt}
                  tags={post.tags}
                  readingTime={post.readingTime}
                />
              ))}
            </div>
          </section>

          {/* ── Email capture ── */}
          <section style={{ marginBottom: "80px" }}>
            <div
              style={{
                background: "var(--color-bg-surface)",
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "14px",
                padding: "48px",
                textAlign: "center",
              }}
            >
              <p
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "var(--color-purple-light)",
                  fontFamily: "var(--font-dm-mono)",
                  marginBottom: "16px",
                }}
              >
                Follow the build
              </p>
              <h2
                style={{
                  fontFamily: "var(--font-syne)",
                  fontSize: "clamp(1.5rem, 3vw, 2rem)",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "var(--color-text)",
                  margin: "0 0 12px",
                  lineHeight: 1.1,
                }}
              >
                Every decision documented.
              </h2>
              <p
                style={{
                  fontSize: "0.9375rem",
                  color: "var(--color-text-muted)",
                  maxWidth: "440px",
                  margin: "0 auto 32px",
                  lineHeight: 1.65,
                }}
              >
                The dead ends, the redirects, the fifth iteration that finally
                made sense. No noise. Just the work.
              </p>
              <EmailCapture />
            </div>
          </section>

          {/* ── Last winner ── */}
          {winner && lastContest && (
            <LastWinner artwork={winner} contestNumber={lastContest.contest_number} />
          )}

        </div>
      </div>
    </>
  );
}
