// app/api/v1/admin/submissions/[id]/approve/route.ts
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { adminRateLimit } from "@/lib/ratelimit";
import { logger, generateRequestId, jsonResponse } from "@/lib/logger";
import { revalidatePath } from "next/cache";
import { getClientIP, hashIP } from "@/lib/utils";
import { sendSubmissionApproved } from "@/lib/email";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id: submissionId } = await params;
  const requestId = generateRequestId();
  const log = logger.child({ requestId, route: "POST /api/v1/admin/submissions/[id]/approve", submissionId });

  log.info("approve request received");

  // 1. Auth + admin role check
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    log.warn("unauthorized approve attempt");
    return jsonResponse(requestId,{ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Rate limit
  const ip = getClientIP(req);
  const ipHash = hashIP(ip);
  const { success: rateLimitOk } = await adminRateLimit.limit(ipHash);
  if (!rateLimitOk) {
    return jsonResponse(requestId,{ error: "Rate limit exceeded" }, { status: 429 });
  }

  const supabase = createAdminClient();

  // 3. Fetch submission row + contest info
  const { data: submission, error: fetchError } = await supabase
    .from("submissions")
    .select("id, contest_id, user_id, image_url, title, description, status, contests(contest_number, contest_type, theme)")
    .eq("id", submissionId)
    .single();

  if (fetchError || !submission) {
    log.warn("submission not found");
    return jsonResponse(requestId,{ error: "Submission not found" }, { status: 404 });
  }

  if (submission.status !== "pending") {
    return jsonResponse(requestId,{ error: `Submission is already ${submission.status}` }, { status: 400 });
  }

  // 4. Download from private bucket, upload to public artworks bucket
  const destPath = `photo/${submission.contest_id}/${submissionId}.webp`;

  const { data: fileData, error: downloadError } = await supabase.storage
    .from("photo-submissions-private")
    .download(submission.image_url);

  if (downloadError || !fileData) {
    log.error({ downloadError }, "failed to download submission image");
    return jsonResponse(requestId,{ error: "Failed to retrieve image" }, { status: 500 });
  }

  const buffer = Buffer.from(await fileData.arrayBuffer());
  const { error: uploadError } = await supabase.storage
    .from("artworks")
    .upload(destPath, buffer, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });

  if (uploadError) {
    log.error({ uploadError }, "failed to upload to artworks bucket");
    return jsonResponse(requestId,{ error: "Failed to publish image" }, { status: 500 });
  }

  // 5. Get public URL
  const { data: urlData } = supabase.storage.from("artworks").getPublicUrl(destPath);
  const publicImageUrl = urlData.publicUrl;

  // 6. Insert into artworks table
  const { data: artwork, error: artworkError } = await supabase
    .from("artworks")
    .insert({
      contest_id: submission.contest_id,
      image_url: publicImageUrl,
      title: submission.title,
      prompt: submission.description ?? null,
      vote_count: 0,
      submitted_by: submission.user_id,
    })
    .select("id")
    .single();

  if (artworkError || !artwork) {
    log.error({ artworkError }, "failed to insert artwork");
    return jsonResponse(requestId,{ error: "Failed to create artwork" }, { status: 500 });
  }

  // 7. Update submission status
  const { error: updateError } = await supabase
    .from("submissions")
    .update({
      status: "approved",
      public_image_url: publicImageUrl,
      reviewed_at: new Date().toISOString(),
      reviewed_by: session.user.id,
    })
    .eq("id", submissionId);

  if (updateError) {
    log.error({ updateError }, "failed to update submission status");
  }

  // 8. Remove from private bucket (best effort)
  await supabase.storage.from("photo-submissions-private").remove([submission.image_url]);

  // 9. Revalidate contest pages
  const contest = (submission.contests as unknown) as { contest_number: number; contest_type: string; theme: string | null } | null;
  const contestType = contest?.contest_type ?? "photo";
  const contestPath = contestType === "photo" ? "photo" : "ai-art";
  revalidatePath(`/contests/${contestPath}/${submission.contest_id}`);
  revalidatePath(`/admin/contests/${submission.contest_id}/submissions`);

  // 10. Email the submitter (best effort — never block the response)
  const { data: submitter } = await supabase
    .from("users")
    .select("email, name")
    .eq("id", submission.user_id)
    .single();

  if (submitter?.email && contest) {
    sendSubmissionApproved({
      email: submitter.email,
      submitterName: submitter.name,
      submissionTitle: submission.title,
      contestNumber: contest.contest_number,
      contestType: contest.contest_type,
      contestId: submission.contest_id,
      contestTheme: contest.theme,
    }).catch((err) => log.error({ err }, "failed to send approval email"));
  }

  log.info({ submissionId, artworkId: artwork.id }, "submission approved");
  return jsonResponse(requestId,{ success: true, artwork_id: artwork.id }, { status: 200 });
}
