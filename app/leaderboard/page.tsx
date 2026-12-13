import type { Metadata } from "next";
import Link from "next/link";
import { getLeaderboard } from "@/lib/data/contests";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";
import { LeaderboardList } from "@/components/leaderboard/LeaderboardList";
import { JsonLd } from "@/components/layout/JsonLd";

const title = `All-time leaderboard | ${SITE_NAME}`;
const description = `The most-voted entries of all time across every ${SITE_NAME} contest.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl(paths.leaderboard()) },
  openGraph: { title, description, url: absoluteUrl(paths.leaderboard()), siteName: SITE_NAME, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default async function LeaderboardPage() {
  const entries = await getLeaderboard(20);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${SITE_NAME} all-time leaderboard`,
    url: absoluteUrl(paths.leaderboard()),
    numberOfItems: entries.length,
    itemListElement: entries.slice(0, 10).map((entry, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: entry.title,
      url: absoluteUrl(paths.entry(entry.id)),
    })),
  };

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell" style={{ maxWidth: "820px" }}>
        {entries.length > 0 && <JsonLd data={jsonLd} />}
        <p className="eyebrow">All time</p>
        <h1 className="page-title">Leaderboard</h1>
        <p className="lede">The most-voted entries across every contest.</p>

        {entries.length === 0 ? (
          <div className="panel" style={{ textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--color-text-muted)" }}>No votes have been cast yet.</p>
          </div>
        ) : (
          <LeaderboardList entries={entries} />
        )}

        <div className="panel" style={{ marginTop: "48px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
          <div>
            <p className="eyebrow" style={{ marginBottom: "4px" }}>Want to shape the leaderboard?</p>
            <p style={{ margin: 0, fontSize: "0.9375rem", color: "var(--color-text-muted)" }}>Every vote counts toward an entry all-time total.</p>
          </div>
          <Link href={paths.contests()} className="btn btn-primary">See contests</Link>
        </div>
      </div>
    </div>
  );
}
