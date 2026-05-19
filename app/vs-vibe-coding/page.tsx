import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { JsonLd } from "@/components/layout/JsonLd";

export const metadata: Metadata = {
  title: "Directed Output vs Vibe Coding — What is the Difference?",
  description:
    "Vibe coding is fast to start and impossible to own. Directed Output starts the same way and ends somewhere completely different. Here is the precise distinction.",
  alternates: { canonical: `${SITE_URL}/vs-vibe-coding` },
  openGraph: {
    title: "Directed Output vs Vibe Coding — What is the Difference?",
    description:
      "Vibe coding is fast to start and impossible to own. Directed Output starts the same way and ends somewhere completely different.",
    url: `${SITE_URL}/vs-vibe-coding`,
    siteName: "Directed Output",
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "Directed Output vs Vibe Coding" }],
    type: "article",
  },
  twitter: {
    card: "summary_large_image",
    title: "Directed Output vs Vibe Coding",
    description: "Vibe coding is fast to start and impossible to own. Here is the precise distinction.",
    images: [`${SITE_URL}/og-image.png`],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Directed Output vs Vibe Coding — What is the Difference?",
  description:
    "Vibe coding is fast to start and impossible to own. Directed Output starts the same way and ends somewhere completely different.",
  url: `${SITE_URL}/vs-vibe-coding`,
  author: { "@type": "Person", name: "Oliver White", url: `${SITE_URL}/about` },
  publisher: { "@type": "Organization", name: "Directed Output", url: SITE_URL },
};

const rows = [
  ["Starting point",    "Natural language prompt to an AI",         "Natural language prompt to an AI"],
  ["First response",    "Accept it, ship it",                        "Evaluate it, push back, redirect"],
  ["Iteration",         "One prompt, done",                          "As many passes as it takes"],
  ["Understanding",     "Does not matter — it works",               "Required before shipping"],
  ["When something breaks", "No idea — you never understood it",    "You know exactly why"],
  ["Who is in control", "AI drives, you passenger",                  "You drive, AI builds"],
  ["End result",        "Version one that may or may not hold up",   "Something you would put your name on"],
];

export default function VsVibecodingPage() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="animate-page" style={{ paddingTop: "56px", paddingBottom: "100px" }}>
        <div className="shell">

          {/* Header */}
          <div style={{ maxWidth: "720px", marginBottom: "72px" }}>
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
              The distinction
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
              Directed Output vs Vibe Coding
            </h1>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>
              They start in the same place. One ends with code you cannot
              explain. The other ends with something you own.
            </p>
          </div>

          {/* Definition */}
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
              What vibe coding actually is
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              Vibe coding is a software development practice where the
              developer describes a project in a prompt to an LLM, which
              generates source code automatically — often accepting
              AI-generated code without thoroughly reviewing the output,
              relying on results and follow-up prompts to guide changes.
            </p>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>
              The critical phrase is &ldquo;accepting code without thoroughly
              reviewing the output.&rdquo; If you reviewed it, tested it, and
              can explain how it works — that is not vibe coding. That is just
              software development.
            </p>
          </section>

          {/* Comparison table */}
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
              Side by side
            </h2>
            <div style={{ overflowX: "auto", borderRadius: "14px", border: "1px solid var(--color-border-subtle)" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "560px" }}>
                <thead>
                  <tr style={{ background: "var(--color-bg-surface2)" }}>
                    <th style={{ padding: "14px 20px", textAlign: "left", fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-text-muted)", borderBottom: "1px solid var(--color-border-subtle)", width: "30%" }}>
                      Factor
                    </th>
                    <th style={{ padding: "14px 20px", textAlign: "left", fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-status-error)", borderBottom: "1px solid var(--color-border-subtle)" }}>
                      Vibe Coding
                    </th>
                    <th style={{ padding: "14px 20px", textAlign: "left", fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-status-success)", borderBottom: "1px solid var(--color-border-subtle)" }}>
                      Directed Output
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([factor, vibe, directed], i) => (
                    <tr
                      key={factor}
                      style={{ borderBottom: i < rows.length - 1 ? "1px solid var(--color-border-subtle)" : "none" }}
                    >
                      <td style={{ padding: "14px 20px", fontSize: "0.875rem", color: "var(--color-text)", fontWeight: 600, verticalAlign: "top" }}>
                        {factor}
                      </td>
                      <td style={{ padding: "14px 20px", fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.5, verticalAlign: "top" }}>
                        {vibe}
                      </td>
                      <td style={{ padding: "14px 20px", fontSize: "0.875rem", color: "var(--color-text-muted)", lineHeight: 1.5, verticalAlign: "top" }}>
                        {directed}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Why it matters */}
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
              Why the distinction matters
            </h2>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              This is not about whether AI is involved. AI is involved in both.
              The distinction is accountability. Do you understand what was
              built? Can you maintain it, debug it, extend it, explain it to a
              client?
            </p>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: "0 0 16px" }}>
              Vibe coding produces output. Directed Output produces ownership.
              Same starting point, completely different relationship to the
              result.
            </p>
            <p style={{ fontSize: "1.0625rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>
              And that is actually a stronger position than claiming you never
              used AI at all — because it is honest, it is demonstrable, and it
              is exactly what clients who have been burned by vibe-coded
              projects are looking for.
            </p>
          </section>

          {/* CTAs */}
          <section
            style={{
              borderTop: "1px solid var(--color-border-subtle)",
              paddingTop: "48px",
              display: "flex",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            <Link
              href="/process"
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
              How the methodology works →
            </Link>
            <Link
              href="/blog"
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
              See it in practice →
            </Link>
          </section>

        </div>
      </div>
    </>
  );
}
