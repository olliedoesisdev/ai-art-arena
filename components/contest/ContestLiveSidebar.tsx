"use client";

import { useEffect, useRef, useState } from "react";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

interface ArtworkSummary {
  id: string;
  title: string;
  image_url: string;
  vote_count: number;
}

interface Props {
  contestId: string;
  initialArtworks: ArtworkSummary[];
}

export function ContestLiveSidebar({ contestId, initialArtworks }: Props) {
  const [artworks, setArtworks] = useState<ArtworkSummary[]>(
    [...initialArtworks].sort((a, b) => b.vote_count - a.vote_count)
  );
  const [, forceUpdate] = useState(0);
  const prevCounts = useRef<Record<string, number>>(
    Object.fromEntries(initialArtworks.map((a) => [a.id, a.vote_count]))
  );

  const totalVotes = artworks.reduce((s, a) => s + a.vote_count, 0);
  const maxVotes = artworks.length > 0 ? Math.max(...artworks.map((a) => a.vote_count)) : 1;

  // Keep time-ago labels fresh (used by parent ticker, not here, but keeps forceUpdate wiring alive)
  useEffect(() => {
    const interval = setInterval(() => forceUpdate((n) => n + 1), 10_000);
    return () => clearInterval(interval);
  }, []);

  // Optimistic: own vote updates leaderboard instantly
  useEffect(() => {
    function onVoteCast(e: Event) {
      const { artworkId, contestId: cId } = (e as CustomEvent).detail as {
        artworkId: string;
        artworkTitle: string;
        contestId: string;
      };
      if (cId !== contestId) return;
      prevCounts.current[artworkId] = (prevCounts.current[artworkId] ?? 0) + 1;
      setArtworks((prev) => {
        const next = prev.map((a) =>
          a.id === artworkId ? { ...a, vote_count: a.vote_count + 1 } : a
        );
        return [...next].sort((a, b) => b.vote_count - a.vote_count);
      });
    }
    window.addEventListener("vote:cast", onVoteCast);
    return () => window.removeEventListener("vote:cast", onVoteCast);
  }, [contestId]);

  // Realtime: other people's votes
  useEffect(() => {
    const supabase = createBrowserClient();
    const channel = supabase
      .channel(`contest-leaderboard-${contestId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "artworks",
          filter: `contest_id=eq.${contestId}`,
        },
        (payload) => {
          const updated = payload.new as ArtworkSummary;
          prevCounts.current[updated.id] = updated.vote_count;
          setArtworks((prev) => {
            const next = prev.map((a) =>
              a.id === updated.id ? { ...a, vote_count: updated.vote_count } : a
            );
            return [...next].sort((a, b) => b.vote_count - a.vote_count);
          });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [contestId]);

  const rankColor = (i: number) => {
    if (i === 0) return "var(--color-status-warning)";
    if (i === 1) return "var(--color-rank-silver)";
    if (i === 2) return "var(--color-rank-bronze)";
    return "var(--color-text-dim)";
  };

  return (
    <div
      style={{
        position: "sticky",
        top: "80px",
        background: "var(--color-bg-surface)",
        border: "1px solid var(--color-border-subtle)",
        borderRadius: "14px",
        padding: "20px",
        maxHeight: "calc(100vh - 100px)",
        overflowY: "auto",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "16px",
        }}
      >
        <p
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--color-purple-light)",
            margin: 0,
          }}
        >
          Live Rankings
        </p>
        <span
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            color: "var(--color-text-dim)",
          }}
        >
          {totalVotes.toLocaleString()} votes
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {artworks.map((artwork, i) => {
          const pct = maxVotes > 0 ? (artwork.vote_count / maxVotes) * 100 : 0;
          return (
            <div key={artwork.id}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "5px",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-dm-mono)",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: rankColor(i),
                    width: "16px",
                    flexShrink: 0,
                    textAlign: "right",
                  }}
                >
                  {i + 1}
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    color: "var(--color-text)",
                    flex: 1,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {artwork.title}
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-dm-mono)",
                    fontSize: "12px",
                    fontWeight: 500,
                    color: i === 0 ? "var(--color-status-warning)" : "var(--color-text-muted)",
                    flexShrink: 0,
                  }}
                >
                  {artwork.vote_count.toLocaleString()}
                </span>
              </div>
              <div
                style={{
                  height: "3px",
                  background: "var(--color-bg-surface3)",
                  borderRadius: "2px",
                  marginLeft: "26px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background:
                      i === 0
                        ? "var(--color-status-warning)"
                        : i === 1
                        ? "var(--color-rank-silver)"
                        : i === 2
                        ? "var(--color-rank-bronze)"
                        : "var(--color-border-mid)",
                    borderRadius: "2px",
                    transition: "width 0.6s ease",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
