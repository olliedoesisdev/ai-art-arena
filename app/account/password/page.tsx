import type { Metadata } from "next";
import { requireViewer } from "@/lib/auth/viewer";
import { SITE_NAME } from "@/lib/site";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = {
  title: `Set a new password | ${SITE_NAME}`,
  robots: { index: false },
};

export default async function SetPasswordPage() {
  // A recovery link signs the user in first, so a session is required here.
  await requireViewer("/account/password");

  return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 16px" }}>
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "var(--color-bg-surface)",
          border: "1px solid var(--color-border-subtle)",
          borderRadius: "14px",
          padding: "32px",
        }}
      >
        <h1 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "1.375rem", letterSpacing: "-0.03em", margin: "0 0 20px" }}>
          Set a new password
        </h1>
        <PasswordForm />
      </div>
    </div>
  );
}
