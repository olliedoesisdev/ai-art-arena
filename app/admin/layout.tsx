import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/viewer";
import { paths } from "@/lib/urls";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * proxy.ts already redirects non-admins away from /admin, but that is an
 * optimistic check. This layout re-checks on the server, and RLS checks again
 * on every query and write.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireAdmin();

  return (
    <div className="shell" style={{ paddingTop: "32px", paddingBottom: "80px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
          paddingBottom: "16px",
          marginBottom: "32px",
          borderBottom: "1px solid var(--color-border-subtle)",
        }}
      >
        <nav aria-label="Admin" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <Link href={paths.admin()} className="btn btn-ghost btn-sm">Overview</Link>
          <Link href={paths.adminNewContest()} className="btn btn-sm">New contest</Link>
        </nav>
        <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-dim)" }}>
          Admin &middot; {viewer.email}
        </span>
      </div>
      {children}
    </div>
  );
}
