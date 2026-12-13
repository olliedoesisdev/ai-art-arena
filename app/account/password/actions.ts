"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth/viewer";
import { passwordSchema } from "@/lib/validators/auth";
import { logger } from "@/lib/logger";

export interface PasswordFormState {
  error?: string;
}

export async function updatePassword(_prev: PasswordFormState, formData: FormData): Promise<PasswordFormState> {
  if (!(await getViewer())) redirect("/signin?next=/account/password");

  const parsed = passwordSchema.safeParse(formData.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });

  if (error) {
    if (error.code === "same_password") return { error: "Choose a password you have not used before." };
    if (error.code === "weak_password") return { error: "That password is too easy to guess. Try a longer one." };
    if (error.code === "reauthentication_needed") {
      return { error: "For security, request a fresh reset link and try again." };
    }
    logger.warn({ code: error.code, status: error.status }, "updatePassword failed");
    return { error: "Could not update your password. Try again." };
  }

  redirect("/");
}
