"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth/viewer";
import { profileSchema } from "@/lib/validators";
import { IMAGE_ERROR_MESSAGE, processAvatarImage } from "@/lib/images";
import { rateLimit } from "@/lib/ratelimit";
import { logger, generateRequestId } from "@/lib/logger";
import { paths } from "@/lib/urls";

export interface FormState {
  status: "idle" | "success" | "error";
  message: string | null;
}

const fail = (message: string): FormState => ({ status: "error", message });

function refreshProfile(username: string | null) {
  revalidatePath("/account");
  if (username) revalidatePath(paths.profile(username));
}

/**
 * Update display name, bio, website and visibility. Column grants stop this
 * request from touching anything else on the row, and profiles_update_own
 * RLS limits it to the caller's own row.
 */
export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return fail("Sign in again to save your profile.");

  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    bio: formData.get("bio") ?? "",
    websiteUrl: formData.get("websiteUrl") ?? "",
    isPublic: formData.get("isPublic") === "on",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check your details.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      bio: parsed.data.bio,
      website_url: parsed.data.websiteUrl,
      is_public: parsed.data.isPublic,
    })
    .eq("id", viewer.id);

  if (error) {
    logger.error({ requestId: generateRequestId(), err: error }, "profile update failed");
    return fail("Your profile could not be saved. Try again.");
  }

  refreshProfile(viewer.username);
  return { status: "success", message: "Profile saved." };
}

/**
 * Replace the avatar. Every upload gets a new file name so the year-long image
 * cache never serves a stale picture; the previous file is removed after the
 * profile points at the new one.
 */
export async function uploadAvatar(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return fail("Sign in again to change your avatar.");

  const limit = await rateLimit("upload", viewer.id);
  if (!limit.ok) return fail("Too many uploads. Try again later.");

  const image = await processAvatarImage(formData.get("avatar"));
  if (!image.ok) return fail(IMAGE_ERROR_MESSAGE[image.error]);

  const supabase = await createClient();
  const path = `${viewer.id}/avatar-${Date.now()}.webp`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, image.data, { contentType: image.contentType, upsert: false });
  if (uploadError) {
    logger.error({ err: uploadError }, "avatar upload failed");
    return fail("Your avatar could not be uploaded. Try again.");
  }

  const { error: updateError } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", viewer.id);
  if (updateError) {
    await supabase.storage.from("avatars").remove([path]);
    logger.error({ err: updateError }, "avatar profile update failed");
    return fail("Your avatar could not be saved. Try again.");
  }

  if (viewer.avatarPath && viewer.avatarPath !== path) {
    await supabase.storage.from("avatars").remove([viewer.avatarPath]);
  }

  refreshProfile(viewer.username);
  return { status: "success", message: "Avatar updated." };
}

export async function removeAvatar(): Promise<void> {
  const viewer = await getViewer();
  if (!viewer?.avatarPath) return;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", viewer.id);
  if (!error) await supabase.storage.from("avatars").remove([viewer.avatarPath]);

  refreshProfile(viewer.username);
}
