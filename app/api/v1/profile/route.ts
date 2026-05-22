import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { authRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";
import { z } from "zod";

const UpdateProfileSchema = z.object({
  display_name: z.string().min(1).max(50).optional(),
  bio: z.string().max(300).optional(),
  website_url: z.union([z.string().url(), z.literal("")]).optional(),
  is_public: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "PATCH /api/v1/profile received");

  const ipHash = hashIP(getClientIP(request) ?? "unknown");
  const { success: rateLimitOk } = await authRateLimit.limit(`profile:${ipHash}`);
  if (!rateLimitOk) {
    return jsonResponse(requestId, { error: "Too many requests" }, { status: 429 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return jsonResponse(requestId, { error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(requestId, { error: "Invalid JSON" }, { status: 400 });
  }

  const result = UpdateProfileSchema.safeParse(body);
  if (!result.success) {
    return jsonResponse(requestId, { error: "Invalid input", details: result.error.issues }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (result.data.display_name !== undefined) patch.display_name = result.data.display_name;
  if (result.data.bio !== undefined) patch.bio = result.data.bio || null;
  if (result.data.website_url !== undefined) patch.website_url = result.data.website_url || null;
  if (result.data.is_public !== undefined) patch.is_public = result.data.is_public;

  if (Object.keys(patch).length === 0) {
    return jsonResponse(requestId, { error: "No fields to update" }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("users")
    .update(patch)
    .eq("id", session.user.id);

  if (error) {
    logger.error({ requestId, error }, "profile update failed");
    return jsonResponse(requestId, { error: "Failed to update profile" }, { status: 500 });
  }

  logger.info({ requestId }, "PATCH /api/v1/profile 200");
  return jsonResponse(requestId, { success: true });
}
