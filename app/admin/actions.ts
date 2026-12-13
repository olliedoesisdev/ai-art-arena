"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth/viewer";
import { adminEntrySchema, contestSchema, deleteEntrySchema, reviewSchema, type ContestInput } from "@/lib/validators";
import { IMAGE_ERROR_MESSAGE, processEntryImage } from "@/lib/images";
import { rateLimit } from "@/lib/ratelimit";
import { logger, generateRequestId } from "@/lib/logger";
import { paths } from "@/lib/urls";

/*
 * Admin mutations. The admin check below is for clear errors and early exit;
 * the real gate is RLS, which only lets app_metadata.role = 'admin' write
 * contests, review entries or write to the public `entries` bucket. A forged
 * request from a non-admin session is refused by Postgres.
 */

export interface AdminFormState {
  status: "idle" | "success" | "error";
  message: string | null;
  fieldErrors?: Record<string, string>;
}

const fail = (message: string, fieldErrors?: Record<string, string>): AdminFormState => ({
  status: "error",
  message,
  fieldErrors,
});

async function adminClient() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return null;
  const limit = await rateLimit("admin", viewer.id);
  if (!limit.ok) return null;
  return { viewer, supabase: await createClient() };
}

function revalidateContest(contestNumber: number) {
  revalidatePath(paths.home());
  revalidatePath(paths.contests());
  revalidatePath(paths.archive());
  revalidatePath(paths.leaderboard());
  revalidatePath(paths.contest(contestNumber));
  revalidatePath(paths.admin());
  revalidatePath(paths.adminContest(contestNumber));
}

// ── Contests ────────────────────────────────────────────────────────────────

function readContestForm(formData: FormData) {
  const text = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value : "";
  };
  return contestSchema.safeParse({
    contestNumber: text("contestNumber"),
    title: text("title"),
    description: text("description"),
    contestType: text("contestType"),
    theme: text("theme"),
    themeDescription: text("themeDescription"),
    submissionsOpenAt: text("submissionsOpenAt") || null,
    startDate: text("startDate"),
    endDate: text("endDate"),
    maxEntriesPerUser: text("maxEntriesPerUser") || "1",
    maxEntries: text("maxEntries") || null,
    published: formData.get("published") === "on",
  });
}

