import { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { ALL_POSTS } from "@/lib/blog";
import { JsonLd } from "@/components/layout/JsonLd";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Blog — Oliver White | Full Stack Developer",
  description:
    "Deep dives into Next.js, PostgreSQL, Supabase, rate limiting, authentication, and real production problems solved while building AI Art Arena.",
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title: "Blog — Oliver White | Full Stack Developer",
    description:
      "Real problems, real solutions. Deep dives into Next.js, PostgreSQL, Supabase, and production engineering.",
    url: `${SITE_URL}/blog`,
    siteName: "Directed Output",
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "Oliver White's engineering blog — AI Art Arena" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog — Oliver White",
    description: "Real problems, real solutions. Deep dives into Next.js, PostgreSQL, Supabase.",
    images: [`${SITE_URL}/og-image.png`],
  },
};

const TAG_COLORS: Record<string, string> = {
  "PostgreSQL":     "var(--tag-bg-green)",
  "Supabase":       "var(--tag-bg-green)",
  "Next.js":        "var(--tag-bg-purple)",
  "App Router":     "var(--tag-bg-purple)",
  "Architecture":   "var(--tag-bg-purple)",
  "Performance":    "var(--tag-bg-cyan)",
  "Security":       "var(--tag-bg-red)",
  "CSP":            "var(--tag-bg-red)",
  "Redis":          "var(--tag-bg-amber)",
  "Upstash":        "var(--tag-bg-amber)",
  "Rate Limiting":  "var(--tag-bg-amber)",
  "TypeScript":     "var(--tag-bg-blue)",
  "Zod":            "var(--tag-bg-blue)",
  "NextAuth":       "var(--tag-bg-pink)",
  "Authentication": "var(--tag-bg-pink)",
  "Inngest":        "var(--tag-bg-lime)",
  "Serverless":     "var(--tag-bg-lime)",
  "Vercel":         "var(--tag-bg-white)",
  "Observability":  "var(--tag-bg-purple)",
  "Pino":           "var(--tag-bg-purple)",
  "Concurrency":    "var(--tag-bg-red)",
  "RLS":            "var(--tag-bg-green)",
  "API Design":     "var(--tag-bg-cyan)",
  "Validation":     "var(--tag-bg-blue)",
  "Logging":        "var(--tag-bg-purple)",
  "Background Jobs":"var(--tag-bg-lime)",
  "Core Web Vitals":"var(--tag-bg-cyan)",
  "Deployment":     "var(--tag-bg-white)",
};

const TAG_TEXT: Record<string, string> = {
  "PostgreSQL":     "var(--tag-text-green)",
  "Supabase":       "var(--tag-text-green)",
  "Next.js":        "var(--tag-text-purple)",
  "App Router":     "var(--tag-text-purple)",
  "Architecture":   "var(--tag-text-purple)",
  "Performance":    "var(--tag-text-cyan)",
  "Security":       "var(--tag-text-red)",
  "CSP":            "var(--tag-text-red)",
  "Redis":          "var(--tag-text-amber)",
  "Upstash":        "var(--tag-text-amber)",
  "Rate Limiting":  "var(--tag-text-amber)",
  "TypeScript":     "var(--tag-text-blue)",
  "Zod":            "var(--tag-text-blue)",
  "NextAuth":       "var(--tag-text-pink)",
  "Authentication": "var(--tag-text-pink)",
  "Inngest":        "var(--tag-text-lime)",
  "Serverless":     "var(--tag-text-lime)",
  "Vercel":         "var(--tag-text-white)",
  "Observability":  "var(--tag-text-purple)",
  "Pino":           "var(--tag-text-purple)",
  "Concurrency":    "var(--tag-text-red)",
  "RLS":            "var(--tag-text-green)",
  "API Design":     "var(--tag-text-cyan)",
  "Validation":     "var(--tag-text-blue)",
  "Logging":        "var(--tag-text-purple)",
  "Background Jobs":"var(--tag-text-lime)",
  "Core Web Vitals":"var(--tag-text-cyan)",
  "Deployment":     "var(--tag-text-white)",
};

function TagChip({ tag }: { tag: string }) {
  return (
    <span
      style={{
        background: TAG_COLORS[tag] ?? "rgba(139,92,246,0.10)",
        color: TAG_TEXT[tag] ?? "#a78bfa",
        fontFamily: "var(--font-dm-mono)",
        fontSize: "10px",
        fontWeight: 600,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        padding: "3px 8px",
        borderRadius: "100px",
        whiteSpace: "nowrap",
      }}
    >
      {tag}
    </span>
  );
}

