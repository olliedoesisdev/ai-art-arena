import Image from "next/image";
import Link from "next/link";
import { paths } from "@/lib/urls";
import { contestTitle } from "@/lib/contests";
import type { ArchivedContest, Entry } from "@/lib/data/contests";

export function LastWinner({ contest, winner }: { contest: ArchivedContest; winner: Entry }) {
  const by = winner.submitter?.displayName ?? winner.submitter?.username;
  return (
    <section style={{ marginBottom: "72px" }}>
      <h2 className="eyebrow">Latest champion</h2>
      <Link href={paths.contest(contest.contestNumber)} className="card-link group" style={{ padding: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <div className="relative overflow-hidden" style={{ width: "120px", height: "120px", flexShrink: 0, borderRadius: "8px" }}>
            <Image
              src={winner.imageUrl}
              alt={winner.title}
              fill
              sizes="120px"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span className="pill pill-warning" style={{ marginBottom: "10px" }}>
              Contest #{contest.contestNumber} winner
            </span>
            <h3
              style={{
                fontFamily: "var(--font-syne)",
                fontWeight: 700,
                fontSize: "1.125rem",
                color: "var(--color-text)",
                margin: "0 0 6px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {winner.title}
            </h3>
            <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
              <span style={{ fontFamily: "var(--font-dm-mono)", color: "var(--color-purple-light)" }}>
                {winner.voteCount.toLocaleString()}
              </span>{" "}
              votes in {contestTitle(contest)}
              {by ? ` · by ${by}` : ""}
            </p>
          </div>
        </div>
      </Link>
    </section>
  );
}