function contestColumns(input: ContestInput) {
  return {
    contest_number: input.contestNumber,
    title: input.title,
    description: input.description,
    contest_type: input.contestType,
    theme: input.theme,
    theme_description: input.themeDescription,
    submissions_open_at: input.submissionsOpenAt,
    start_date: input.startDate,
    end_date: input.endDate,
    max_entries_per_user: input.maxEntriesPerUser,
    max_entries: input.maxEntries,
  };
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

export async function createContest(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const ctx = await adminClient();
  if (!ctx) return fail("Admin access required.");

  const parsed = readContestForm(formData);
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

  const { error } = await ctx.supabase.from("contests").insert({
    ...contestColumns(parsed.data),
    published_at: parsed.data.published ? new Date().toISOString() : null,
  });

  if (error) {
    if (error.code === "23505") return fail("That contest number is taken.", { contestNumber: "Already used" });
    logger.error({ requestId: generateRequestId(), err: error }, "admin: create contest failed");
    return fail("The contest could not be created.");
  }

  revalidateContest(parsed.data.contestNumber);
  redirect(paths.adminContest(parsed.data.contestNumber));
}

export async function updateContest(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const ctx = await adminClient();
  if (!ctx) return fail("Admin access required.");

  const contestId = formData.get("contestId");
  if (typeof contestId !== "string") return fail("Missing contest.");

  const parsed = readContestForm(formData);
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

  const { data: current } = await ctx.supabase
    .from("contests")
    .select("contest_number, published_at")
    .eq("id", contestId)
    .maybeSingle();
  if (!current) return fail("Contest not found.");

  // Keep the original publish time when it stays published.
  const publishedAt = parsed.data.published ? (current.published_at ?? new Date().toISOString()) : null;

  const { error } = await ctx.supabase
    .from("contests")
    .update({ ...contestColumns(parsed.data), published_at: publishedAt })
    .eq("id", contestId);

  if (error) {
    if (error.code === "23505") return fail("That contest number is taken.", { contestNumber: "Already used" });
    logger.error({ requestId: generateRequestId(), err: error }, "admin: update contest failed");
    return fail("The contest could not be saved.");
  }

  revalidateContest(current.contest_number);
  if (current.contest_number !== parsed.data.contestNumber) {
    revalidateContest(parsed.data.contestNumber);
    redirect(paths.adminContest(parsed.data.contestNumber));
  }
  return { status: "success", message: "Contest saved." };
}

/** Only drafts can be deleted: a published contest is part of the public record. */
export async function deleteDraftContest(formData: FormData): Promise<void> {
  const ctx = await adminClient();
  const contestId = formData.get("contestId");
  if (!ctx || typeof contestId !== "string") return;

  const { data: removed } = await ctx.supabase
    .from("contests")
    .delete()
    .eq("id", contestId)
    .is("published_at", null)
    .select("contest_number")
    .maybeSingle();

  if (removed) {
    revalidateContest(removed.contest_number);
    redirect(paths.admin());
  }
}

// ── Entries ─────────────────────────────────────────────────────────────────

/**
 * Approve: copy the cleaned upload from the private bucket into the public
 * one, then flip the status. Reject: record the reason and take down any
 * public copy. reviewed_by / reviewed_at are stamped by a trigger.
 */
export async function reviewEntry(formData: FormData): Promise<void> {
  const ctx = await adminClient();
  if (!ctx) return;

  const parsed = reviewSchema.safeParse({
    entryId: formData.get("entryId"),
    decision: formData.get("decision"),
    reason: formData.get("reason") ?? "",
  });
  if (!parsed.success) return;

  const { supabase } = ctx;
  const { data: entry } = await supabase
    .from("entries")
    .select("id, contest_id, original_path, public_path, contest:contests!inner(contest_number)")
    .eq("id", parsed.data.entryId)
    .maybeSingle();
  if (!entry) return;
  const contestNumber = (entry.contest as unknown as { contest_number: number }).contest_number;

  if (parsed.data.decision === "approve") {
    let publicPath = entry.public_path;
    if (!publicPath) {
      if (!entry.original_path) return;
      publicPath = `${entry.contest_id}/${entry.id}.webp`;
      const { error: copyError } = await supabase.storage
        .from("entry-uploads")
        .copy(entry.original_path, publicPath, { destinationBucket: "entries" });
      if (copyError) {
        logger.error({ err: copyError, entryId: entry.id }, "admin: approve copy failed");
        Sentry.captureMessage("approve copy failed", { level: "error", extra: { entryId: entry.id } });
        return;
      }
    }
    await supabase
      .from("entries")
      .update({ status: "approved", public_path: publicPath, rejection_reason: null })
      .eq("id", entry.id);
  } else {
    const { error } = await supabase
      .from("entries")
      .update({ status: "rejected", rejection_reason: parsed.data.reason, public_path: entry.original_path ? null : entry.public_path })
      .eq("id", entry.id);
    // Admin-curated entries have no private original; keep their only copy.
    if (!error && entry.public_path && entry.original_path) {
      await supabase.storage.from("entries").remove([entry.public_path]);
    }
  }

  revalidateContest(contestNumber);
}

export async function deleteEntry(formData: FormData): Promise<void> {
  const ctx = await adminClient();
  if (!ctx) return;
  const parsed = deleteEntrySchema.safeParse({ entryId: formData.get("entryId") });
  if (!parsed.success) return;

  const { data: removed } = await ctx.supabase
    .from("entries")
    .delete()
    .eq("id", parsed.data.entryId)
    .select("original_path, public_path, contest:contests!inner(contest_number)")
    .maybeSingle();
  if (!removed) return;

  if (removed.original_path) await ctx.supabase.storage.from("entry-uploads").remove([removed.original_path]);
  if (removed.public_path) await ctx.supabase.storage.from("entries").remove([removed.public_path]);
  revalidateContest((removed.contest as unknown as { contest_number: number }).contest_number);
}

/** Add a curated entry (no submitter) straight into the public bucket. */
export async function addCuratedEntry(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const ctx = await adminClient();
  if (!ctx) return fail("Admin access required.");

  const parsed = adminEntrySchema.safeParse({
    contestNumber: formData.get("contestNumber"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return fail("Check the highlighted fields.", fieldErrors(parsed.error.issues));

  const { supabase } = ctx;
  const { data: contest } = await supabase
    .from("contests")
    .select("id")
    .eq("contest_number", parsed.data.contestNumber)
    .maybeSingle();
  if (!contest) return fail("Contest not found.");

  const image = await processEntryImage(formData.get("image"));
  if (!image.ok) return fail(IMAGE_ERROR_MESSAGE[image.error], { image: IMAGE_ERROR_MESSAGE[image.error] });

  const publicPath = `${contest.id}/${randomUUID()}.webp`;
  const { error: uploadError } = await supabase.storage
    .from("entries")
    .upload(publicPath, image.data, { contentType: image.contentType, upsert: false });
  if (uploadError) {
    logger.error({ err: uploadError }, "admin: curated upload failed");
    return fail("The image could not be uploaded.");
  }

  const { error } = await supabase.from("entries").insert({
    contest_id: contest.id,
    title: parsed.data.title,
    description: parsed.data.description,
    status: "approved",
    public_path: publicPath,
  });
  if (error) {
    await supabase.storage.from("entries").remove([publicPath]);
    logger.error({ err: error }, "admin: curated insert failed");
    return fail("The entry could not be saved.");
  }

  revalidateContest(parsed.data.contestNumber);
  return { status: "success", message: `Added "${parsed.data.title}".` };
}
