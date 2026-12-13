"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/lib/supabase/server";
import { voteSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/ratelimit";
import { logger, generateRequestId } from "@/lib/logger";
import { toPhase } from "@/lib/contests";

export type VoteErrorCode =
  | "INVALID_INPUT"
  | "SIGNED_OUT"
  | "RATE_LIMITED"
  | "ENTRY_NOT_FOUND"
  | "CONTEST_NOT_ACTIVE"
  | "ALREADY_VOTED"
  | "EMAIL_NOT_VERIFIED"
  | "UNKNOWN";

export type VoteResult =
  | { ok: true; voteCount: number }
  | { ok: false; code: VoteErrorCode; message: string };

const MESSAGES: Record<VoteErrorCode, string> = {
  INVALID_INPUT: "That entry could not be found.",
  SIGNED_OUT: "Sign in to vote.",
  RATE_LIMITED: "Too many attempts. Try again in a minute.",
  ENTRY_NOT_FOUND: "That entry could not be found.",
  CONTEST_NOT_ACTIVE: "Voting is not open for this contest.",
  ALREADY_VOTED: "You have already voted in this contest.",
  EMAIL_NOT_VERIFIED: "Confirm your email address to vote. Check your inbox for the link.",
  UNKNOWN: "Your vote could not be saved. Try again.",
};

function fail(code: VoteErrorCode): VoteResult {
  return { ok: false, code, message: MESSAGES[code] };
}

/**
 * Cast the viewer's one vote in a contest.
 *
 * The database is the enforcement layer; this action only translates its
 * answers into messages:
 *   - votes_insert RLS: caller is the voter, email verified, entry approved,
 *     contest inside its voting window
 *   - votes_one_per_contest unique constraint: one vote per user per contest
 *   - column grants: user_id comes from auth.uid(), vote_count is trigger-only
 */
export async function castVote(input: { entryId: string }): Promise<VoteResult> {
  const requestId = generateRequestId();
  const started = Date.now();

  const parsed = voteSchema.safeParse(input);
  if (!parsed.success) return fail("INVALID_INPUT");
  const { entryId } = parsed.data;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return fail("SIGNED_OUT");

  const limit = await rateLimit("vote", userId);
  if (!limit.ok) return fail("RATE_LIMITED");

  // Read through RLS: only approved entries in published contests come back.
  const { data: entry, error: lookupError } = await supabase
    .from("entries")
    .select("id, contest_id, contest:contests!inner(contest_phase)")
    .eq("id", entryId)
    .eq("status", "approved")
    .maybeSingle();

  if (lookupError) {
    logger.error({ requestId, err: lookupError }, "vote: entry lookup failed");
    return fail("UNKNOWN");
  }
  if (!entry) return fail("ENTRY_NOT_FOUND");

  const contest = entry.contest as unknown as { contest_phase: string | null };
  if (toPhase(contest.contest_phase) !== "active") return fail("CONTEST_NOT_ACTIVE");

  const { error: insertError } = await supabase
    .from("votes")
    .insert({ contest_id: entry.contest_id, entry_id: entry.id });

  if (insertError) {
    // 23505: unique (user_id, contest_id). 42501: RLS denied; the entry and
    // window were checked above, so the remaining condition is verification.
    if (insertError.code === "23505") return fail("ALREADY_VOTED");
    if (insertError.code === "42501") return fail("EMAIL_NOT_VERIFIED");

    logger.error({ requestId, err: insertError, entryId }, "vote: insert failed");
    Sentry.captureMessage("vote insert failed", {
      level: "error",
      extra: { requestId, code: insertError.code, entryId },
    });
    return fail("UNKNOWN");
  }

  const { data: updated } = await supabase
    .from("entries")
    .select("vote_count")
    .eq("id", entry.id)
    .maybeSingle();

  logger.info({ requestId, ms: Date.now() - started, entryId }, "vote accepted");
  return { ok: true, voteCount: updated?.vote_count ?? 0 };
}
