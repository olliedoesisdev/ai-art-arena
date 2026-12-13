import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { postAuthDestination } from "@/lib/auth/viewer";
import { emailOtpTypeSchema } from "@/lib/validators/auth";
import { logger } from "@/lib/logger";

/**
 * token_hash landing route. Works across browsers (no PKCE verifier needed),
 * so email templates should link here once custom templates are configured:
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = emailOtpTypeSchema.safeParse(searchParams.get("type"));
  const next = safeNextPath(searchParams.get("next"));

  if (tokenHash && type.success) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: type.data, token_hash: tokenHash });
    if (!error) {
      const destination = type.data === "recovery" ? "/account/password" : await postAuthDestination(next);
      return NextResponse.redirect(new URL(destination, origin));
    }
    logger.warn({ code: error.code, status: error.status }, "auth confirm: verifyOtp failed");
  }

  return NextResponse.redirect(new URL("/signin?error=link", origin));
}
