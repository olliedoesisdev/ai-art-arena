import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { publicObjectUrl } from "@/lib/storage";
import { toContestType, toPhase, type ContestPhase, type ContestType } from "@/lib/contests";

/*
 * Read-side queries for contests and entries.
 *
 * Every query runs through the caller's own session (createClient), so RLS
 * decides what comes back: visitors see published contests and approved
 * entries, submitters also see their own pending work, admins see drafts.
 * Nothing here uses a privileged key.
 */

const CONTEST_COLUMNS =
  "id, contest_number, title, description, contest_type, theme, theme_description, published_at, submissions_open_at, start_date, end_date, max_entries_per_user, max_entries, contest_phase";

const SUBMITTER = "submitter:profiles!entries_submitted_by_fkey(username, display_name, avatar_path)";

export interface Contest {
  id: string;
  contestNumber: number;
  title: string;
  description: string | null;
  type: ContestType;
  theme: string | null;
  themeDescription: string | null;
  publishedAt: string | null;
  submissionsOpenAt: string | null;
  startDate: string;
  endDate: string;
  maxEntriesPerUser: number;
  maxEntries: number | null;
  phase: ContestPhase;
}

export interface Submitter {
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface Entry {
  id: string;
  contestId: string;
  title: string;
  description: string | null;
  imageUrl: string;
  voteCount: number;
  submitter: Submitter | null;
}

interface ContestRow {
  id: string;
  contest_number: number;
  title: string;
  description: string | null;
  contest_type: string;
  theme: string | null;
  theme_description: string | null;
  published_at: string | null;
  submissions_open_at: string | null;
  start_date: string;
  end_date: string;
  max_entries_per_user: number;
  max_entries: number | null;
  contest_phase: string | null;
}

interface SubmitterRow {
  username: string | null;
  display_name: string | null;
  avatar_path: string | null;
}

interface EntryRow {
  id: string;
  contest_id: string;
  title: string;
  description: string | null;
  public_path: string | null;
  vote_count: number;
  submitter: SubmitterRow | null;
}

function toContest(row: ContestRow): Contest {
  return {
    id: row.id,
    contestNumber: row.contest_number,
    title: row.title,
    description: row.description,
    type: toContestType(row.contest_type),
    theme: row.theme,
    themeDescription: row.theme_description,
    publishedAt: row.published_at,
    submissionsOpenAt: row.submissions_open_at,
    startDate: row.start_date,
    endDate: row.end_date,
    maxEntriesPerUser: row.max_entries_per_user,
    maxEntries: row.max_entries,
    phase: toPhase(row.contest_phase),
  };
}

function toSubmitter(row: SubmitterRow | null): Submitter | null {
  if (!row) return null;
  return {
    username: row.username,
    displayName: row.display_name,
    avatarUrl: publicObjectUrl("avatars", row.avatar_path),
  };
}

/** Approved entries only ever reach the public bucket, so a missing path means "skip". */
function toEntry(row: EntryRow): Entry | null {
  const imageUrl = publicObjectUrl("entries", row.public_path);
  if (!imageUrl) return null;
  return {
    id: row.id,
    contestId: row.contest_id,
    title: row.title,
    description: row.description,
    imageUrl,
    voteCount: row.vote_count,
    submitter: toSubmitter(row.submitter),
  };
}

function compact<T>(items: (T | null)[]): T[] {
  return items.filter((item): item is T => item !== null);
}

// ── Contests ────────────────────────────────────────────────────────────────

export const getContestByNumber = cache(async (contestNumber: number): Promise<Contest | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contests")
    .select(CONTEST_COLUMNS)
    .eq("contest_number", contestNumber)
    .maybeSingle();
  if (error) throw error;
  return data ? toContest(data as ContestRow) : null;
});

export interface ContestSummary extends Contest {
  cover: { imageUrl: string; title: string } | null;
}

/** Every contest the viewer can see, newest first, each with one cover image. */
export async function listContests(): Promise<ContestSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contests")
    .select(`${CONTEST_COLUMNS}, entries(title, public_path, vote_count)`)
    .eq("entries.status", "approved")
    .order("start_date", { ascending: false })
    .order("vote_count", { referencedTable: "entries", ascending: false })
    .limit(1, { referencedTable: "entries" });
  if (error) throw error;

  return (data ?? []).map((row) => {
    const { entries, ...contest } = row as ContestRow & {
      entries: { title: string; public_path: string | null }[];
    };
    const first = entries[0];
    const imageUrl = publicObjectUrl("entries", first?.public_path);
    return {
      ...toContest(contest),
      cover: first && imageUrl ? { imageUrl, title: first.title } : null,
    };
  });
}

