import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/layout/JsonLd";
import { BUILD_LOG_POSTS, BLOG_POSTS } from "@/lib/blog";

export const metadata: Metadata = {
  title: "About — Oliver White — Directed Output",
  description:
    "Self-taught developer who started with vibe coding, hit the wall every vibe coder eventually hits, and built a methodology to get past it. This is what Directed Output is about.",
  alternates: { canonical: `${SITE_URL}/about` },
  openGraph: {
    title: "About — Oliver White — Directed Output",
    description:
      "Self-taught developer who started with vibe coding, hit the wall every vibe coder eventually hits, and built a methodology to get past it.",
    url: `${SITE_URL}/about`,
    siteName: "Directed Output",
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "Oliver White — Directed Output" }],
    type: "profile",
  },
  twitter: {
    card: "summary_large_image",
    title: "About — Oliver White — Directed Output",
    description: "Self-taught developer who started with vibe coding, hit the wall every vibe coder eventually hits, and built a methodology to get past it.",
    images: [`${SITE_URL}/og-image.png`],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Oliver White",
  url: SITE_URL,
  description:
    "Self-taught full-stack developer. Creator of Directed Output — a methodology for AI-assisted development done with intention.",
  knowsAbout: [
    "AI-assisted development",
    "Next.js",
    "TypeScript",
    "PostgreSQL",
    "Supabase",
    "Directed Output methodology",
  ],
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": `${SITE_URL}/about`,
  },
};

const stack = [
  { label: "Framework", value: "Next.js 14 App Router" },
  { label: "Language", value: "TypeScript (strict)" },
  { label: "Database", value: "Supabase (PostgreSQL + RLS + Realtime)" },
  { label: "Auth", value: "NextAuth v5" },
  { label: "Styling", value: "Tailwind CSS" },
  { label: "Rate limiting", value: "Upstash Redis (sliding window)" },
  { label: "Background jobs", value: "Inngest" },
  { label: "Deployment", value: "Vercel" },
  { label: "Observability", value: "Pino + Sentry" },
  { label: "Validation", value: "Zod" },
];

const recentPosts = [...BUILD_LOG_POSTS, ...BLOG_POSTS].slice(0, 4);

export default function AboutPage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="animate-page" style={{ paddingTop: "56px", paddingBottom: "100px" }}>
        <div className="shell">

          {/* Header */}
          <div style={{ maxWidth: "680px", marginBottom: "72px" }}>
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
              About
            </p>
            <h1
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "clamp(2rem, 5vw, 3rem)",
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: "var(--color-text)",
                margin: "0 0 24px",
                lineHeight: 1.05,
              }}
            >
              Oliver White
            </h1>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>
              Self-taught developer. I started with vibe coding — describing what I
              wanted, accepting what the AI gave me, shipping it. It worked, right up
              until it did not. When something broke I had no idea why, because I had
              never really understood what I built.
            </p>
          </div>

          {/* Origin story */}
          <section style={{ marginBottom: "72px", maxWidth: "680px" }}>
            <h2
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "1.375rem",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "var(--color-text)",
                margin: "0 0 16px",
              }}
            >
              The wall every vibe coder hits
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              Vibe coding is a legitimate starting point. It lowers the barrier to building
              real things, and that matters. But there is a ceiling. The moment something
              breaks in a way that matters — a race condition in a voting system, a silent
              data integrity bug, a security hole in an API you thought was fine — you need
              to understand what you built. If you do not, you are stuck.
            </p>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              I hit that ceiling. Instead of giving up on AI tooling, I changed how I used
              it. The difference is not whether AI writes the code. The difference is
              whether you understand it well enough to own it when things go wrong.
            </p>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>
              That shift — from accepting the first response to refusing to stop until
              you genuinely understand the result — is what{" "}
              <Link href="/process" style={{ color: "var(--color-purple-light)", textDecoration: "underline", textDecorationColor: "rgba(167,139,250,0.35)" }}>
                Directed Output
              </Link>{" "}
              is about.
            </p>
          </section>

          {/* The proof */}
          <section style={{ marginBottom: "72px", maxWidth: "680px" }}>
            <h2
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "1.375rem",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "var(--color-text)",
                margin: "0 0 16px",
              }}
            >
              What this methodology actually built
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 24px" }}>
              AI Art Arena is a live production voting platform built entirely through the
              Directed Output process. Every architectural decision — the atomic vote RPC,
              the three-client Supabase setup, the sliding-window rate limiter, the admin
              dashboard — is documented in the build log as it was made. The dead ends are
              in there too.
            </p>
            <Link
              href="/contests"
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
              See the platform →
            </Link>
          </section>

          {/* Stack */}
          <section style={{ marginBottom: "72px" }}>
            <h2
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "1.375rem",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "var(--color-text)",
                margin: "0 0 24px",
              }}
            >
              What I build with
            </h2>
            <div
              style={{
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "14px",
                overflow: "hidden",
              }}
            >
              {stack.map((item, i) => (
                <div
                  key={item.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 20px",
                    borderBottom: i < stack.length - 1 ? "1px solid var(--color-border-subtle)" : "none",
                    background: i % 2 === 0 ? "var(--color-bg-surface)" : "transparent",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      fontSize: "11px",
                      fontWeight: 600,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: "var(--color-text-muted)",
                    }}
                  >
                    {item.label}
                  </span>
                  <span
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--color-text)",
                      fontWeight: 500,
                      textAlign: "right",
                    }}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent posts */}
          <section style={{ marginBottom: "72px" }}>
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
              <h2
                style={{
                  fontFamily: "var(--font-syne)",
                  fontSize: "1.375rem",
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                  color: "var(--color-text)",
                  margin: 0,
                }}
              >
                From the build log
              </h2>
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
            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              {recentPosts.map((post, i) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    padding: "20px 24px",
                    background: "var(--color-bg-surface)",
                    border: "1px solid var(--color-border-subtle)",
                    borderRadius:
                      i === 0
                        ? "14px 14px 4px 4px"
                        : i === recentPosts.length - 1
                        ? "4px 4px 14px 14px"
                        : "4px",
                    textDecoration: "none",
                    transition: "border-color 0.2s",
                  }}
                >
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {post.tags.slice(0, 2).map((tag) => (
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
                          padding: "3px 8px",
                          borderRadius: "100px",
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p
                    style={{
                      fontFamily: "var(--font-syne)",
                      fontSize: "1rem",
                      fontWeight: 700,
                      color: "var(--color-text)",
                      margin: 0,
                      letterSpacing: "-0.01em",
                      lineHeight: 1.3,
                    }}
                  >
                    {post.title}
                  </p>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--color-text-muted)",
                      margin: 0,
                      lineHeight: 1.55,
                    }}
                  >
                    {post.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          {/* Contact / work together */}
          <section
            style={{
              borderTop: "1px solid var(--color-border-subtle)",
              paddingTop: "48px",
              maxWidth: "680px",
            }}
          >
            <h2
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "1.375rem",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "var(--color-text)",
                margin: "0 0 16px",
              }}
            >
              Work together
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 24px" }}>
              If you are building something with AI tools and want it done with the
              kind of intention that holds up when things go wrong — that is the work
              I do. Get in touch.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <a
                href="mailto:orwhite1983@gmail.com"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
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
                Get in touch →
              </a>
              <Link
                href="/process"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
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
                How I work →
              </Link>
            </div>
          </section>

        </div>
      </div>
    </>
  );
}
