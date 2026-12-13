import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every page request.
 *
 * 1. Refreshes the Supabase session cookie.
 * 2. Makes OPTIMISTIC redirects for signed-out or non-admin users, for UX only.
 *    Next.js docs are explicit that Proxy is not an authorization layer. Real
 *    enforcement is RLS in Postgres plus server-side checks (lib/auth/viewer.ts).
 * 3. Sets a per-request CSP nonce and security headers.
 */

const SIGNED_IN_ONLY = ["/admin", "/onboarding", "/account"];

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const { response, claims } = await updateSession(request, { "x-nonce": nonce });
  const { pathname, search } = request.nextUrl;

  const needsSession = SIGNED_IN_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (needsSession && !claims) {
    return redirectPreservingCookies(request, response, "/signin", `${pathname}${search}`);
  }

  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && claims?.app_metadata?.role !== "admin") {
    return redirectPreservingCookies(request, response, "/");
  }

  return applySecurityHeaders(response, nonce);
}

// A redirect must carry any refreshed auth cookies, or the session is lost.
function redirectPreservingCookies(
  request: NextRequest,
  sessionResponse: NextResponse,
  to: string,
  next?: string
) {
  const url = request.nextUrl.clone();
  url.pathname = to;
  url.search = "";
  if (next) url.searchParams.set("next", next);
  const redirect = NextResponse.redirect(url);
  sessionResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

function applySecurityHeaders(response: NextResponse, nonce: string): NextResponse {
  const h = response.headers;
  const isDev = process.env.NODE_ENV === "development";

  h.set("X-Frame-Options", "DENY");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()");

  // 'unsafe-inline' is ignored by browsers that support nonces; it is only a
  // fallback for very old ones. 'unsafe-eval' is dev-only (React refresh).
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'unsafe-inline'",
    isDev ? "'unsafe-eval'" : "",
    "https://www.googletagmanager.com",
    "https://www.google-analytics.com",
  ].filter(Boolean).join(" ");

  h.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co https://www.googletagmanager.com https://www.google-analytics.com",
      "font-src 'self'",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.ingest.us.sentry.io https://www.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://stats.g.doubleclick.net",
      "worker-src 'self' blob:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      // OAuth sign-in posts a form whose redirect chain is Supabase -> GitHub
      "form-action 'self' https://*.supabase.co https://github.com",
      "object-src 'none'",
    ].join("; ")
  );

  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and image optimisation
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?)$).*)",
  ],
};
