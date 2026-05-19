"use client";

import { useEffect, useRef, useState } from "react";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

interface ArtworkSummary {
  id: string;
  title: string;
  image_url: string;
  vote_count: number;
}

interface TickerEntry {
  id: string;
  artworkTitle: string;
  timestamp: number;
}

interface Props {
  contestId: string;
  initialArtworks: ArtworkSummary[];
}

function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export function ContestLiveSidebar({ contestId, initialArtworks }: Props) {
  const [artworks, setArtworks] = useState<ArtworkSummary[]>(
    [...initialArtworks].sort((a, b) => b.vote_count - a.vote_count)
  );
  const [ticker, setTicker] = useState<TickerEntry[]>([]);
  const [, forceUpdate] = useState(0);
  const prevCounts = useRef<Record<string, number>>(
    Object.fromEntries(initialArtworks.map((a) => [a.id, a.vote_count]))
  );
  const tickerRef = useRef<HTMLDivElement>(null);
  const totalVotes = artworks.reduce((s, a) => s + a.vote_count, 0);
  const maxVotes = artworks.length > 0 ? Math.max(...artworks.map((a) => a.vote_count)) : 1;

  // Tick time-ago labels every 10s
  useEffect(() => {
    const interval = setInterval(() => forceUpdate((n) => n + 1), 10_000);
    return () => clearInterval(interval);
  }, []);

  // Optimistic update — fires the instant the user's own vote is confirmed
  useEffect(() => {
    function onVoteCast(e: Event) {
      const { artworkId, artworkTitle, contestId: cId } = (e as CustomEvent).detail as {
        artworkId: string;
        artworkTitle: string;
        contestId: string;
      };
      if (cId !== contestId) return;
      const entry: TickerEntry = {
        id: `optimistic-${artworkId}-${Date.now()}`,
        artworkTitle,
        timestamp: Date.now(),
      };
      setTicker((t) => [entry, ...t].slice(0, 10));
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

  useEffect(() => {
    const supabase = createBrowserClient();
    const channel = supabase
      .channel(`contest-live-${contestId}`)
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
          const prev = prevCounts.current[updated.id] ?? 0;

          if (updated.vote_count > prev) {
            // Add ticker entry
            const entry: TickerEntry = {
              id: `${updated.id}-${Date.now()}`,
              artworkTitle: updated.title,
              timestamp: Date.now(),
            };
            setTicker((t) => [entry, ...t].slice(0, 10));
          }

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

    return () => {
      supabase.removeChannel(channel);
    };
  }, [contestId]);

  // Auto-scroll ticker to top when new entry arrives
  useEffect(() => {
    if (tickerRef.current) {
      tickerRef.current.scrollTop = 0;
    }
  }, [ticker.length]);

  const rankColor = (i: number) => {
    if (i === 0) return "var(--color-status-warning)";
    if (i === 1) return "#b0b0c8";
    if (i === 2) return "#c07840";
    return "var(--color-text-dim)";
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0",
        position: "sticky",
        top: "80px",
        maxHeight: "calc(100vh - 100px)",
        overflowY: "auto",
      }}
    >
      {/* Leaderboard */}
      <div
        style={{
          background: "var(--color-bg-surface)",
          border: "1px solid var(--color-border-subtle)",
          borderRadius: "14px 14px 0 0",
          padding: "20px",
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
                          ? "#b0b0c8"
                          : i === 2
                          ? "#c07840"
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

      {/* Ticker */}
      <div
        style={{
          background: "var(--color-bg-surface2)",
          border: "1px solid var(--color-border-subtle)",
          borderTop: "none",
          borderRadius: "0 0 14px 14px",
          padding: "16px 20px",
        }}
      >
        <p
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--color-text-dim)",
            margin: "0 0 12px 0",
          }}
        >
          Recent Votes
        </p>

        <div
          ref={tickerRef}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            maxHeight: "220px",
            overflowY: "auto",
          }}
        >
          {ticker.length === 0 ? (
            <p
              style={{
                fontSize: "12px",
                color: "var(--color-text-dim)",
                margin: 0,
                fontStyle: "italic",
              }}
            >
              Waiting for votes...
            </p>
          ) : (
            ticker.map((entry, i) => (
              <div
                key={entry.id}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "6px",
                  opacity: Math.max(0.3, 1 - i * 0.08),
                  transition: "opacity 0.3s ease",
                }}
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background:
                      i === 0 ? "var(--color-purple-DEFAULT)" : "var(--color-border-mid)",
                    flexShrink: 0,
                    marginTop: "4px",
                    transition: "background 0.3s ease",
                  }}
                />
                <span style={{ flex: 1, fontSize: "12px", color: "var(--color-text-muted)", lineHeight: 1.4 }}>
                  Someone voted for{" "}
                  <span style={{ color: "var(--color-text)", fontWeight: 500 }}>
                    {entry.artworkTitle}
                  </span>
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-dm-mono)",
                    fontSize: "10px",
                    color: "var(--color-text-dim)",
                    flexShrink: 0,
                  }}
                >
                  {timeAgo(entry.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
