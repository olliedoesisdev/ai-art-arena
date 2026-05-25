import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/layout/JsonLd";

export const metadata: Metadata = {
  title: "The Process — Directed Output",
  description:
    "The first response is never the answer. Directed Output is what happens when you refuse to stop there — a conversation discipline for AI-assisted development done with intention.",
  alternates: { canonical: `${SITE_URL}/process` },
  openGraph: {
    title: "The Process — Directed Output",
    description:
      "The first response is never the answer. Directed Output is what happens when you refuse to stop there.",
    url: `${SITE_URL}/process`,
    siteName: "Directed Output",
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "The Process — Directed Output" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Process — Directed Output",
    description: "The first response is never the answer. Directed Output is what happens when you refuse to stop there.",
    images: [`${SITE_URL}/og-image.png`],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "The Process — Directed Output",
  description:
    "The first response is never the answer. Directed Output is what happens when you refuse to stop there.",
  url: `${SITE_URL}/process`,
  author: { "@type": "Person", name: "Oliver White", url: SITE_URL },
  publisher: { "@type": "Organization", name: "Directed Output", url: SITE_URL },
};

const steps = [
  {
    number: "01",
    title: "Start rough",
    body: "Your first prompt does not need to be perfect. It needs to be honest about what you want. Get something on the table.",
  },
  {
    number: "02",
    title: "Evaluate critically",
    body: "Do not ask if it works. Ask if you understand it. Could you explain this to someone else? Could you debug it at 2am when something breaks in production?",
  },
  {
    number: "03",
    title: "Redirect with specificity",
    body: "This is where the craft lives. Vague follow-ups get vague results. The more precisely you describe what is wrong and what you actually need, the closer the next response gets.",
  },
  {
    number: "04",
    title: "Repeat",
    body: "Not twice. Not three times. As many times as it takes. Each pass deepens your understanding and sharpens the output.",
  },
  {
    number: "05",
    title: "Ship when you own it",
    body: "You will know when you are there. Not because it looks finished — because you can explain every line.",
  },
];

export default function ProcessPage() {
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
              Directed Output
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
              The first response is never the answer.
              <br />
              <span style={{ color: "var(--color-text-muted)" }}>
                It is the opening move.
              </span>
            </h1>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>
              Unlike{" "}
              <Link href="/vs-vibe-coding" style={{ color: "var(--color-purple-light)", textDecoration: "underline", textDecorationColor: "rgba(167,139,250,0.35)" }}>
                vibe coding
              </Link>
              , Directed Output is not a tool or a shortcut. It is a discipline
              for having conversations with AI that actually go somewhere. You
              start where vibe coding starts. You do not stop where it stops.
            </p>
          </div>

          {/* Problem */}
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
              The ownership problem vibe coding creates
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              Vibe coding works great right up until it does not. You describe
              what you want, the AI writes the code, you ship it. Fast,
              exciting, almost magical. Then something breaks. And you have no
              idea why, because you never really understood what you built.
            </p>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>
              That is not a workflow problem. That is an ownership problem. You
              do not own code you cannot explain.
            </p>
          </section>

          {/* Refinement loop */}
          <section style={{ marginBottom: "72px" }}>
            <h2
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "1.375rem",
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "var(--color-text)",
                margin: "0 0 32px",
              }}
            >
              The refinement loop
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              {steps.map((step, i) => (
                <div
                  key={step.number}
                  style={{
                    display: "flex",
                    gap: "28px",
                    background: "var(--color-bg-surface)",
                    border: "1px solid var(--color-border-subtle)",
                    borderRadius:
                      i === 0
                        ? "14px 14px 4px 4px"
                        : i === steps.length - 1
                        ? "4px 4px 14px 14px"
                        : "4px",
                    padding: "24px 28px",
                    alignItems: "flex-start",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.12em",
                      color: "var(--color-purple-light)",
                      flexShrink: 0,
                      paddingTop: "3px",
                      minWidth: "28px",
                    }}
                  >
                    {step.number}
                  </span>
                  <div>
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
                      {step.title}
                    </h3>
                    <p
                      style={{
                        fontSize: "0.9375rem",
                        color: "var(--color-text-muted)",
                        margin: 0,
                        lineHeight: 1.65,
                      }}
                    >
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* End state */}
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
              What changes as you refine
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              Your prompts stop sounding like requests and start sounding like
              instructions. Specific, technical, precise — from someone who
              knows exactly what they are building. You started with a vibe.
              You refined it into a blueprint. Now you are directing.
            </p>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              Yeah, AI wrote a lot of this. I am not going to pretend
              otherwise. But I can tell you why every component exists, what
              every function does, and what happens if any of it breaks.
            </p>
            <p
              style={{
                fontSize: "1.125rem",
                color: "var(--color-text)",
                lineHeight: 1.6,
                margin: 0,
                fontFamily: "var(--font-syne)",
                fontWeight: 700,
                letterSpacing: "-0.01em",
              }}
            >
              Vibe coding gets you to version one.{" "}
              <Link href="/" style={{ color: "var(--color-purple-light)", textDecoration: "underline", textDecorationColor: "rgba(167,139,250,0.35)" }}>
                Directed Output
              </Link>{" "}
              gets you to something you would actually put your name on.
            </p>
          </section>

          {/* See it in practice */}
          <section style={{ marginBottom: "72px" }}>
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
              See it in practice
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 24px" }}>
              The build log documents every session where the refinement loop produced something worth keeping. This one is a good place to start.
            </p>
            <Link
              href="/blog/the-day-i-stopped-fixing-bugs-and-started-fixing-systems"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                padding: "24px 28px",
                background: "var(--color-bg-surface)",
                border: "1px solid rgba(139,92,246,0.25)",
                borderRadius: "14px",
                textDecoration: "none",
                maxWidth: "680px",
              }}
            >
              <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-purple-light)", margin: 0 }}>
                Featured — Build log
              </p>
              <p style={{ fontFamily: "var(--font-syne)", fontSize: "1.125rem", fontWeight: 800, color: "var(--color-text)", margin: 0, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
                The day I stopped fixing bugs and started fixing systems
              </p>
              <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", margin: 0, lineHeight: 1.6 }}>
                Ten broken links. One root cause. And a tool built mid-session because I could not articulate the problem well enough to fix it any other way.
              </p>
              <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "12px", color: "var(--color-purple-light)", margin: 0 }}>
                Read the post →
              </p>
            </Link>
            <Link
              href="/blog/i-built-a-live-voting-platform-in-public"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                padding: "24px 28px",
                background: "var(--color-bg-surface)",
                border: "1px solid rgba(139,92,246,0.25)",
                borderRadius: "14px",
                textDecoration: "none",
                maxWidth: "680px",
                marginTop: "12px",
              }}
            >
              <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-purple-light)", margin: 0 }}>
                Show HN — Build overview
              </p>
              <p style={{ fontFamily: "var(--font-syne)", fontSize: "1.125rem", fontWeight: 800, color: "var(--color-text)", margin: 0, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
                I built a live AI art voting platform in public — 33 migrations, one atomic RPC, and a methodology that actually holds up
              </p>
              <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", margin: 0, lineHeight: 1.6 }}>
                The architecture, the bugs that shipped, the things that only broke under concurrency, and what Directed Output means in practice.
              </p>
              <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "12px", color: "var(--color-purple-light)", margin: 0 }}>
                Read the post →
              </p>
            </Link>
          </section>

          {/* CTA */}
          <section
            style={{
              borderTop: "1px solid var(--color-border-subtle)",
              paddingTop: "48px",
              display: "flex",
              gap: "32px",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <p
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--color-text-muted)",
                  margin: "0 0 8px",
                }}
              >
                Watch it happen
              </p>
              <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", margin: 0, lineHeight: 1.6 }}>
                Every decision behind building AI Art Arena is documented in{" "}
                <Link href="/blog" style={{ color: "var(--color-purple-light)", textDecoration: "underline", textDecorationColor: "rgba(167,139,250,0.35)" }}>
                  the build log
                </Link>
                . The dead ends, the redirects, the fifth iteration that
                finally made sense.
              </p>
            </div>
            <Link
              href="/blog"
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
                flexShrink: 0,
              }}
            >
              Follow the build →
            </Link>
          </section>

        </div>
      </div>
    </>
  );
}
