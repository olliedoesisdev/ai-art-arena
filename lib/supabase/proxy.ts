import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";

export interface SessionClaims {
  sub: string;
  email?: string;
  app_metadata?: { role?: string };
}

/**
 * Refreshes the Supabase session cookie on every request and returns the
 * verified JWT claims (or null when signed out).
 *
 * `getClaims()` validates the JWT signature, unlike `getSession()`, which
 * trusts whatever is in the cookie.
 */
export async function updateSession(
  request: NextRequest,
  extraRequestHeaders: Record<string, string>
): Promise<{ response: NextResponse; claims: SessionClaims | null }> {
  const makeResponse = () => {
    const headers = new Headers(request.headers);
    for (const [k, v] of Object.entries(extraRequestHeaders)) headers.set(k, v);
    return NextResponse.next({ request: { headers } });
  };

  let response = makeResponse();

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Refreshed tokens must reach both the downstream render (request)
          // and the browser (response).
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = makeResponse();
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data } = await supabase.auth.getClaims();
  const claims = (data?.claims as SessionClaims | undefined) ?? null;

  return { response, claims };
}
