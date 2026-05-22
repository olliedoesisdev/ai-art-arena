/**
 * POST /api/v1/admin/test/reset-votes
 *
 * Admin-only endpoint to delete all votes for a contest and reset artwork
 * vote_counts to zero. Used for testing vote enforcement locally.
 *
 * Never call this on a live contest with real votes.
 *
 * Body: { contest_id: string }
 */
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { z } from "zod";

const Schema = z.object({
  contest_id: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();

  // Admin only
  const session = await auth();
  if (!session?.user?.id || (session.user as { role?: string }).role !== "admin") {
    return jsonResponse(requestId, { error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(requestId, { error: "Invalid JSON" }, { status: 400 });
  }

  const result = Schema.safeParse(body);
  if (!result.success) {
    return jsonResponse(requestId, { error: "Invalid input" }, { status: 400 });
  }

  const { contest_id } = result.data;
  const supabase = createAdminClient();

  // Delete all votes for this contest
  const { error: deleteError } = await supabase
    .from("votes")
    .delete()
    .eq("contest_id", contest_id);

  if (deleteError) {
    logger.error({ requestId, deleteError }, "reset-votes: delete failed");
    return jsonResponse(requestId, { error: "Failed to delete votes" }, { status: 500 });
  }

  // Reset vote_count on all artworks in this contest
  const { error: resetError } = await supabase
    .from("artworks")
    .update({ vote_count: 0 })
    .eq("contest_id", contest_id);

  if (resetError) {
    logger.error({ requestId, resetError }, "reset-votes: artwork reset failed");
    return jsonResponse(requestId, { error: "Votes deleted but artwork counts not reset" }, { status: 500 });
  }

  logger.info({ requestId, contest_id }, "reset-votes: complete");
  return jsonResponse(requestId, { success: true, message: `All votes for contest ${contest_id} have been reset.` });
}
