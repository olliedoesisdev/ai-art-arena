// app/contests/photo/[id]/page.tsx [SERVER]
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
    ? `${contest.theme} — Photo Contest | AI Art Arena`
    : `Photo Contest #${contest?.contest_number} | AI Art Arena`;

  const description = contest?.theme
    ? `Vote for the best photo in the "${contest.theme}" contest.`
    : `Vote for the best photo in Contest #${contest?.contest_number}. One vote per contest.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/contests/photo/${id}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/contests/photo/${id}`,
      siteName: "Directed Output",
      images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "AI Art Arena photo contest" }],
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

export default async function PhotoContestPage({ params }: Props) {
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
  if (contest.contest_type !== "photo") notFound();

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
    name: contest.theme ? `Photo Contest — ${contest.theme}` : `Photo Contest #${contest.contest_number}`,
    description: `Vote for the best photo. One vote per contest.`,
    startDate: contest.start_date,
    endDate: contest.end_date,
    eventStatus: contest.status === "active"
      ? "https://schema.org/EventScheduled"
      : "https://schema.org/EventEnded",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: `${SITE_URL}/contests/photo/${id}` },
    organizer: { "@type": "Organization", name: "AI Art Arena", url: SITE_URL },
    url: `${SITE_URL}/contests/photo/${id}`,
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
          contestType="photo"
          theme={contest.theme}
          themeDescription={contest.theme_description}
        />

        <StatsStrip totalVotes={totalVotes} artworkCount={artworks?.length ?? 0} startDate={contest.start_date} />

        {!session?.user && contest.status === "active" && (
          <SignInNudge callbackPath={`/contests/photo/${contest.id}`} />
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
                    contestType="photo"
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
                  No approved submissions yet. Be the first to submit your photo.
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
      </div>
    </div>
  );
}