const sorted = [...ALL_POSTS].sort(
  (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
);

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Blog",
  name: "Oliver White — Engineering Blog",
  description: "Deep dives into Next.js, PostgreSQL, Supabase, rate limiting, authentication, and real production problems solved while building AI Art Arena.",
  url: `${SITE_URL}/blog`,
  author: { "@type": "Person", name: "Oliver White", url: SITE_URL },
  publisher: { "@type": "Organization", name: "AI Art Arena", url: SITE_URL },
  blogPost: ALL_POSTS.map((post) => ({
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    url: `${SITE_URL}/blog/${post.slug}`,
    keywords: post.tags.join(", "),
  })),
};

export default function BlogIndexPage() {
  return (
    <div className="animate-page" style={{ paddingTop: "56px", paddingBottom: "100px" }}>
      <div className="shell">
        <JsonLd data={jsonLd} />

        {/* Header */}
        <div style={{ marginBottom: "56px" }}>
          <p style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--color-purple-light)", fontFamily: "var(--font-dm-mono)", marginBottom: "16px" }}>
            Writing
          </p>
          <h1 style={{ fontFamily: "var(--font-syne)", fontSize: "clamp(2rem,5vw,3rem)", fontWeight: 800, letterSpacing: "-0.04em", color: "var(--color-text)", margin: "0 0 16px", lineHeight: 1.05 }}>
            Next.js + Supabase build log.<br />
            <span style={{ color: "var(--color-text-muted)" }}>Real problems, real solutions.</span>
          </h1>
          <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", maxWidth: "560px", lineHeight: 1.7, margin: 0 }}>
            Deep dives into Next.js, PostgreSQL, Supabase, and production engineering — written while building AI Art Arena from scratch.
          </p>
        </div>

        {/* Post list */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          {sorted.map((post, i) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              style={{ textDecoration: "none" }}
              className="animate-card"
              aria-label={post.title}
            >
              <article
                className="blog-post-row"
                style={{
                  padding: "28px 32px",
                  background: post.featured ? "var(--color-bg-surface2)" : "var(--color-bg-surface)",
                  border: post.featured ? "1px solid rgba(251,191,36,0.25)" : "1px solid var(--color-border-subtle)",
                  borderRadius: i === 0 ? "14px 14px 4px 4px" : i === sorted.length - 1 ? "4px 4px 14px 14px" : "4px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "24px",
                  flexWrap: "wrap",
                  position: "relative",
                }}
              >
                {/* Number */}
                <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "13px", color: "var(--color-text-muted)", flexShrink: 0, paddingTop: "3px", minWidth: "24px" }}>
                  {String(sorted.length - i).padStart(2, "0")}
                </span>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "10px", alignItems: "center" }}>
                    {post.featured && (
                      <span style={{
                        fontFamily: "var(--font-dm-mono)",
                        fontSize: "9px",
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: "var(--color-status-warning)",
                        background: "var(--color-status-warning-dim)",
                        padding: "3px 8px",
                        borderRadius: "100px",
                      }}>
                        Featured
                      </span>
                    )}
                    {post.tags.slice(0, 3).map((t) => <TagChip key={t} tag={t} />)}
                  </div>
                  <h2 style={{ fontFamily: "var(--font-syne)", fontSize: post.featured ? "1.1875rem" : "1.0625rem", fontWeight: 700, color: "var(--color-text)", margin: "0 0 8px", lineHeight: 1.3, letterSpacing: "-0.01em" }}>
                    {post.title}
                  </h2>
                  <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)", margin: 0, lineHeight: 1.6, maxWidth: "640px" }}>
                    {post.excerpt}
                  </p>
                </div>

                {/* Meta */}
                <div style={{ flexShrink: 0, textAlign: "right", paddingTop: "2px" }}>
                  <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-muted)", margin: "0 0 4px" }}>
                    {new Date(post.publishedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                  <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-muted)", margin: 0 }}>
                    {post.readingTime} min read
                  </p>
                </div>
              </article>
            </Link>
          ))}
        </div>

        <div style={{ marginTop: "56px", paddingTop: "32px", borderTop: "1px solid var(--color-border-subtle)" }}>
          <Link
            href="/"
            style={{ fontFamily: "var(--font-dm-mono)", fontSize: "13px", color: "var(--color-purple-light)", textDecoration: "none" }}
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
