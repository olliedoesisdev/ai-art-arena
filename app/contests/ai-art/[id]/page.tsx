// app/contests/ai-art/[id]/page.tsx [SERVER]
import { createClient, createPublicClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Metadata } from "next";
import { ContestHeader } from "@/components/contest/ContestHeader";
import { StatsStrip } from "@/components/contest/StatsStrip";
import { VoteAlert } from "@/components/contest/VoteAlert";
import { ArtworkCard } from "@/components/contest/ArtworkCard";
import { JsonLd } from "@/components/layout/JsonLd";
import { SITE_URL } from "@/lib/site";
import Link from "next/link";
import { SignInNudge } from "@/components/contest/SignInNudge";
import { ContestNotifyBanner } from "@/components/contest/ContestNotifyBanner";
import { ContestLiveSidebar } from "@/components/contest/ContestLiveSidebar";
import { VoteTicker } from "@/components/contest/VoteTicker";

export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = createPublicClient();
  const { data: contest } = await supabase
    .from("contests")
    .select("contest_number, theme")
    .eq("id", id)
    .single();

  const title = contest?.theme
    ? `${contest.theme} — AI Art Contest | AI Art Arena`
    : contest?.contest_number
    ? `Vote on AI Art — Contest #${contest.contest_number} | AI Art Arena`
    : "Contest — AI Art Arena";

  const description = contest?.theme
    ? `Vote for the best AI-generated artwork in the "${contest.theme}" contest.`
    : `Vote for the best AI-generated artwork in Contest #${contest?.contest_number}. One vote per contest.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/contests/ai-art/${id}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/contests/ai-art/${id}`,
      siteName: "Directed Output",
      images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "AI Art Arena voting contest" }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/og-image.png`],
    },
  };
}

export default async function AiArtContestPage({ params }: Props) {
  const { id } = await params;
  const publicSupabase = createPublicClient();
  const session = await auth();

  // Public data (contest + artworks) uses the no-cookie client — ISR-safe and
  // immune to Safari ITP stripping session cookies on cross-origin navigation.
  // User votes require the auth'd client only when a session exists.
  const userId = session?.user?.id ?? null;
  const [
    { data: contest, error: contestError },
    { data: artworks },
    votesData,
  ] = await Promise.all([
    publicSupabase.from("contests").select("*").eq("id", id).single(),
    publicSupabase.from("artworks").select("*, submitter:submitted_by(id, username, display_name, avatar_url)").eq("contest_id", id).order("display_order"),
    userId
      ? createClient().then((sb) =>
          sb.from("votes").select("artwork_id").eq("contest_id", id).eq("user_id", userId)
            .then((r) => r.data ?? [])
        )
      : Promise.resolve([] as { artwork_id: string }[]),
  ]);

  if (contestError || !contest) notFound();
  if (contest.contest_type !== "ai_art") notFound();

  const userHasVoted = (votesData?.length ?? 0) > 0;
  const votedArtworkId = votesData?.[0]?.artwork_id ?? null;

  const totalVotes = artworks?.reduce((sum, a) => sum + (a.vote_count ?? 0), 0) ?? 0;
  const maxVotes = artworks && artworks.length > 0 ? Math.max(...artworks.map((a) => a.vote_count)) : 0;
  const isPreview = contest.status === "preview";
  const contestEnded = contest.status === "archived" || new Date(contest.end_date) <= new Date();
  const votedArtwork = votedArtworkId ? artworks?.find((a) => a.id === votedArtworkId) : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: contest.theme ? `AI Art Arena — ${contest.theme}` : `AI Art Arena — Contest #${contest.contest_number}`,
    description: `Vote for the best AI-generated artwork. One vote per contest.`,
    startDate: contest.start_date,
    endDate: contest.end_date,
    eventStatus: contest.status === "active"
      ? "https://schema.org/EventScheduled"
      : "https://schema.org/EventEnded",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: `${SITE_URL}/contests/ai-art/${id}` },
    organizer: { "@type": "Organization", name: "AI Art Arena", url: SITE_URL },
    url: `${SITE_URL}/contests/ai-art/${id}`,
  };

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <JsonLd data={jsonLd} />
      <div className="shell">
        <ContestHeader
          contestId={contest.id}
          contestNumber={contest.contest_number}
          endDate={contest.end_date}
          startDate={contest.start_date}
          status={contest.status}
          contestType="ai_art"
          theme={contest.theme}
          themeDescription={contest.theme_description}
        />

        <StatsStrip totalVotes={totalVotes} artworkCount={artworks?.length ?? 0} startDate={contest.start_date} />

        {!session?.user && contest.status === "active" && (
          <SignInNudge callbackPath={`/contests/ai-art/${contest.id}`} />
        )}

        {userHasVoted && votedArtwork && <VoteAlert artworkTitle={votedArtwork.title} />}

        {isPreview && (
          <div
            style={{
              background: "rgba(139,92,246,0.06)",
              border: "1px solid rgba(139,92,246,0.25)",
              borderRadius: "10px",
              padding: "12px 18px",
              marginBottom: "32px",
              fontFamily: "var(--font-dm-mono)",
              fontSize: "13px",
              color: "var(--color-purple-light)",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", background: "rgba(139,92,246,0.2)", border: "1px solid rgba(139,92,246,0.35)", borderRadius: "4px", padding: "2px 8px" }}>Preview</span>
            Voting is not open yet — browse the entries and come back when it starts.
          </div>
        )}

        {contestEnded && (
          <div
            style={{
              background: "var(--color-purple-dim2)",
              border: "1px solid var(--color-border-subtle)",
              borderRadius: "10px",
              padding: "12px 18px",
              marginBottom: "32px",
              fontFamily: "var(--font-dm-mono)",
              fontSize: "13px",
              color: "var(--color-purple-light)",
            }}
          >
            This contest has ended — results are final.
          </div>
        )}

        <style>{`@media (max-width: 768px) { .contest-sidebar { display: none !important; } }`}</style>
        <div style={{ display: "flex", gap: "32px", alignItems: "flex-start" }}>
          {/* Main content */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {artworks && artworks.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                  gap: "16px",
                }}
              >
                {artworks.map((artwork, index) => (
                  <ArtworkCard
                    key={artwork.id}
                    artwork={artwork}
                    contestId={contest.id}
                    contestType="ai_art"
                    index={index}
                    isLeading={artwork.vote_count === maxVotes && maxVotes > 0}
                    hasVoted={userHasVoted}
                    totalVotes={totalVotes}
                    contestEnded={contestEnded}
                    isPreview={isPreview}
                  />
                ))}
              </div>
            ) : (
              <div
                style={{
                  textAlign: "center",
                  padding: "80px 20px",
                  background: "var(--color-bg-surface)",
                  border: "1px solid var(--color-border-subtle)",
                  borderRadius: "14px",
                }}
              >
                <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                  No artworks have been uploaded for this contest yet. Check back soon.
                </p>
              </div>
            )}

            {contest.status === "active" && artworks && artworks.length > 0 && (
              <VoteTicker
                contestId={contest.id}
                initialArtworkTitles={Object.fromEntries(artworks.map((a) => [a.id, a.title]))}
              />
            )}

          </div>

          {/* Live sidebar — only when active with artworks */}
          {contest.status === "active" && artworks && artworks.length > 0 && (
            <div className="contest-sidebar" style={{ width: "280px", flexShrink: 0 }}>
              <ContestLiveSidebar
                contestId={contest.id}
                initialArtworks={artworks.map((a) => ({
                  id: a.id,
                  title: a.title,
                  image_url: a.image_url,
                  vote_count: a.vote_count,
                }))}
              />
            </div>
          )}
        </div>

        <ContestNotifyBanner />

        {/* CTA strip */}
        <div style={{ marginTop: "64px", display: "flex", flexDirection: "column", gap: "12px" }}>
          {contest.status === "upcoming" ? (
            /* Submissions open — direct submit CTA */
            <div
              style={{
                background: "var(--color-bg-surface)",
                border: "1px solid var(--color-border-mid)",
                borderRadius: "12px",
                padding: "28px 32px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "20px",
              }}
            >
              <div>
                <div style={{ fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-purple-light)", marginBottom: "6px" }}>
                  Submissions open
                </div>
                <h2 style={{ fontFamily: "var(--font-syne)", fontSize: "1.125rem", fontWeight: 800, color: "var(--color-text)", letterSpacing: "-0.02em", margin: "0 0 4px" }}>
                  Enter this contest
                </h2>
                <p style={{ color: "var(--color-text-muted)", fontSize: "14px", margin: 0 }}>
                  Upload your AI-generated artwork for review. Approved entries go live when voting opens.
                </p>
              </div>
              <Link
                href={`/contests/ai-art/${contest.id}/submit`}
                style={{
                  padding: "9px 20px",
                  background: "var(--color-purple)",
                  borderRadius: "6px",
                  color: "#fff",
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                Submit artwork &rarr;
              </Link>
            </div>
          ) : (
            /* Active/closed — show photo contest crosslink */
            <div
              style={{
                background: "var(--color-bg-surface)",
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "12px",
                padding: "28px 32px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "20px",
              }}
            >
              <div>
                <div style={{ fontFamily: "var(--font-dm-mono)", fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-purple-light)", marginBottom: "6px" }}>
                  Photo Contest
                </div>
                <h2 style={{ fontFamily: "var(--font-syne)", fontSize: "1.125rem", fontWeight: 800, color: "var(--color-text)", letterSpacing: "-0.02em", margin: "0 0 4px" }}>
                  Enter with your photography
                </h2>
                <p style={{ color: "var(--color-text-muted)", fontSize: "14px", margin: 0 }}>
                  Sign in and upload your photo directly — no application required.
                </p>
              </div>
              <Link
                href="/contests"
                style={{
                  padding: "9px 18px",
                  background: "var(--color-purple-dim)",
                  border: "1px solid rgba(139,92,246,0.35)",
                  borderRadius: "6px",
                  color: "var(--color-purple-light)",
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                View photo contests &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
