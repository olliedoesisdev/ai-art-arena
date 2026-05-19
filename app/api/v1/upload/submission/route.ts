import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { submissionRateLimit } from "@/lib/ratelimit";
import { getClientIP, hashIP } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();
  logger.info({ requestId }, "POST /api/v1/upload/submission received");

  const ipHash = hashIP(getClientIP(request) ?? "unknown");
  const { success: rateLimitOk } = await submissionRateLimit.limit(`submission:${ipHash}`);
  if (!rateLimitOk) {
    return jsonResponse(requestId, { error: "Too many uploads. Please try again later." }, { status: 429 });
  }

  // Allow unauthenticated uploads during the application flow (artist applicants may not have accounts yet)
  const session = await auth();
  const userId = session?.user?.id ?? null;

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

  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    return jsonResponse(requestId, { error: "Only JPEG, PNG, or WebP images are allowed." }, { status: 400 });
  }
  if (file.size > 10 * 1024 * 1024) {
    return jsonResponse(requestId, { error: "Image must be under 10MB." }, { status: 400 });
  }

  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const prefix = userId ?? "anon";
  const filename = `${prefix}/${crypto.randomUUID()}.${ext}`;
  const path = `submissions/${filename}`;

  const supabase = createAdminClient();
  const bytes = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("submissions")
    .upload(path, bytes, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    logger.error({ requestId, uploadError }, "submission upload failed");
    return jsonResponse(requestId, { error: "Failed to upload image" }, { status: 500 });
  }

  const { data: { publicUrl } } = supabase.storage.from("submissions").getPublicUrl(path);

  logger.info({ requestId, path }, "submission image uploaded");
  return jsonResponse(requestId, { url: publicUrl, path });
}
