import { NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { authRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";
import { z } from "zod";

const ReactSchema = z.object({
  emoji: z.enum(["like", "love", "laugh", "wow"]),
});

type Emoji = "like" | "love" | "laugh" | "wow";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "POST /api/v1/comments/[id]/react received");

  const { id: commentId } = await params;

  const ip = getClientIP(request) ?? "unknown";
  const ipHash = hashIP(ip);

  const { success: rateLimitOk } = await authRateLimit.limit(`react:${ipHash}`);
  if (!rateLimitOk) {
    return jsonResponse(requestId, { error: "Too many reactions. Please slow down." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(requestId, { error: "Invalid JSON" }, { status: 400 });
  }

  const result = ReactSchema.safeParse(body);
  if (!result.success) {
    return jsonResponse(requestId, { error: "Invalid input", details: result.error.issues }, { status: 400 });
  }

  const { emoji } = result.data;
  const supabase = createPublicClient();

  // Verify comment exists
  const { data: comment } = await supabase
    .from("comments")
    .select("id")
    .eq("id", commentId)
    .eq("is_approved", true)
    .maybeSingle();

  if (!comment) {
    return jsonResponse(requestId, { error: "Comment not found" }, { status: 404 });
  }

  // Check if this IP already reacted with this emoji
  const { data: existing } = await supabase
    .from("comment_reactions")
    .select("id")
    .eq("comment_id", commentId)
    .eq("emoji", emoji)
    .eq("ip_hash", ipHash)
    .maybeSingle();

  let reacted: boolean;
  if (existing) {
    // Toggle off
    await supabase
      .from("comment_reactions")
      .delete()
      .eq("id", existing.id);
    reacted = false;
  } else {
    // Toggle on
    await supabase
      .from("comment_reactions")
      .insert({ comment_id: commentId, emoji, ip_hash: ipHash });
    reacted = true;
  }

  // Fetch updated counts for all emojis
  const { data: allReactions } = await supabase
    .from("comment_reactions")
    .select("emoji")
    .eq("comment_id", commentId);

  const counts: Record<Emoji, number> = { like: 0, love: 0, laugh: 0, wow: 0 };
  for (const row of allReactions ?? []) {
    const e = row.emoji as Emoji;
    if (e in counts) counts[e]++;
  }

  logger.info({ requestId, reacted }, "POST /api/v1/comments/[id]/react 200");
  return jsonResponse(requestId, { reacted, counts });
}
