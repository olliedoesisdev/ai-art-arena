import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";
import { getViewer } from "@/lib/auth/viewer";
import { safeNextPath } from "@/lib/auth/redirect";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Sign in | ${SITE_NAME}`,
  description: `Sign in or create a free account to vote and submit work on ${SITE_NAME}.`,
  alternates: { canonical: `${SITE_URL}/signin` },
  robots: { index: false },
};

const ERRORS: Record<string, string> = {
  link: "That link is invalid or has expired. Request a new one.",
  oauth: "GitHub sign-in could not start. Try again.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; tab?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  if (await getViewer()) redirect(next);

  return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 16px" }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <h1
            style={{
              fontFamily: "var(--font-syne)",
              fontWeight: 800,
              fontSize: "1.5rem",
              color: "var(--color-text)",
              letterSpacing: "-0.03em",
              marginBottom: "8px",
            }}
          >
            Sign in to {SITE_NAME}
          </h1>
          <p style={{ fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            You need a verified account to vote or submit.
          </p>
        </div>

        <div
          style={{
            background: "var(--color-bg-surface)",
            border: "1px solid var(--color-border-subtle)",
            borderRadius: "14px",
            padding: "32px",
          }}
        >
          <AuthForm
            next={next}
            defaultMode={params.tab === "signup" ? "signup" : "signin"}
            initialError={params.error ? ERRORS[params.error] : undefined}
          />
        </div>
      </div>
    </div>
  );
}
