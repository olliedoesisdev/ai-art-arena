// app/artwork/[id]/page.tsx [SERVER]
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CommentSection } from "@/components/comments/CommentSection";
import { ArtworkVotePanel } from "@/components/contest/ArtworkVotePanel";
import { SITE_URL } from "@/lib/site";

export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: artwork } = await supabase
    .from("artworks")
    .select("title, image_url, prompt, contests(title, contest_number)")
    .eq("id", id)
    .single();

  if (!artwork) return { title: "Artwork — AI Art Arena" };

  const contest = (Array.isArray(artwork.contests) ? artwork.contests[0] : artwork.contests) as
    | { title: string; contest_number: number }
    | null;

  const title = `${artwork.title} — ${contest?.title ?? "AI Art Arena"}`;
  const description = artwork.prompt
    ? `"${artwork.prompt.slice(0, 120)}${artwork.prompt.length > 120 ? "…" : ""}"`
    : `View and vote for "${artwork.title}" in the AI Art Arena contest.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/artwork/${id}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/artwork/${id}`,
      siteName: "Directed Output",
      images: [{ url: artwork.image_url, width: 1200, height: 1200, alt: artwork.title }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [artwork.image_url],
    },
  };
}

export default async function ArtworkPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const session = await auth();

  const { data: artwork, error } = await supabase
    .from("artworks")
    .select(`
      *,
      submitter:submitted_by(id, username, display_name, avatar_url, bio, is_public),
      contests(id, contest_number, title, status, contest_type, end_date, start_date)
    `)
    .eq("id", id)
    .single();

  if (error || !artwork) notFound();

  const contest = (Array.isArray(artwork.contests) ? artwork.contests[0] : artwork.contests) as {
    id: string;
    contest_number: number;
    title: string;
    status: string;
    contest_type: string;
    end_date: string;
    start_date: string;
  } | null;

  if (!contest) notFound();

  const contestPath =
    contest.contest_type === "photo"
      ? `/contests/photo/${contest.id}`
      : `/contests/ai-art/${contest.id}`;

  const { data: siblingArtworks } = await supabase
    .from("artworks")
    .select("id, vote_count")
    .eq("contest_id", contest.id);

  const totalVotes = siblingArtworks?.reduce((s, a) => s + (a.vote_count ?? 0), 0) ?? 0;

  let userVotesOnContest = 0;
  let userVotesOnArtwork = 0;
  if (session?.user) {
    const { data: votes } = await supabase
      .from("votes")
      .select("artwork_id")
      .eq("contest_id", contest.id)
      .eq("user_id", session.user.id);
    if (votes) {
      userVotesOnContest = votes.length;
      userVotesOnArtwork = votes.filter((v) => v.artwork_id === id).length;
    }
  }

  const contestEnded = new Date(contest.end_date) <= new Date();
  const submitter = (Array.isArray(artwork.submitter) ? artwork.submitter[0] : artwork.submitter) as {
    id: string;
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
    bio: string | null;
    is_public: boolean;
  } | null;

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <style>{`
        @media (max-width: 860px) {
          .artwork-detail-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
      <div className="shell">

        {/* Back nav */}
        <Link
          href={contestPath}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--color-text-muted)",
            textDecoration: "none",
            marginBottom: "32px",
            transition: "color 0.15s",
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M9 11L5 7L9 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {contest.title}
        </Link>

        <div
          className="artwork-detail-grid"
          style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "48px", alignItems: "start" }}
        >
          {/* Left — full image + prompt */}
          <div>
            <div
              style={{
                position: "relative",
                width: "100%",
                aspectRatio: "1 / 1",
                borderRadius: "14px",
                overflow: "hidden",
                background: "var(--color-bg-surface)",
                border: "1px solid var(--color-border-subtle)",
              }}
            >
              <Image
                src={artwork.image_url}
                alt={artwork.title}
                fill
                sizes="(max-width: 860px) 100vw, 60vw"
                priority
                className="object-cover"
              />
            </div>

            {artwork.prompt && (
              <div
                style={{
                  marginTop: "16px",
                  padding: "16px 20px",
                  background: "var(--color-bg-surface)",
                  border: "1px solid var(--color-border-subtle)",
                  borderRadius: "10px",
                }}
              >
                <p
                  style={{
                    fontFamily: "var(--font-dm-mono)",
                    fontSize: "10px",
                    fontWeight: 600,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "var(--color-purple-light)",
                    margin: "0 0 8px",
                  }}
                >
                  Prompt
                </p>
                <p
                  style={{
                    fontSize: "13px",
                    color: "var(--color-text-muted)",
                    lineHeight: 1.65,
                    margin: 0,
                    fontFamily: "var(--font-dm-mono)",
                  }}
                >
                  &ldquo;{artwork.prompt}&rdquo;
                </p>
              </div>
            )}
          </div>

          {/* Right — title, submitter, vote, comments */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>

            {/* Contest badge + title */}
            <div>
              <Link
                href={contestPath}
                style={{
                  display: "inline-block",
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--color-purple-light)",
                  background: "var(--color-purple-dim)",
                  border: "1px solid var(--color-border-subtle)",
                  borderRadius: "100px",
                  padding: "4px 12px",
                  textDecoration: "none",
                  marginBottom: "12px",
                }}
              >
                {contest.title}
              </Link>
              <h1
                style={{
                  fontFamily: "var(--font-syne)",
                  fontSize: "clamp(1.5rem, 3vw, 2rem)",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "var(--color-text)",
                  margin: 0,
                  lineHeight: 1.15,
                }}
              >
                {artwork.title}
              </h1>
            </div>

            {/* Submitter card */}
            {submitter && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "14px 16px",
                  background: "var(--color-bg-surface)",
                  border: "1px solid var(--color-border-subtle)",
                  borderRadius: "10px",
                }}
              >
                {submitter.avatar_url ? (
                  <div
                    style={{
                      position: "relative",
                      width: "38px",
                      height: "38px",
                      borderRadius: "50%",
                      overflow: "hidden",
                      flexShrink: 0,
                    }}
                  >
                    <Image
                      src={submitter.avatar_url}
                      alt={submitter.display_name ?? "Artist"}
                      fill
                      sizes="38px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "50%",
                      background: "var(--color-purple-dim)",
                      border: "1px solid var(--color-border-mid)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "var(--font-syne)",
                      fontWeight: 800,
                      fontSize: "15px",
                      color: "var(--color-purple-light)",
                      flexShrink: 0,
                    }}
                  >
                    {(submitter.display_name ?? "?").charAt(0).toUpperCase()}
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "var(--color-text)",
                    }}
                  >
                    {submitter.display_name ?? "Anonymous"}
                  </p>
                  {submitter.bio && (
                    <p
                      style={{
                        margin: "2px 0 0",
                        fontSize: "12px",
                        color: "var(--color-text-muted)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {submitter.bio}
                    </p>
                  )}
                </div>
                {submitter.is_public && (
                  <Link
                    href={`/profile/${submitter.username ?? submitter.id}`}
                    style={{
                      fontFamily: "var(--font-dm-mono)",
                      fontSize: "10px",
                      fontWeight: 600,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color: "var(--color-purple-light)",
                      textDecoration: "none",
                      flexShrink: 0,
                    }}
                  >
                    Profile &rarr;
                  </Link>
                )}
              </div>
            )}

            {/* Vote panel */}
            <ArtworkVotePanel
              artwork={{ id: artwork.id, title: artwork.title, vote_count: artwork.vote_count }}
              contestId={contest.id}
              totalVotes={totalVotes}
              userVotesOnContest={userVotesOnContest}
              userVotesOnArtwork={userVotesOnArtwork}
              contestEnded={contestEnded}
              contestStatus={contest.status}
            />

            {/* Discussion */}
            <div>
              <p
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "var(--color-text-muted)",
                  margin: "0 0 16px",
                }}
              >
                Discussion
              </p>
              <CommentSection artworkId={artwork.id} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
