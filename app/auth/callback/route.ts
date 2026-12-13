import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { postAuthDestination } from "@/lib/auth/viewer";
import { logger } from "@/lib/logger";

/**
 * PKCE landing route for GitHub OAuth, magic links, signup confirmation and
 * password recovery (Supabase's default email templates send `?code=`).
 * The code can only be exchanged in the browser that started the flow,
 * because the PKCE verifier lives in that browser's cookie.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(await postAuthDestination(next), origin));
    }
    logger.warn({ code: error.code, status: error.status }, "auth callback: code exchange failed");
  }

  return NextResponse.redirect(new URL("/signin?error=link", origin));
}