export interface ArchivedContest extends Contest {
  winner: Entry | null;
  entryCount: number;
}

/** Finished contests, newest first, each with its winning entry. */
export async function listArchivedContests(): Promise<ArchivedContest[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contests")
    .select(
      // Two embeds of the same table need distinct aliases, or the ordering
      // meant for the winner lands on the count aggregate.
      `${CONTEST_COLUMNS}, top:entries(id, contest_id, title, description, public_path, vote_count, ${SUBMITTER}), entry_count:entries(count)`,
    )
    .lte("end_date", new Date().toISOString())
    .not("published_at", "is", null)
    .eq("top.status", "approved")
    .eq("entry_count.status", "approved")
    .order("end_date", { ascending: false })
    .order("vote_count", { referencedTable: "top", ascending: false })
    .order("created_at", { referencedTable: "top", ascending: true })
    .limit(1, { referencedTable: "top" });
  if (error) throw error;

  return (data ?? []).map((row) => {
    const { top, entry_count, ...contest } = row as unknown as ContestRow & {
      top: EntryRow[];
      entry_count: { count: number }[];
    };
    return {
      ...toContest(contest),
      winner: top[0] ? toEntry(top[0]) : null,
      entryCount: entry_count[0]?.count ?? 0,
    };
  });
}

// ── Entries ─────────────────────────────────────────────────────────────────

/** Approved entries in a contest, in the admin-set display order. */
export async function getContestEntries(contestId: string): Promise<Entry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(`id, contest_id, title, description, public_path, vote_count, ${SUBMITTER}`)
    .eq("contest_id", contestId)
    .eq("status", "approved")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return compact((data ?? []).map((row) => toEntry(row as unknown as EntryRow)));
}

export interface EntryDetail extends Entry {
  contest: Contest;
}

export const getEntry = cache(async (entryId: string): Promise<EntryDetail | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(`id, contest_id, title, description, public_path, vote_count, ${SUBMITTER}, contest:contests(${CONTEST_COLUMNS})`)
    .eq("id", entryId)
    .eq("status", "approved")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { contest, ...rest } = data as unknown as EntryRow & { contest: ContestRow | null };
  const entry = toEntry(rest);
  if (!entry || !contest) return null;
  return { ...entry, contest: toContest(contest) };
});

export interface LeaderboardEntry extends Entry {
  contestNumber: number;
  contestTitle: string;
}

/** All-time most-voted approved entries across every published contest. */
export async function getLeaderboard(limit = 20): Promise<LeaderboardEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(`id, contest_id, title, description, public_path, vote_count, ${SUBMITTER}, contest:contests!inner(contest_number, title)`)
    .eq("status", "approved")
    .gt("vote_count", 0)
    .order("vote_count", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw error;

  return compact(
    (data ?? []).map((row) => {
      const { contest, ...rest } = row as unknown as EntryRow & {
        contest: { contest_number: number; title: string };
      };
      const entry = toEntry(rest);
      return entry ? { ...entry, contestNumber: contest.contest_number, contestTitle: contest.title } : null;
    }),
  );
}

// ── The viewer's own activity ───────────────────────────────────────────────

/** The entry the signed-in viewer voted for in this contest, if any. RLS limits votes to the owner. */
export async function getViewerVote(contestId: string, viewerId: string | null): Promise<string | null> {
  if (!viewerId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("votes")
    .select("entry_id")
    .eq("contest_id", contestId)
    .eq("user_id", viewerId)
    .maybeSingle();
  if (error) throw error;
  return data?.entry_id ?? null;
}

export interface OwnSubmission {
  id: string;
  title: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  createdAt: string;
}

/** The viewer's own entries in one contest, any status. */
export async function getOwnSubmissions(contestId: string, viewerId: string): Promise<OwnSubmission[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select("id, title, status, rejection_reason, created_at")
    .eq("contest_id", contestId)
    .eq("submitted_by", viewerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status as OwnSubmission["status"],
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
  }));
}
