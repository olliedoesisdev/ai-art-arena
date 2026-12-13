import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { requireViewer } from "@/lib/auth/viewer";
import { safeNextPath } from "@/lib/auth/redirect";
import { SITE_NAME } from "@/lib/site";
import { UsernameForm } from "./UsernameForm";

export const metadata: Metadata = {
  title: `Choose your handle | ${SITE_NAME}`,
  robots: { index: false },
};

export default async function ChooseUsernamePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNextPath((await searchParams).next);
  const viewer = await requireViewer(`/onboarding/username?next=${encodeURIComponent(next)}`);
  if (viewer.username) redirect(next);

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>
        <p
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--color-purple-light)",
            marginBottom: "12px",
          }}
        >
          One last thing
        </p>
        <h1
          style={{
            fontFamily: "var(--font-syne)",
            fontWeight: 800,
            fontSize: "2rem",
            color: "var(--color-text)",
            letterSpacing: "-0.03em",
            margin: "0 0 8px",
          }}
        >
          Choose your handle
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", lineHeight: 1.6, margin: "0 0 36px" }}>
          This is your public name and profile address. Choose carefully: it cannot be changed later.
        </p>
        <UsernameForm next={next} />
      </div>
    </div>
  );
}
