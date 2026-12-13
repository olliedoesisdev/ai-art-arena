/**
 * Contest domain vocabulary shared by pages, components and actions.
 *
 * A contest's phase is computed by the database function public.contest_phase()
 * from its dates; it is never stored. Always select it as `contest_phase` and
 * narrow it with toPhase().
 */

export type ContestType = "ai_art" | "photo";
export type ContestPhase = "draft" | "upcoming" | "active" | "archived";

const PHASES: readonly ContestPhase[] = ["draft", "upcoming", "active", "archived"];

export function toPhase(value: string | null | undefined): ContestPhase {
  return PHASES.includes(value as ContestPhase) ? (value as ContestPhase) : "draft";
}

export function toContestType(value: string | null | undefined): ContestType {
  return value === "photo" ? "photo" : "ai_art";
}

/** Route param → contest number, or null for anything that is not a plain positive integer. */
export function parseContestNumber(raw: string): number | null {
  if (!/^\d{1,9}$/.test(raw)) return null;
  const n = Number(raw);
  return n > 0 ? n : null;
}

export const CONTEST_TYPE_LABEL: Record<ContestType, string> = {
  ai_art: "AI Art",
  photo: "Photo",
};

export const PHASE_LABEL: Record<ContestPhase, string> = {
  draft: "Draft",
  upcoming: "Coming soon",
  active: "Voting open",
  archived: "Final results",
};

export function contestTitle(contest: { contestNumber: number; title: string }): string {
  return contest.title || `Contest #${contest.contestNumber}`;
}

/**
 * Whether the submission window is open at `now`. Mirrors the entries_insert
 * RLS policy, which is what actually enforces it.
 */
export function submissionsOpen(
  contest: { publishedAt: string | null; submissionsOpenAt: string | null; startDate: string },
  now: Date = new Date(),
): boolean {
  if (!contest.publishedAt || new Date(contest.publishedAt) > now) return false;
  if (!contest.submissionsOpenAt) return false;
  return new Date(contest.submissionsOpenAt) <= now && now < new Date(contest.startDate);
}

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
  timeZone: "America/Los_Angeles",
};

export function formatContestDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", DATE_FORMAT);
}
