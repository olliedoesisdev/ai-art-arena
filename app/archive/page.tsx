import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listArchivedContests } from "@/lib/data/contests";
import { CONTEST_TYPE_LABEL, contestTitle, formatContestDate } from "@/lib/contests";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";

const title = `Past contests and winners | ${SITE_NAME}`;
const description = `Final results and winning entries from every finished ${SITE_NAME} contest.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl(paths.archive()) },
  openGraph: { title, description, url: absoluteUrl(paths.archive()), siteName: SITE_NAME, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default async function ArchivePage() {
  const contests = await listArchivedContests();

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell">
        <p className="eyebrow">Hall of fame</p>
        <h1 className="page-title">Past contests</h1>
        <p className="lede">Every finished contest and the entry that won it. Open a contest to see the full results.</p>

        {contests.length === 0 ? (
          <div className="panel" style={{ textAlign: "center" }}>
            <p style={{ margin: "0 0 16px", color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
              No contest has finished yet.
            </p>
            <Link href={paths.contests()} className="btn">See current contests</Link>
          </div>
        ) : (
          <div className="grid-3">
            {contests.map((contest, i) => (
              <Link key={contest.id} href={paths.contest(contest.contestNumber)} className="card-link group">
                <div className="relative aspect-square overflow-hidden" style={{ background: "var(--color-bg-surface2)" }}>
                  {contest.winner ? (
                    <Image
                      src={contest.winner.imageUrl}
                      alt={`Winning entry: ${contest.winner.title}`}
                      fill
                      priority={i < 2}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--color-text-dim)" }}>No entries</span>
                    </div>
                  )}
                  {contest.winner && (
                    <span
                      className="pill"
                      style={{ position: "absolute", top: "12px", left: "12px", background: "var(--color-status-warning)", borderColor: "transparent", color: "var(--color-bg-base)" }}
                    >
                      Winner
                    </span>
                  )}
                </div>
                <div style={{ padding: "16px 20px 18px" }}>
                  <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-dim)", margin: "0 0 6px" }}>
                    {CONTEST_TYPE_LABEL[contest.type]} &middot; #{contest.contestNumber} &middot; {contest.entryCount} {contest.entryCount === 1 ? "entry" : "entries"}
                  </p>
                  <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1.0625rem", letterSpacing: "-0.01em", color: "var(--color-text)", margin: "0 0 6px" }}>
                    {contestTitle(contest)}
                  </h2>
                  {contest.winner && (
                    <p style={{ margin: "0 0 4px", fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                      {contest.winner.title} &middot; {contest.winner.voteCount.toLocaleString()} votes
                    </p>
                  )}
                  <p style={{ margin: 0, fontFamily: "var(--font-dm-mono)", fontSize: "0.75rem", color: "var(--color-text-dim)" }}>
                    Ended {formatContestDate(contest.endDate)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
