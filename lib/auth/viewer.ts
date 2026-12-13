import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface Viewer {
  id: string;
  email: string | null;
  /** From app_metadata, which only the service role can write. UI hint only: RLS enforces. */
  isAdmin: boolean;
  username: string | null;
  displayName: string | null;
  avatarPath: string | null;
}

/**
 * The signed-in user for this request, or null. Memoised per request.
 * Uses getClaims(), which verifies the JWT signature, never getSession().
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, avatar_path")
    .eq("id", claims.sub)
    .maybeSingle();

  const appMetadata = (claims.app_metadata ?? {}) as { role?: string };

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    isAdmin: appMetadata.role === "admin",
    username: profile?.username ?? null,
    displayName: profile?.display_name ?? null,
    avatarPath: profile?.avatar_path ?? null,
  };
});

/**
 * Whether the signed-in user has confirmed their email. Asks the Auth server
 * (getUser), because the JWT does not carry email_confirmed_at. Used for
 * friendly messages only: RLS checks auth.users directly via
 * private.is_verified_user().
 */
export async function isEmailVerified(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user?.email_confirmed_at);
}

function signInPath(next: string) {
  return `/signin?next=${encodeURIComponent(next)}`;
}

export async function requireViewer(next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath(next));
  return viewer;
}

/** Signed in AND has picked a username (needed for anything public-facing). */
export async function requireUsername(next: string): Promise<Viewer> {
  const viewer = await requireViewer(next);
  if (!viewer.username) redirect(`/onboarding/username?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireAdmin(next = "/admin"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(signInPath(next));
  if (!viewer.isAdmin) redirect("/");
  return viewer;
}

/** Where to send someone right after they authenticate. */
export async function postAuthDestination(next: string): Promise<string> {
  const viewer = await getViewer();
  if (viewer && !viewer.username) {
    return `/onboarding/username?next=${encodeURIComponent(next)}`;
  }
  return next;
}
