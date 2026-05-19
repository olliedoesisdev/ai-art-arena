import { NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { authRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";
import { CreateCommentSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "POST /api/v1/comments received");

  const ip = getClientIP(request) ?? "unknown";
  const ipHash = hashIP(ip);

  const { success: rateLimitOk } = await authRateLimit.limit(`comment:${ipHash}`);
  if (!rateLimitOk) {
    return jsonResponse(requestId, { error: "Too many comment submissions. Please slow down." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(requestId, { error: "Invalid JSON" }, { status: 400 });
  }

  const result = CreateCommentSchema.safeParse(body);
  if (!result.success) {
    return jsonResponse(requestId, { error: "Invalid input", details: result.error.issues }, { status: 400 });
  }

  const { artwork_id, name, email, body: commentBody } = result.data;

  const supabase = createPublicClient();

  // Verify the artwork exists and belongs to an active or archived contest
  const { data: artwork, error: artworkError } = await supabase
    .from("artworks")
    .select("id, contest_id, contests(status)")
    .eq("id", artwork_id)
    .maybeSingle();

  if (artworkError || !artwork) {
    return jsonResponse(requestId, { error: "Artwork not found" }, { status: 404 });
  }

  const contestStatus = Array.isArray(artwork.contests)
    ? artwork.contests[0]?.status
    : (artwork.contests as { status: string } | null)?.status;

  if (!contestStatus || contestStatus === "upcoming") {
    return jsonResponse(requestId, { error: "Comments are not open for this contest yet" }, { status: 400 });
  }

  const { error: insertError } = await supabase.from("comments").insert({
    artwork_id,
    author_name: name,
    author_email: email || null,
    body: commentBody,
    ip_hash: ipHash,
    is_approved: false,
    is_admin_reply: false,
  });

  if (insertError) {
    logger.error({ requestId, error: insertError }, "comment insert failed");
    return jsonResponse(requestId, { error: "Failed to submit comment" }, { status: 500 });
  }

  logger.info({ requestId }, "POST /api/v1/comments 201");
  return jsonResponse(requestId, { success: true }, { status: 201 });
}
