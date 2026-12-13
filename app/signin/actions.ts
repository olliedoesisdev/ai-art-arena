"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { postAuthDestination } from "@/lib/auth/viewer";
import { emailSchema, signInSchema, signUpSchema } from "@/lib/validators/auth";
import { SITE_URL } from "@/lib/site";
import { logger } from "@/lib/logger";

export interface AuthFormState {
  error?: string;
  message?: string;
}

/*
 * Notes that apply to every action here:
 * - Supabase Auth applies its own per-IP rate limits to these endpoints.
 * - Messages for sign-up, magic link and reset are identical whether or not
 *   the email exists, so the form cannot be used to enumerate accounts.
 * - Redirect targets are checked by safeNextPath here AND against the
 *   project's redirect allow-list by Supabase.
 */

async function origin(): Promise<string> {
  // Server actions always carry Origin (Next.js checks it against Host for CSRF).
  return (await headers()).get("origin") ?? SITE_URL;
}

function callbackUrl(base: string, next: string) {
  return `${base}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signInWithPassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details" };

  const next = safeNextPath(formData.get("next")?.toString());
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Confirm your email first. Check your inbox for the link." };
    }
    return { error: "Invalid email or password" };
  }

  redirect(await postAuthDestination(next));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your details" };

  const next = safeNextPath(formData.get("next")?.toString());
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: callbackUrl(await origin(), next) },
  });

  if (error) {
    if (error.code === "weak_password") return { error: "That password is too easy to guess. Try a longer one." };
    logger.warn({ code: error.code, status: error.status }, "signUp failed");
    return { error: "Could not create the account right now. Try again in a minute." };
  }

  return { message: "Check your email for a link to confirm your account." };
}

export async function sendMagicLink(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { error: "Enter a valid email address" };

  const next = safeNextPath(formData.get("next")?.toString());
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { emailRedirectTo: callbackUrl(await origin(), next), shouldCreateUser: true },
  });

  if (error) {
    logger.warn({ code: error.code, status: error.status }, "magic link failed");
    if (error.status === 429) return { error: "Too many requests. Wait a minute and try again." };
  }
  return { message: "If that address can sign in, a link is on its way. Check your inbox." };
}

export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { error: "Enter a valid email address" };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: callbackUrl(await origin(), "/account/password"),
  });

  if (error) {
    logger.warn({ code: error.code, status: error.status }, "password reset request failed");
    if (error.status === 429) return { error: "Too many requests. Wait a minute and try again." };
  }
  return { message: "If that address has an account, a reset link is on its way." };
}

export async function signInWithGitHub(formData: FormData): Promise<void> {
  const next = safeNextPath(formData.get("next")?.toString());
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: callbackUrl(await origin(), next) },
  });

  if (error || !data.url) {
    logger.warn({ code: error?.code, status: error?.status }, "GitHub OAuth start failed");
    redirect("/signin?error=oauth");
  }
  redirect(data.url);
}
