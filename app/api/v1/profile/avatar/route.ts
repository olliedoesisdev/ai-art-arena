import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { authRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "POST /api/v1/profile/avatar received");

  const ipHash = hashIP(getClientIP(request) ?? "unknown");
  const { success: rateLimitOk } = await authRateLimit.limit(`avatar:${ipHash}`);
  if (!rateLimitOk) {
    return jsonResponse(requestId, { error: "Too many requests" }, { status: 429 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return jsonResponse(requestId, { error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse(requestId, { error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return jsonResponse(requestId, { error: "No file provided" }, { status: 400 });
  }

  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!allowed.includes(file.type)) {
    return jsonResponse(requestId, { error: "Only JPEG, PNG, WebP, or GIF images are accepted." }, { status: 400 });
  }
  if (file.size > 3 * 1024 * 1024) {
    return jsonResponse(requestId, { error: "Profile picture must be under 3MB." }, { status: 400 });
  }

  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const filename = `${session.user.id}/${crypto.randomUUID()}.${ext}`;
  const path = `avatars/${filename}`;

  const supabase = createAdminClient();
  const bytes = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, bytes, {
      contentType: file.type,
      cacheControl: "86400",
      upsert: true,
    });

  if (uploadError) {
    logger.error({ requestId, uploadError }, "avatar upload failed");
    return jsonResponse(requestId, { error: "Failed to upload image" }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(path);

  const { error: updateError } = await supabase
    .from("users")
    .update({ avatar_url: publicUrl })
    .eq("id", session.user.id);

  if (updateError) {
    logger.error({ requestId, updateError }, "avatar url update failed");
    return jsonResponse(requestId, { error: "Failed to save avatar" }, { status: 500 });
  }

  logger.info({ requestId }, "POST /api/v1/profile/avatar 200");
  return jsonResponse(requestId, { avatarUrl: publicUrl });
}

export async function DELETE(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "DELETE /api/v1/profile/avatar received");

  const ipHash = hashIP(getClientIP(request) ?? "unknown");
  const { success: rateLimitOk } = await authRateLimit.limit(`avatar:${ipHash}`);
  if (!rateLimitOk) {
    return jsonResponse(requestId, { error: "Too many requests" }, { status: 429 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    return jsonResponse(requestId, { error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

  // Clear the avatar_url in the DB — storage cleanup is best-effort
  const { error } = await supabase
    .from("users")
    .update({ avatar_url: null })
    .eq("id", session.user.id);

  if (error) {
    logger.error({ requestId, error }, "avatar remove failed");
    return jsonResponse(requestId, { error: "Failed to remove avatar" }, { status: 500 });
  }

  logger.info({ requestId }, "DELETE /api/v1/profile/avatar 200");
  return jsonResponse(requestId, { success: true });
}
