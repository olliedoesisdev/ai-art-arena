"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { VoteHistoryItem } from "@/lib/types";

function useRelativeTime(dateStr: string): string {
  const [label, setLabel] = useState<string>("");

  useEffect(() => {
    function compute() {
      const diff = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(diff / 60000);
      const hrs = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);
      const weeks = Math.floor(days / 7);
      if (mins < 1) return "just now";
      if (mins < 60) return `${mins}m ago`;
      if (hrs < 24) return `${hrs}h ago`;
      if (days < 7) return `${days}d ago`;
      return `${weeks}w ago`;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLabel(compute());
    const id = setInterval(() => setLabel(compute()), 60000);
    return () => clearInterval(id);
  }, [dateStr]);

  return label;
}

function VoteCard({ vote }: { vote: VoteHistoryItem }) {
  const timeLabel = useRelativeTime(vote.voted_at);
  const contestPath = vote.contest_type === "photo" ? "photo" : "ai-art";
  const href = vote.contest_status === "active"
    ? `/contests/${contestPath}/${vote.contest_id}`
    : `/archive/${vote.contest_number}`;

  return (
    <Link href={href} style={{ textDecoration: "none", display: "block" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "14px",
          padding: "14px",
          background: "var(--color-bg-base)",
          border: "1px solid rgba(139,92,246,0.08)",
          borderRadius: "12px",
          transition: "border-color 0.2s, background 0.2s",
        }}
        onMouseEnter={(e) => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "var(--color-border-mid)";
          el.style.background = "var(--color-bg-surface)";
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "rgba(139,92,246,0.08)";
          el.style.background = "var(--color-bg-base)";
        }}
      >
        {/* Thumbnail */}
        <div style={{
          width: "72px",
          height: "72px",
          borderRadius: "10px",
          overflow: "hidden",
          flexShrink: 0,
          background: "var(--color-bg-surface2)",
          border: "1px solid var(--color-border-subtle)",
        }}>
          {vote.artwork_image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={vote.artwork_image_url}
              alt={vote.artwork_title}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div style={{ width: "100%", height: "100%", background: "rgba(139,92,246,0.06)" }} />
          )}
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontFamily: "var(--font-syne)",
            fontSize: "14px",
            fontWeight: 700,
            color: "var(--color-text)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            marginBottom: "5px",
          }}>
            {vote.artwork_title}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{
              fontFamily: "var(--font-dm-mono)",
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--color-purple-light)",
              background: "rgba(139,92,246,0.1)",
              padding: "2px 7px",
              borderRadius: "100px",
            }}>
              Contest #{vote.contest_number}
            </span>
            {vote.contest_status === "active" && (
              <span style={{
                fontFamily: "var(--font-dm-mono)",
                fontSize: "9px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--color-status-success)",
                background: "rgba(52,211,153,0.08)",
                padding: "2px 7px",
                borderRadius: "100px",
              }}>
                Live
              </span>
            )}
          </div>
        </div>

        {/* Time */}
        <div style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "11px",
          color: "var(--color-text-dim)",
          flexShrink: 0,
        }}>
          {timeLabel}
        </div>

        {/* Arrow */}
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, color: "var(--color-text-dim)" }}>
          <path d="M3 7h8M7.5 3.5L11 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </Link>
  );
}

interface Props {
  votes: VoteHistoryItem[];
}

export function VoteHistory({ votes }: Props) {
  if (votes.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "60px 0" }}>
        <div style={{
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          background: "rgba(139,92,246,0.08)",
          border: "1px solid rgba(139,92,246,0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 16px",
        }}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M10 3l2.5 5 5.5.8-4 3.9.94 5.5L10 15.7l-4.94 2.5.94-5.5L2 8.8l5.5-.8L10 3z" stroke="var(--color-purple)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "13px",
          color: "var(--color-text-dim)",
          fontStyle: "italic",
        }}>
          No votes cast yet.
        </p>
      </div>
    );
  }

  // Group by contest_number
  const grouped = new Map<number, VoteHistoryItem[]>();
  for (const vote of votes) {
    const num = vote.contest_number;
    if (!grouped.has(num)) grouped.set(num, []);
    grouped.get(num)!.push(vote);
  }
  const sortedNums = [...grouped.keys()].sort((a, b) => b - a);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {sortedNums.map((num) => (
        <div key={num}>
          {/* Contest divider */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "10px",
          }}>
            <div style={{ flex: 1, height: "1px", background: "rgba(139,92,246,0.08)" }} />
            <span style={{
              fontFamily: "var(--font-dm-mono)",
              fontSize: "9px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--color-text-dim)",
            }}>
              Contest #{num}
            </span>
            <div style={{ flex: 1, height: "1px", background: "rgba(139,92,246,0.08)" }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {grouped.get(num)!.map((vote) => (
              <VoteCard key={vote.vote_id} vote={vote} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
