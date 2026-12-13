import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { listArchivedContests, listContests } from "@/lib/data/contests";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import { JsonLd } from "@/components/layout/JsonLd";
import { ContestCard } from "@/components/contest/ContestCard";
import { LastWinner } from "@/components/home/LastWinner";
import { StatCard } from "@/components/home/StatCard";
import { StepCard } from "@/components/home/StepCard";

const description = `${SITE_NAME} runs AI art and photography contests decided by public vote. Sign up, vote once per contest, or submit your own work.`;

export const metadata: Metadata = {
  title: `${SITE_NAME}: ${SITE_TAGLINE}`,
  description,
  alternates: { canonical: absoluteUrl(paths.home()) },
  openGraph: { title: SITE_NAME, description, url: absoluteUrl(paths.home()), siteName: SITE_NAME, type: "website" },
  twitter: { card: "summary_large_image", title: SITE_NAME, description },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: SITE_NAME, description, url: absoluteUrl(paths.home()) },
    { "@type": "Organization", name: SITE_NAME, url: absoluteUrl(paths.home()) },
  ],
};

async function getStats() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_homepage_stats");
  return data?.[0] ?? null;
}

export default async function HomePage() {
  const [contests, archived, stats] = await Promise.all([listContests(), listArchivedContests(), getStats()]);

  const live = contests.filter((c) => c.phase === "active");
  const upcoming = contests.filter((c) => c.phase === "upcoming").reverse();
  const featured = live.length > 0 ? live : upcoming.slice(0, 2);
  const latest = archived.find((c) => c.winner !== null);

  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="animate-page" style={{ paddingBottom: "100px" }}>
        <div className="shell">
          <section style={{ padding: "64px 0 56px" }}>
            <p className="eyebrow">{SITE_TAGLINE}</p>
            <h1
              style={{
                fontFamily: "var(--font-syne)",
                fontSize: "clamp(2.25rem, 6vw, 3.75rem)",
                fontWeight: 800,
                letterSpacing: "-0.04em",
                lineHeight: 1.05,
                color: "var(--color-text)",
                margin: "0 0 20px",
                maxWidth: "760px",
              }}
            >
              Art contests decided by the crowd.
            </h1>
            <p className="lede" style={{ fontSize: "1.0625rem" }}>
              AI art and photography go head to head. Everyone with a verified account gets one vote per contest, and
              anyone can submit their own work when entries open.
            </p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <Link href={live[0] ? paths.contest(live[0].contestNumber) : paths.contests()} className="btn btn-primary">
                {live[0] ? "Vote now" : "See contests"}
              </Link>
              <Link href={paths.archive()} className="btn btn-ghost">Past winners</Link>
            </div>
          </section>

          {stats && (
            <section aria-label="Totals" style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "72px" }}>
              <StatCard value={stats.total_votes.toLocaleString()} label="Votes cast" />
              <StatCard value={stats.total_entries.toLocaleString()} label="Entries" />
              <StatCard value={stats.total_contests.toLocaleString()} label="Contests" />
            </section>
          )}

          {featured.length > 0 && (
            <section style={{ marginBottom: "72px" }}>
              <h2 className="section-title">{live.length > 0 ? "Voting now" : "Coming up"}</h2>
              <div className="grid-2">
                {featured.map((contest, i) => (
                  <ContestCard key={contest.id} contest={contest} priority={i === 0} />
                ))}
              </div>
            </section>
          )}

          <section style={{ marginBottom: "72px" }}>
            <h2 className="section-title">How it works</h2>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <StepCard number="01" title="Create an account" body="Sign up with GitHub, a magic link or a password, then confirm your email." />
              <StepCard number="02" title="Vote once" body="Pick your favorite entry in each contest. One vote per person, and it cannot be changed." />
              <StepCard number="03" title="Enter your work" body="When a contest opens for submissions, upload your piece. Approved entries go live when voting starts." />
            </div>
          </section>

          {latest?.winner && <LastWinner contest={latest} winner={latest.winner} />}
        </div>
      </div>
    </>
  );
}
