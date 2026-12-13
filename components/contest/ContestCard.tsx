import Image from "next/image";
import Link from "next/link";
import { ThemeBadge } from "./ThemeBadge";
import { CONTEST_TYPE_LABEL, PHASE_LABEL, contestTitle, formatContestDate, submissionsOpen } from "@/lib/contests";
import { paths } from "@/lib/urls";
import type { ContestSummary } from "@/lib/data/contests";

const PHASE_PILL: Record<ContestSummary["phase"], string> = {
  draft: "pill pill-muted",
  upcoming: "pill",
  active: "pill pill-success",
  archived: "pill pill-muted",
};

export function ContestCard({ contest, priority = false }: { contest: ContestSummary; priority?: boolean }) {
  const dateLine =
    contest.phase === "active"
      ? `Voting closes ${formatContestDate(contest.endDate)}`
      : contest.phase === "archived"
        ? `Ended ${formatContestDate(contest.endDate)}`
        : `Voting opens ${formatContestDate(contest.startDate)}`;

  return (
    <Link href={paths.contest(contest.contestNumber)} className="card-link group">
      <div className="relative overflow-hidden" style={{ aspectRatio: "16 / 9", background: "var(--color-bg-surface2)" }}>
        {contest.cover ? (
          <Image
            src={contest.cover.imageUrl}
            alt={contest.cover.title}
            fill
            priority={priority}
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--color-text-dim)" }}>No entries yet</span>
          </div>
        )}
        <div style={{ position: "absolute", top: "12px", left: "12px", display: "flex", gap: "6px" }}>
          <span className="pill">{CONTEST_TYPE_LABEL[contest.type]}</span>
          <span className={PHASE_PILL[contest.phase]}>{PHASE_LABEL[contest.phase]}</span>
        </div>
      </div>

      <div style={{ padding: "18px 22px 20px" }}>
        <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-dim)", margin: "0 0 6px" }}>
          Contest #{contest.contestNumber}
        </p>
        <h3 style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: "1.125rem", color: "var(--color-text)", margin: "0 0 8px" }}>
          {contestTitle(contest)}
        </h3>
        {contest.theme && (
          <div style={{ marginBottom: "10px" }}>
            <ThemeBadge theme={contest.theme} />
          </div>
        )}
        <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "0.75rem", color: "var(--color-text-muted)", margin: 0 }}>
          {dateLine}
        </p>
        {submissionsOpen(contest) && (
          <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "0.75rem", color: "var(--color-purple-light)", margin: "6px 0 0" }}>
            Submissions open
          </p>
        )}
      </div>
    </Link>
  );
}
