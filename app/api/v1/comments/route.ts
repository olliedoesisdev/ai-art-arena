import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createPublicClient, createAdminClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { authRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";
import { z } from "zod";

const CreateCommentSchema = z.object({
  artwork_id: z.string().uuid(),
  body: z.string().min(5).max(500),
});

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "POST /api/v1/comments received");

  const session = await auth();
  if (!session?.user?.id) {
    return jsonResponse(requestId, { error: "Sign in to leave a comment" }, { status: 401 });
  }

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

  const { artwork_id, body: commentBody } = result.data;

  // Fetch user's username/display_name for author_name
  const supabaseAdmin = createAdminClient();
  const { data: userData } = await supabaseAdmin
    .from("users")
    .select("username, display_name")
    .eq("id", session.user.id)
    .single();

  const authorName = userData?.display_name || userData?.username || "Anonymous";

  const supabase = createPublicClient();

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

  const { error: insertError } = await supabaseAdmin.from("comments").insert({
    artwork_id,
    user_id: session.user.id,
    author_name: authorName,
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
