"use client";

import { useEffect, useRef, useState } from "react";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

interface TickerEntry {
  id: string;
  artworkTitle: string;
  timestamp: number;
}

interface Props {
  contestId: string;
  initialArtworkTitles: Record<string, string>;
}

export function VoteTicker({ contestId, initialArtworkTitles }: Props) {
  const [entries, setEntries] = useState<TickerEntry[]>([]);
  const [paused, setPaused] = useState(false);
  const titlesRef = useRef<Record<string, string>>(initialArtworkTitles);

  // Keep titles ref current if prop changes
  useEffect(() => {
    titlesRef.current = initialArtworkTitles;
  }, [initialArtworkTitles]);

  function addEntry(artworkTitle: string, idSuffix: string) {
    const entry: TickerEntry = {
      id: `${idSuffix}-${Date.now()}`,
      artworkTitle,
      timestamp: Date.now(),
    };
    setEntries((prev) => [entry, ...prev].slice(0, 30));
  }

  // Optimistic: own vote fires immediately
  useEffect(() => {
    function onVoteCast(e: Event) {
      const { artworkTitle, contestId: cId } = (e as CustomEvent).detail as {
        artworkId: string;
        artworkTitle: string;
        contestId: string;
      };
      if (cId !== contestId) return;
      addEntry(artworkTitle, "optimistic");
    }
    window.addEventListener("vote:cast", onVoteCast);
    return () => window.removeEventListener("vote:cast", onVoteCast);
  }, [contestId]);

  // Realtime: other people's votes
  useEffect(() => {
    const prevCounts = new Map<string, number>();
    const supabase = createBrowserClient();
    const channel = supabase
      .channel(`vote-ticker-${contestId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "artworks",
          filter: `contest_id=eq.${contestId}`,
        },
        (payload) => {
          const updated = payload.new as { id: string; title: string; vote_count: number };
          const prev = prevCounts.get(updated.id) ?? updated.vote_count;
          if (updated.vote_count > prev) {
            addEntry(updated.title, `rt-${updated.id}`);
          }
          prevCounts.set(updated.id, updated.vote_count);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [contestId]);

  if (entries.length === 0) return null;

  // Duplicate list so the loop looks seamless
  const items = entries.length < 6 ? [...entries, ...entries, ...entries] : [...entries, ...entries];

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        background: "var(--color-bg-surface)",
        borderTop: "1px solid var(--color-border-subtle)",
        borderBottom: "1px solid var(--color-border-subtle)",
        height: "44px",
        display: "flex",
        alignItems: "center",
        marginBottom: "40px",
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Left fade */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: "60px",
          background: "linear-gradient(to right, var(--color-bg-surface), transparent)",
          zIndex: 2,
          pointerEvents: "none",
        }}
      />
      {/* Right fade */}
      <div
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: "60px",
          background: "linear-gradient(to left, var(--color-bg-surface), transparent)",
          zIndex: 2,
          pointerEvents: "none",
        }}
      />

      {/* LIVE label */}
      <div
        style={{
          position: "absolute",
          left: "16px",
          zIndex: 3,
          display: "flex",
          alignItems: "center",
          gap: "6px",
        }}
      >
        <span
          style={{
            width: "6px",
            height: "6px",
            borderRadius: "50%",
            background: "var(--color-purple-DEFAULT)",
            boxShadow: "0 0 6px var(--color-purple-DEFAULT)",
            animation: "pulse-dot 1.8s ease-in-out infinite",
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--color-purple-light)",
          }}
        >
          Live
        </span>
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.75); }
        }
        @keyframes ticker-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>

      {/* Scrolling track */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0",
          paddingLeft: "80px",
          animation: `ticker-scroll ${Math.max(18, items.length * 4)}s linear infinite`,
          animationPlayState: paused ? "paused" : "running",
          whiteSpace: "nowrap",
          willChange: "transform",
        }}
      >
        {items.map((entry, i) => (
          <span
            key={`${entry.id}-${i}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "20px",
              paddingRight: "48px",
            }}
          >
            <span style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>
              Someone voted for{" "}
              <span
                style={{
                  color: "var(--color-text)",
                  fontWeight: 600,
                  fontFamily: "var(--font-syne)",
                }}
              >
                {entry.artworkTitle}
              </span>
            </span>
            <span
              style={{
                width: "3px",
                height: "3px",
                borderRadius: "50%",
                background: "var(--color-border-mid)",
                flexShrink: 0,
              }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
