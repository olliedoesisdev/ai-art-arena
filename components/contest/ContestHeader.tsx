import { ContestTimer } from "./ContestTimer";
import { ThemeBadge } from "./ThemeBadge";
import { CONTEST_TYPE_LABEL, PHASE_LABEL, contestTitle } from "@/lib/contests";
import type { Contest } from "@/lib/data/contests";

export function ContestHeader({ contest }: { contest: Contest }) {
  const countdown =
    contest.phase === "active"
      ? { label: "Voting closes in", until: contest.endDate }
      : contest.phase === "upcoming"
        ? { label: "Voting opens in", until: contest.startDate }
        : null;

  return (
    <header
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: "24px",
        flexWrap: "wrap",
        marginBottom: "32px",
      }}
    >
      <div style={{ maxWidth: "640px" }}>
        <p className="eyebrow" style={{ color: "var(--color-text-muted)" }}>
          {CONTEST_TYPE_LABEL[contest.type]} contest &middot; #{contest.contestNumber} &middot; {PHASE_LABEL[contest.phase]}
        </p>
        <h1 className="page-title">{contestTitle(contest)}</h1>
        {contest.theme && (
          <div style={{ marginBottom: "10px" }}>
            <ThemeBadge theme={contest.theme} />
          </div>
        )}
        {(contest.themeDescription ?? contest.description) && (
          <p className="lede" style={{ marginBottom: 0 }}>
            {contest.themeDescription ?? contest.description}
          </p>
        )}
      </div>

      {countdown && (
        <div>
          <p className="eyebrow" style={{ fontSize: "10px", color: "var(--color-text-muted)", marginBottom: "8px" }}>
            {countdown.label}
          </p>
          <ContestTimer endDate={countdown.until} />
        </div>
      )}
    </header>
  );
}
