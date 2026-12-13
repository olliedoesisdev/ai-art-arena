import { SITE_URL } from "@/lib/site";

/**
 * Every internal link is built here. URLs are a public contract: when a route
 * changes, it changes in this file and nowhere else.
 */
export const paths = {
  home: () => "/",
  contests: () => "/contests",
  contest: (contestNumber: number) => `/contests/${contestNumber}`,
  contestSubmit: (contestNumber: number) => `/contests/${contestNumber}/submit`,
  entry: (entryId: string) => `/entries/${entryId}`,
  archive: () => "/archive",
  leaderboard: () => "/leaderboard",
  profile: (username: string) => `/profile/${encodeURIComponent(username)}`,
  signIn: (next?: string) => (next ? `/signin?next=${encodeURIComponent(next)}` : "/signin"),
  onboarding: (next?: string) =>
    next ? `/onboarding/username?next=${encodeURIComponent(next)}` : "/onboarding/username",
  admin: () => "/admin",
  adminNewContest: () => "/admin/contests/new",
  adminContest: (contestNumber: number) => `/admin/contests/${contestNumber}`,
  privacy: () => "/privacy",
  terms: () => "/terms",
} as const;

/** Absolute URL for canonical tags, Open Graph, sitemaps and share links. */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}
