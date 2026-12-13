import Image from "next/image";
import Link from "next/link";
import { paths } from "@/lib/urls";
import type { LeaderboardEntry } from "@/lib/data/contests";

const RANK_COLORS: Record<number, string> = {
  1: "var(--color-status-warning)",
  2: "var(--color-rank-silver)",
  3: "var(--color-rank-bronze)",
};

export function LeaderboardList({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ol
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "flex",
        flexDirection: "column",
        gap: "1px",
        background: "var(--color-border-subtle)",
        border: "1px solid var(--color-border-subtle)",
        borderRadius: "14px",
        overflow: "hidden",
      }}
    >
      {entries.map((entry, index) => {
        const rank = index + 1;
        const rankColor = RANK_COLORS[rank] ?? "var(--color-text-dim)";
        const top3 = rank <= 3;
        const by = entry.submitter?.displayName ?? entry.submitter?.username;

        return (
          <li key={entry.id} style={{ background: "var(--color-bg-surface)" }}>
            <Link
              href={paths.entry(entry.id)}
              style={{ display: "flex", alignItems: "center", gap: "16px", padding: "14px 20px", textDecoration: "none" }}
            >
              <span
                style={{
                  fontFamily: "var(--font-dm-mono)",
                  fontWeight: 700,
                  fontSize: top3 ? "1rem" : "0.8125rem",
                  color: rankColor,
                  width: "32px",
                  flexShrink: 0,
                  textAlign: "right",
                }}
              >
                {rank}
              </span>
              <div
                className="relative overflow-hidden"
                style={{ width: "52px", height: "52px", flexShrink: 0, borderRadius: "6px", border: top3 ? "1px solid var(--color-border-mid)" : "none" }}
              >
                <Image src={entry.imageUrl} alt={entry.title} fill sizes="52px" priority={index < 2} className="object-cover" />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: "0 0 3px", fontSize: "0.875rem", fontWeight: 600, color: "var(--color-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {entry.title}
                </p>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--color-text-muted)" }}>
                  Contest #{entry.contestNumber}
                  {by ? ` · ${by}` : ""}
                </p>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "0.9375rem", fontWeight: 500, color: top3 ? rankColor : "var(--color-text-muted)" }}>
                  {entry.voteCount.toLocaleString()}
                </span>
                <span style={{ display: "block", fontSize: "0.6875rem", color: "var(--color-text-muted)" }}>votes</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
