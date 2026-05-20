import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { z } from "zod";

const UsernameSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/, "Only letters, numbers, underscores, and hyphens allowed"),
});

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "POST /api/v1/username received");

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

  const result = UsernameSchema.safeParse(body);
  if (!result.success) {
    return jsonResponse(requestId, { error: result.error.issues[0]?.message ?? "Invalid username" }, { status: 400 });
  }

  const { username } = result.data;
  const supabase = createAdminClient();

  // Check uniqueness (case-insensitive)
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .ilike("username", username)
    .maybeSingle();

  if (existing) {
    return jsonResponse(requestId, { error: "That handle is already taken" }, { status: 409 });
  }

  const { error } = await supabase
    .from("users")
    .update({ username })
    .eq("id", session.user.id);

  if (error) {
    logger.error({ requestId, error }, "username update failed");
    return jsonResponse(requestId, { error: "Failed to save username" }, { status: 500 });
  }

  logger.info({ requestId, userId: session.user.id, username }, "username set");
  return jsonResponse(requestId, { success: true, username }, { status: 200 });
}
