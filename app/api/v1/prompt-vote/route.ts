import { createClient, createPublicClient } from "@/lib/supabase/server";
import { PromptVoteSchema } from "@/lib/validators";
import { promptVoteRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";
import { auth } from "@/auth";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { revalidatePath } from "next/cache";

export async function POST(request: Request) {
  const requestId = generateRequestId();
  const start = Date.now();
  logger.info({ requestId, path: "/api/v1/prompt-vote" }, "prompt-vote request received");

  try {
    // 1. Parse body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse(requestId, { error: "Invalid JSON" }, { status: 400 });
    }

    // 2. Zod validate
    const result = PromptVoteSchema.safeParse(body);
    if (!result.success) {
      logger.warn({ requestId, issues: result.error.issues }, "prompt-vote validation failed");
      return jsonResponse(requestId, { error: "Invalid input", details: result.error.issues }, { status: 400 });
    }
    const { artwork_id } = result.data;

    // 3. Resolve identity
    let userId: string | null = null;
    try {
      const session = await auth();
      userId = session?.user?.id ?? null;
    } catch {
      // stay anonymous
    }

    // 4. Hash IP
    const clientIP = getClientIP(request);
    if (!clientIP) {
      logger.warn({ requestId }, "prompt-vote rejected: no IP headers");
      return jsonResponse(requestId, { error: "Unable to verify request origin" }, { status: 400 });
    }
    const ipHash = hashIP(clientIP);

    // 5. Rate limit — keyed by IP hash, 50 per 24h window
    let allowed: boolean;
    try {
      const rl = await promptVoteRateLimit.limit(ipHash);
      allowed = rl.success;
    } catch (rlError) {
      logger.error({ requestId, rlError }, "prompt-vote rate limit check failed");
      return jsonResponse(requestId, { error: "Internal server error" }, { status: 500 });
    }

    if (!allowed) {
      logger.warn({ requestId, ipHash }, "prompt-vote rate limited");
      return jsonResponse(requestId, { error: "Too many prompt votes — try again later" }, { status: 429 });
    }

    // 6. Verify artwork exists (surfaces ARTWORK_NOT_FOUND before RPC round-trip)
    const publicClient = createPublicClient();
    const { data: artworkRow } = await publicClient
      .from("artworks")
      .select("contest_id")
      .eq("id", artwork_id)
      .single();

    if (!artworkRow) {
      return jsonResponse(requestId, { error: "Artwork not found" }, { status: 404 });
    }

    // 7. Atomic RPC — dedup + increment in one transaction
    const supabase = await createClient();
    const { data, error } = await supabase
      .rpc("submit_prompt_vote", {
        p_artwork_id: artwork_id,
        p_user_id: userId,
        p_ip_hash: ipHash,
      })
      .single();

    if (error) {
      logger.error({ requestId, error }, "submit_prompt_vote RPC error");
      return jsonResponse(requestId, { error: "Internal server error" }, { status: 500 });
    }

    const row = data as {
      success: boolean;
      error_code: string | null;
      prompt_score: number;
      contest_id: string | null;
    };

    if (!row.success) {
      const map: Record<string, { status: number; error: string }> = {
        ARTWORK_NOT_FOUND:    { status: 404, error: "Artwork not found" },
        CONTEST_NOT_ACTIVE:   { status: 400, error: "Contest is not active" },
        ALREADY_PROMPT_VOTED: { status: 409, error: "Already rated this prompt" },
      };
      const mapped = map[row.error_code ?? ""] ?? { status: 500, error: "Internal server error" };
      logger.warn({ requestId, error_code: row.error_code }, "prompt-vote rejected by RPC");
      return jsonResponse(requestId, { error: mapped.error }, { status: mapped.status });
    }

    // 8. Revalidate contest pages
    if (row.contest_id) {
      revalidatePath(`/contests/ai-art/${row.contest_id}`);
      revalidatePath(`/contests/photo/${row.contest_id}`);
    }
    revalidatePath(`/`);

    const ms = Date.now() - start;
    logger.info({ requestId, ms, prompt_score: row.prompt_score }, "prompt-vote accepted");
    return jsonResponse(requestId, { success: true, prompt_score: row.prompt_score });
  } catch (error) {
    const ms = Date.now() - start;
    logger.error({ requestId, ms, error }, "prompt-vote unhandled error");
    return jsonResponse(requestId, { error: "Internal server error" }, { status: 500 });
  }
}
