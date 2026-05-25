import { createPublicClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { CommentSection } from "@/components/comments/CommentSection";
import { JsonLd } from "@/components/layout/JsonLd";
import { SITE_URL } from "@/lib/site";
import { ShareResultButton } from "@/components/archive/ShareResultButton";
import { ContestNotifyBanner } from "@/components/contest/ContestNotifyBanner";

export const revalidate = 3600;

type Props = { params: Promise<{ week: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { week } = await params;
  const supabase = createPublicClient();

  const { data: contest } = await supabase
    .from("contests")
    .select("id, contest_number, contest_type, theme, artworks(title, vote_count)")
    .eq("contest_number", parseInt(week, 10))
    .eq("status", "archived")
    .single();

  const artworks = (
    (contest?.artworks ?? []) as Array<{ title: string; vote_count: number }>
  )
    .slice()
    .sort((a, b) => b.vote_count - a.vote_count);

  const winner = artworks[0];
  const totalVotes = artworks.reduce((s, a) => s + a.vote_count, 0);
  const contestLabel = contest?.contest_type === "photo" ? "Photo Contest" : "AI Art Contest";

  const title = winner
    ? `"${winner.title}" won Contest #${week} — AI Art Arena`
    : `Contest #${week} Results — AI Art Arena`;

  const description = winner
    ? `${winner.title} took ${winner.vote_count.toLocaleString()} of ${totalVotes.toLocaleString()} votes in ${contestLabel} #${week}${contest?.theme ? ` (${contest.theme})` : ""}.`
    : `Final results for Contest #${week} of AI Art Arena.`;

  const ogImage = contest?.id
    ? `${SITE_URL}/api/og/contest/${contest.id}`
    : `${SITE_URL}/og-image.png`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/archive/${week}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/archive/${week}`,
      siteName: "Directed Output",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function ArchiveWeekPage({ params }: Props) {
  const { week: weekStr } = await params;
  const week = parseInt(weekStr, 10);
  if (isNaN(week)) notFound();

  const supabase = createPublicClient();

  const [{ data: contest, error }, { data: activeContests }] = await Promise.all([
    supabase
      .from("contests")
      .select("id, contest_number, contest_type, start_date, end_date, status, artworks(id, title, image_url, vote_count, prompt)")
      .eq("contest_number", week)
      .eq("status", "archived")
      .single(),
    supabase
      .from("contests")
      .select("id, contest_type")
      .eq("status", "active")
      .limit(1),
  ]);

  if (error || !contest) notFound();

  const activeContest = activeContests?.[0] ?? null;
  const activeContestPath = activeContest
    ? (activeContest.contest_type === "photo" ? `/contests/photo/${activeContest.id}` : `/contests/ai-art/${activeContest.id}`)
    : null;

  const contestType = contest.contest_type as "ai_art" | "photo";
  const contestPath = contestType === "photo"
    ? `/contests/photo/${contest.id}`
    : `/contests/ai-art/${contest.id}`;
  const contestLabel = contestType === "photo" ? "Photo Contest" : "AI Art Contest";

  const artworks = (contest.artworks as Array<{
    id: string;
    title: string;
    image_url: string;
    vote_count: number;
    prompt: string | null;
  }>).slice().sort((a, b) => b.vote_count - a.vote_count);

  const totalVotes = artworks.reduce((sum, a) => sum + a.vote_count, 0);
  const winner = artworks[0] ?? null;

  const RANK_COLORS: Record<number, string> = { 0: "var(--color-status-warning)", 1: "var(--color-rank-silver)", 2: "var(--color-rank-bronze)" };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `AI Art Arena — Contest #${contest.contest_number} Results`,
    description: `Final results for ${contestLabel} #${contest.contest_number} of the AI Art Arena voting contest.`,
    startDate: contest.start_date,
    endDate: contest.end_date,
    eventStatus: "https://schema.org/EventEnded",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: `${SITE_URL}/archive/${contest.contest_number}` },
    organizer: { "@type": "Organization", name: "AI Art Arena", url: SITE_URL },
    url: `${SITE_URL}/archive/${contest.contest_number}`,
    ...(winner ? { winner: { "@type": "CreativeWork", name: winner.title } } : {}),
  };

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell">
        <JsonLd data={jsonLd} />
        {/* Back link */}
        <Link
          href="/archive"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "0.8125rem",
            color: "var(--color-text-muted)",
            textDecoration: "none",
            marginBottom: "32px",
          }}
        >
          ← Archive
        </Link>

        {/* Header */}
        <div style={{ marginBottom: "40px" }}>
          <p
            style={{
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "var(--color-purple-light)",
              marginBottom: "8px",
            }}
          >
            Archived — {new Date(contest.end_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </p>
          <h1
            style={{
              fontFamily: "var(--font-syne)",
              fontWeight: 800,
              fontSize: "clamp(2rem, 5vw, 3rem)",
              letterSpacing: "-0.03em",
              color: "var(--color-text)",
              marginBottom: "8px",
            }}
          >
            Contest #{contest.contest_number} Results
          </h1>
          <Link
            href={contestPath}
            style={{
              display: "inline-block",
              fontFamily: "var(--font-dm-mono)",
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--color-purple-light)",
              background: "var(--color-purple-dim)",
              border: "1px solid var(--color-border-subtle)",
              borderRadius: "100px",
              padding: "3px 10px",
              textDecoration: "none",
              marginBottom: "16px",
            }}
          >
            {contestLabel} →
          </Link>
          <div style={{ display: "flex", gap: "6px", alignItems: "baseline" }}>
            <span
              style={{
                fontFamily: "var(--font-dm-mono)",
                fontSize: "1.25rem",
                fontWeight: 500,
                color: "var(--color-text)",
              }}
            >
              {totalVotes.toLocaleString()}
            </span>
            <span style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>total votes cast</span>
          </div>
        </div>

        {/* Winner spotlight */}
        {winner && (
          <Link href={`/artwork/${winner.id}`} style={{ textDecoration: "none", display: "block", marginBottom: "40px" }}>
            <div
              style={{
                display: "flex",
                gap: "28px",
                alignItems: "center",
                background: "var(--color-bg-surface)",
                border: "1px solid var(--color-status-warning-border)",
                borderRadius: "14px",
                padding: "20px",
                flexWrap: "wrap",
                transition: "border-color 0.2s",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: "140px",
                  height: "140px",
                  flexShrink: 0,
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                <Image
                  src={winner.image_url}
                  alt={winner.title}
                  fill
                  sizes="140px"
                  priority
                  className="object-cover"
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "var(--color-status-warning)",
                    background: "var(--color-status-warning-dim)",
                    border: "1px solid var(--color-status-warning-border)",
                    padding: "3px 10px",
                    borderRadius: "100px",
                    marginBottom: "10px",
                  }}
                >
                  ★ Contest #{contest.contest_number} Champion
                </span>
                <h2
                  style={{
                    fontFamily: "var(--font-syne)",
                    fontWeight: 700,
                    fontSize: "1.25rem",
                    color: "var(--color-text)",
                    marginBottom: "6px",
                  }}
                >
                  {winner.title}
                </h2>
                {winner.prompt && (
                  <p style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", lineHeight: 1.5, marginBottom: "8px" }}>
                    &ldquo;{winner.prompt}&rdquo;
                  </p>
                )}
                <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "0.875rem", color: "var(--color-purple-light)" }}>
                  {winner.vote_count.toLocaleString()} votes
                  {totalVotes > 0 && (
                    <span style={{ color: "var(--color-text-muted)" }}>
                      {" "}({((winner.vote_count / totalVotes) * 100).toFixed(1)}%)
                    </span>
                  )}
                </p>
              </div>
            </div>
          </Link>
        )}

        {/* Share button */}
        {winner && (
          <div style={{ marginBottom: "40px" }}>
            <ShareResultButton
              contestNumber={contest.contest_number}
              winnerTitle={winner.title}
              archiveUrl={`${SITE_URL}/archive/${contest.contest_number}`}
            />
          </div>
        )}

        {/* All results */}
        <p
          style={{
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--color-purple-light)",
            marginBottom: "20px",
          }}
        >
          Final standings
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "1px", background: "var(--color-border-subtle)", borderRadius: "14px", overflow: "hidden", border: "1px solid var(--color-border-subtle)" }}>
          {artworks.map((artwork, index) => {
            const pct = totalVotes > 0 ? ((artwork.vote_count / totalVotes) * 100).toFixed(1) : "0";
            const rankColor = RANK_COLORS[index] ?? "var(--color-text-dim)";
            return (
              <Link
                key={artwork.id}
                href={`/artwork/${artwork.id}`}
                style={{ textDecoration: "none", display: "block" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                    padding: "14px 20px",
                    background: "var(--color-bg-surface)",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = "var(--color-bg-surface2)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "var(--color-bg-surface)"; }}
                >
                  {/* Rank */}
                  <span
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      fontWeight: 700,
                      fontSize: "0.875rem",
                      color: rankColor,
                      width: "24px",
                      flexShrink: 0,
                      textAlign: "right",
                    }}
                  >
                    #{index + 1}
                  </span>

                  {/* Thumbnail */}
                  <div style={{ position: "relative", width: "48px", height: "48px", flexShrink: 0, borderRadius: "6px", overflow: "hidden" }}>
                    <Image src={artwork.image_url} alt={artwork.title} fill sizes="48px" className="object-cover" />
                  </div>

                  {/* Title + bar */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        fontSize: "0.875rem",
                        fontWeight: 600,
                        color: "var(--color-text)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        marginBottom: "6px",
                      }}
                    >
                      {artwork.title}
                    </p>
                    <div style={{ height: "3px", background: "var(--color-bg-surface3)", borderRadius: "100px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          background: index === 0 ? "var(--color-status-warning)" : "var(--color-purple)",
                          borderRadius: "100px",
                        }}
                      />
                    </div>
                  </div>

                  {/* Votes */}
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "0.875rem", color: "var(--color-text)", fontWeight: 500 }}>
                      {artwork.vote_count.toLocaleString()}
                    </span>
                    <span style={{ display: "block", fontFamily: "var(--font-dm-mono)", fontSize: "0.6875rem", color: "var(--color-text-muted)" }}>
                      {pct}%
                    </span>
                  </div>

                  {/* Arrow */}
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, color: "var(--color-text-dim)" }}>
                    <path d="M3 7h8M7.5 3.5L11 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            );
          })}
        </div>

        {activeContestPath && (
          <div
            style={{
              margin: "40px 0 0",
              padding: "20px 24px",
              background: "var(--color-purple-dim)",
              border: "1px solid var(--color-border-mid)",
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div>
              <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-purple-light)", margin: "0 0 4px" }}>
                Voting is live
              </p>
              <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", margin: 0 }}>
                A new contest is open. Cast your vote and shape the next result.
              </p>
            </div>
            <Link
              href={activeContestPath}
              style={{ display: "inline-flex", alignItems: "center", background: "var(--color-purple)", color: "#fff", fontFamily: "var(--font-syne)", fontSize: "0.875rem", fontWeight: 700, padding: "10px 20px", borderRadius: "100px", textDecoration: "none", letterSpacing: "-0.01em", whiteSpace: "nowrap" }}
            >
              Vote now →
            </Link>
          </div>
        )}

        <ContestNotifyBanner />

        {/* Attribution */}
        <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-muted)", margin: "40px 0 0", letterSpacing: "0.04em" }}>
          Built by Oliver White
        </p>

        {/* Per-artwork comment sections */}
        {artworks.map((artwork) => (
          <div key={artwork.id} style={{ marginTop: "48px" }}>
            <p style={{
              fontSize: "11px", fontWeight: 600, letterSpacing: "0.1em",
              textTransform: "uppercase", color: "var(--color-text-muted)", marginBottom: "2px",
            }}>
              {artwork.title}
            </p>
            <div style={{ height: "1px", background: "var(--color-border-subtle)", marginBottom: "0" }} />
            <CommentSection artworkId={artwork.id} />
          </div>
        ))}
      </div>
    </div>
  );
}
