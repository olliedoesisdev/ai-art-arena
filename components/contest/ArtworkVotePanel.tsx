"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

const MAX_VOTES = 50;

interface Props {
  artwork: { id: string; title: string; vote_count: number };
  contestId: string;
  totalVotes: number;
  userVotesOnContest: number;
  userVotesOnArtwork: number;
  contestEnded: boolean;
  contestStatus: string;
}

export function ArtworkVotePanel({
  artwork,
  contestId,
  totalVotes: initialTotal,
  userVotesOnContest,
  userVotesOnArtwork: initialUserVotesOnArtwork,
  contestEnded,
  contestStatus,
}: Props) {
  const router = useRouter();
  const [voteCount, setVoteCount] = useState(artwork.vote_count);
  const [total, setTotal] = useState(initialTotal);
  const [userArtworkVotes, setUserArtworkVotes] = useState(initialUserVotesOnArtwork);
  const [contestVotes, setContestVotes] = useState(userVotesOnContest);
  const [isVoting, setIsVoting] = useState(false);
  const prevCount = useRef(artwork.vote_count);

  const pct = total > 0 ? Math.round((voteCount / total) * 100) : 0;
  const canVote = contestStatus === "active" && !contestEnded && contestVotes < MAX_VOTES;
  const hasVotedHere = userArtworkVotes > 0;

  // Realtime vote count updates
  useEffect(() => {
    const supabase = createBrowserClient();
    const channel = supabase
      .channel(`artwork-vote-panel-${artwork.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "artworks", filter: `id=eq.${artwork.id}` },
        (payload) => {
          const updated = payload.new as { vote_count: number };
          const delta = updated.vote_count - prevCount.current;
          prevCount.current = updated.vote_count;
          setVoteCount(updated.vote_count);
          setTotal((t) => t + delta);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [artwork.id]);

  async function handleVote() {
    if (!canVote || isVoting) return;
    setIsVoting(true);

    // Optimistic
    setVoteCount((c) => c + 1);
    setTotal((t) => t + 1);
    setUserArtworkVotes((v) => v + 1);
    setContestVotes((v) => v + 1);
    prevCount.current += 1;
    window.dispatchEvent(
      new CustomEvent("vote:cast", { detail: { artworkId: artwork.id, artworkTitle: artwork.title, contestId } })
    );

    try {
      const res = await fetch("/api/v1/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artwork_id: artwork.id }),
      });
      const data = await res.json();

      if (res.ok) {
        const remaining = MAX_VOTES - (contestVotes + 1);
        if (remaining > 0) {
          toast.success(`Voted for "${artwork.title}" — ${remaining} vote${remaining !== 1 ? "s" : ""} left`);
        } else {
          toast.success(`Voted for "${artwork.title}" — all votes used`);
        }
        router.refresh();
      } else {
        // Roll back optimistic
        setVoteCount((c) => c - 1);
        setTotal((t) => t - 1);
        setUserArtworkVotes((v) => v - 1);
        setContestVotes((v) => v - 1);
        prevCount.current -= 1;
        toast.error(data.error ?? "Vote failed");
      }
    } catch {
      setVoteCount((c) => c - 1);
      setTotal((t) => t - 1);
      setUserArtworkVotes((v) => v - 1);
      setContestVotes((v) => v - 1);
      prevCount.current -= 1;
      toast.error("Network error — try again");
    }
    setIsVoting(false);
  }

  return (
    <div
      style={{
        background: "var(--color-bg-surface)",
        border: "1px solid var(--color-border-subtle)",
        borderRadius: "12px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      {/* Vote count + percentage */}
      <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
        <span
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "2rem",
            fontWeight: 500,
            color: "var(--color-text)",
            lineHeight: 1,
          }}
        >
          {voteCount.toLocaleString()}
        </span>
        <span style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>
          vote{voteCount !== 1 ? "s" : ""}
        </span>
        {total > 0 && (
          <span
            style={{
              marginLeft: "auto",
              fontFamily: "var(--font-dm-mono)",
              fontSize: "13px",
              color: "var(--color-text-dim)",
            }}
          >
            {pct}% of contest
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: "4px",
          background: "var(--color-bg-surface3)",
          borderRadius: "2px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: "var(--color-purple-DEFAULT)",
            borderRadius: "2px",
            transition: "width 0.5s ease",
          }}
        />
      </div>

      {/* Vote button or state */}
      {contestStatus !== "active" || contestEnded ? (
        <p style={{ fontSize: "13px", color: "var(--color-text-muted)", margin: 0 }}>
          {contestEnded ? "Voting has closed — results are final." : "Voting is not open yet."}
        </p>
      ) : hasVotedHere ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 16px",
            background: "var(--color-status-successDim)",
            border: "1px solid rgba(52,211,153,0.2)",
            borderRadius: "8px",
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M2.5 7L5.5 10L11.5 4" stroke="var(--color-status-success)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: "13px", color: "var(--color-status-success)", fontWeight: 500 }}>
            You voted for this
            {userArtworkVotes > 1 ? ` ×${userArtworkVotes}` : ""}
          </span>
          {canVote && (
            <button
              onClick={handleVote}
              disabled={isVoting}
              style={{
                marginLeft: "auto",
                fontFamily: "var(--font-dm-mono)",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--color-purple-light)",
                background: "none",
                border: "none",
                cursor: isVoting ? "default" : "pointer",
                padding: 0,
                opacity: isVoting ? 0.5 : 1,
              }}
            >
              +1 more
            </button>
          )}
        </div>
      ) : (
        <button
          onClick={handleVote}
          disabled={!canVote || isVoting}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "13px 24px",
            background: canVote ? "var(--color-purple-DEFAULT)" : "var(--color-bg-surface3)",
            border: "none",
            borderRadius: "8px",
            fontFamily: "var(--font-dm-mono)",
            fontSize: "13px",
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: canVote ? "#fff" : "var(--color-text-dim)",
            cursor: canVote && !isVoting ? "pointer" : "default",
            transition: "background 0.15s, opacity 0.15s",
            opacity: isVoting ? 0.7 : 1,
          }}
        >
          {isVoting ? (
            "Voting…"
          ) : contestVotes >= MAX_VOTES ? (
            "All votes used"
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Vote — {MAX_VOTES - contestVotes} left
            </>
          )}
        </button>
      )}
    </div>
  );
}
