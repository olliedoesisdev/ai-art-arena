"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/lib/supabase/server";
import { getContestByNumber } from "@/lib/data/contests";
import { getViewer, isEmailVerified } from "@/lib/auth/viewer";
import { submissionsOpen } from "@/lib/contests";
import { submissionSchema, withdrawSchema } from "@/lib/validators";
import { IMAGE_ERROR_MESSAGE, processEntryImage } from "@/lib/images";
import { rateLimit } from "@/lib/ratelimit";
import { logger, generateRequestId } from "@/lib/logger";
import { paths } from "@/lib/urls";

export interface SubmitState {
  status: "idle" | "success" | "error";
  message: string | null;
  fieldErrors?: { title?: string; description?: string; image?: string };
}

const error = (message: string, fieldErrors?: SubmitState["fieldErrors"]): SubmitState => ({
  status: "error",
  message,
  fieldErrors,
});

/**
 * Submit an entry: upload the cleaned image to the private `entry-uploads`
 * bucket, then create a pending entry that points at it.
 *
 * Enforced by the database, not here:
 *   - storage policy: only a verified user can write, and only to {their uid}/
 *   - entries_insert RLS: verified, own folder, object exists, window open,
 *     status pending, no public_path
 *   - enforce_entry_limits trigger: per-user and per-contest caps, under a
 *     row lock so parallel submissions cannot both slip under the cap
 */
export async function submitEntry(_prev: SubmitState, formData: FormData): Promise<SubmitState> {
  const requestId = generateRequestId();

  const viewer = await getViewer();
  if (!viewer) return error("Sign in to submit an entry.");
  if (!viewer.username) return error("Pick a username before submitting, so your entry can be credited.");

  const parsed = submissionSchema.safeParse({
    contestNumber: formData.get("contestNumber"),
    title: formData.get("title"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return error("Check the highlighted fields.", { title: flat.title?.[0], description: flat.description?.[0] });
  }
  const { contestNumber, title, description } = parsed.data;

  const contest = await getContestByNumber(contestNumber);
  if (!contest || !submissionsOpen(contest)) return error("Submissions are closed for this contest.");

  if (!(await isEmailVerified())) {
    return error("Confirm your email address before submitting. Check your inbox for the link.");
  }

  const limit = await rateLimit("submission", viewer.id);
  if (!limit.ok) return error("You have submitted a lot recently. Try again in an hour.");

  const image = await processEntryImage(formData.get("image"));
  if (!image.ok) return error(IMAGE_ERROR_MESSAGE[image.error], { image: IMAGE_ERROR_MESSAGE[image.error] });

  const supabase = await createClient();
  const objectPath = `${viewer.id}/${randomUUID()}.webp`;

  const { error: uploadError } = await supabase.storage
    .from("entry-uploads")
    .upload(objectPath, image.data, { contentType: image.contentType, upsert: false });

  if (uploadError) {
    logger.error({ requestId, err: uploadError }, "submission: upload failed");
    return error("The image could not be uploaded. Try again.");
  }

  const { error: insertError } = await supabase.from("entries").insert({
    contest_id: contest.id,
    submitted_by: viewer.id,
    title,
    description,
    original_path: objectPath,
  });

  if (insertError) {
    // The entry was refused, so the uploaded file has nothing pointing at it.
    await supabase.storage.from("entry-uploads").remove([objectPath]);

    if (insertError.message.includes("ENTRY_LIMIT_PER_USER")) {
      return error(
        contest.maxEntriesPerUser === 1
          ? "You have already entered this contest."
          : `You can enter up to ${contest.maxEntriesPerUser} times in this contest.`,
      );
    }
    if (insertError.message.includes("ENTRY_LIMIT_TOTAL")) return error("This contest is full.");
    if (insertError.code === "42501") return error("Submissions are closed for this contest.");

    logger.error({ requestId, err: insertError }, "submission: insert failed");
    Sentry.captureMessage("entry insert failed", { level: "error", extra: { requestId, code: insertError.code } });
    return error("Your entry could not be saved. Try again.");
  }

  logger.info({ requestId, contestNumber }, "submission received");
  revalidatePath(paths.contestSubmit(contestNumber));
  return { status: "success", message: "Entry received. It will appear in the contest once an admin approves it." };
}

/** Withdraw one of your own entries while it is still pending review. */
export async function withdrawEntry(formData: FormData): Promise<void> {
  const parsed = withdrawSchema.safeParse({ entryId: formData.get("entryId") });
  const contestNumber = Number(formData.get("contestNumber"));
  if (!parsed.success) return;

  const supabase = await createClient();
  // RLS (entries_delete) only matches the submitter's own pending rows.
  const { data: deleted } = await supabase
    .from("entries")
    .delete()
    .eq("id", parsed.data.entryId)
    .eq("status", "pending")
    .select("original_path")
    .maybeSingle();

  if (deleted?.original_path) {
    await supabase.storage.from("entry-uploads").remove([deleted.original_path]);
  }
  if (Number.isInteger(contestNumber) && contestNumber > 0) {
    revalidatePath(paths.contestSubmit(contestNumber));
  }
}
