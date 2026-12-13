import { createClient } from "@/lib/supabase/server";
import { publicObjectUrl } from "@/lib/storage";
import { toContestType, toPhase, type ContestPhase, type ContestType } from "@/lib/contests";

/*
 * Admin reads. These run with the admin's own session: the admin-only RLS
 * branches (private.is_admin(), from app_metadata) are what reveal drafts and
 * pending work. There is no service-role key in this app.
 */

const PREVIEW_TTL_SECONDS = 10 * 60;

export interface AdminContestRow {
  id: string;
  contestNumber: number;
  title: string;
  type: ContestType;
  phase: ContestPhase;
  startDate: string;
  endDate: string;
  approvedCount: number;
  pendingCount: number;
}

export async function listContestsForAdmin(): Promise<AdminContestRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contests")
    .select("id, contest_number, title, contest_type, start_date, end_date, contest_phase, approved:entries(count), pending:entries(count)")
    .eq("approved.status", "approved")
    .eq("pending.status", "pending")
    .order("contest_number", { ascending: false });
  if (error) throw error;

  return (data ?? []).map((row) => {
    const counts = row as unknown as { approved: { count: number }[]; pending: { count: number }[] };
    return {
      id: row.id,
      contestNumber: row.contest_number,
      title: row.title,
      type: toContestType(row.contest_type),
      phase: toPhase(row.contest_phase),
      startDate: row.start_date,
      endDate: row.end_date,
      approvedCount: counts.approved[0]?.count ?? 0,
      pendingCount: counts.pending[0]?.count ?? 0,
    };
  });
}

export interface AdminEntry {
  id: string;
  title: string;
  description: string | null;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  voteCount: number;
  /** Public URL when approved, otherwise a short-lived signed URL into the private bucket. */
  previewUrl: string | null;
  submitterUsername: string | null;
  contestNumber: number;
  createdAt: string;
}

interface AdminEntryRow {
  id: string;
  title: string;
  description: string | null;
  status: string;
  rejection_reason: string | null;
  vote_count: number;
  original_path: string | null;
  public_path: string | null;
  created_at: string;
  submitter: { username: string | null } | null;
  contest: { contest_number: number } | null;
}

const ENTRY_COLUMNS =
  "id, title, description, status, rejection_reason, vote_count, original_path, public_path, created_at, submitter:profiles!entries_submitted_by_fkey(username), contest:contests!inner(contest_number)";

async function withPreviews(rows: AdminEntryRow[]): Promise<AdminEntry[]> {
  const supabase = await createClient();
  const privatePaths = rows.filter((r) => !r.public_path && r.original_path).map((r) => r.original_path as string);

  const signed = new Map<string, string>();
  if (privatePaths.length > 0) {
    const { data } = await supabase.storage.from("entry-uploads").createSignedUrls(privatePaths, PREVIEW_TTL_SECONDS);
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as AdminEntry["status"],
    rejectionReason: row.rejection_reason,
    voteCount: row.vote_count,
    previewUrl: row.public_path
      ? publicObjectUrl("entries", row.public_path)
      : row.original_path
        ? (signed.get(row.original_path) ?? null)
        : null,
    submitterUsername: row.submitter?.username ?? null,
    contestNumber: row.contest?.contest_number ?? 0,
    createdAt: row.created_at,
  }));
}

/** Everything waiting for review, oldest first. */
export async function listPendingEntries(): Promise<AdminEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(ENTRY_COLUMNS)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) throw error;
  return withPreviews((data ?? []) as unknown as AdminEntryRow[]);
}

/** Every entry in one contest, any status. */
export async function listEntriesForAdmin(contestId: string): Promise<AdminEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(ENTRY_COLUMNS)
    .eq("contest_id", contestId)
    .order("status", { ascending: true })
    .order("vote_count", { ascending: false })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return withPreviews((data ?? []) as unknown as AdminEntryRow[]);
}
