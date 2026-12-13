"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth/viewer";
import { safeNextPath } from "@/lib/auth/redirect";
import { usernameSchema } from "@/lib/validators/auth";
import { logger } from "@/lib/logger";

export interface UsernameFormState {
  error?: string;
}

export async function setUsername(_prev: UsernameFormState, formData: FormData): Promise<UsernameFormState> {
  const viewer = await getViewer();
  if (!viewer) redirect("/signin?next=/onboarding/username");

  const parsed = usernameSchema.safeParse(formData.get("username"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  // Runs as the user: the column grant allows `username`, RLS limits it to
  // their own row, and a trigger rejects changes once a username is set.
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ username: parsed.data })
    .eq("id", viewer.id);

  if (error) {
    if (error.code === "23505") return { error: "That handle is taken. Try another." };
    if (error.message.includes("USERNAME_IMMUTABLE")) return { error: "Your handle is already set." };
    logger.error({ code: error.code }, "setUsername failed");
    return { error: "Could not save your handle. Try again." };
  }

  redirect(safeNextPath(formData.get("next")?.toString()));
}
