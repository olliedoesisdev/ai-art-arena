import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth/viewer";
import { publicObjectUrl } from "@/lib/storage";
import { SITE_NAME } from "@/lib/site";
import { MobileMenu } from "./MobileMenu";
import { HeaderAuth } from "./HeaderAuth";
import { NavLinks } from "./NavLinks";

const NAV_LINKS = [
  { href: "/contests", label: "Contests" },
  { href: "/archive", label: "Archive" },
  { href: "/leaderboard", label: "Leaderboard" },
];

async function hasActiveContest(): Promise<boolean> {
  const now = new Date().toISOString();
  const { count } = await createPublicClient()
    .from("contests")
    .select("id", { count: "exact", head: true })
    .lte("published_at", now)
    .lte("start_date", now)
    .gt("end_date", now);
  return (count ?? 0) > 0;
}

export async function Header() {
  const [active, viewer] = await Promise.all([hasActiveContest(), getViewer()]);

  const contestHref = active ? "/contests" : "/archive";
  const profileHref = viewer?.username ? `/profile/${viewer.username}` : "/onboarding/username";
  const userName = viewer ? (viewer.displayName ?? viewer.username ?? viewer.email) : null;

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        height: "60px",
        background: "rgba(8,8,14,0.88)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderBottom: "1px solid var(--color-border-subtle)",
      }}
    >
      <div className="shell" style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", textDecoration: "none", flexShrink: 0 }}>
          <span
            style={{
              fontFamily: "var(--font-syne)",
              fontWeight: 800,
              fontSize: "1.125rem",
              color: "var(--color-text)",
              letterSpacing: "-0.03em",
            }}
          >
            {SITE_NAME}
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLinks links={NAV_LINKS} contestHref={contestHref} />
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div className="nav-links" style={{ gap: "12px" }}>
            <HeaderAuth
              user={
                viewer
                  ? {
                      name: userName,
                      avatarUrl: publicObjectUrl("avatars", viewer.avatarPath),
                      isAdmin: viewer.isAdmin,
                      profileHref,
                    }
                  : null
              }
            />
          </div>

          <Link
            href={contestHref}
            style={{
              fontSize: "0.8125rem",
              fontWeight: 700,
              color: "var(--color-bg-base)",
              background: "var(--color-status-warning)",
              padding: "7px 16px",
              borderRadius: "100px",
              textDecoration: "none",
              letterSpacing: "0.01em",
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
          >
            Vote now →
          </Link>

          <MobileMenu
            navLinks={NAV_LINKS}
            contestHref={contestHref}
            isAdmin={viewer?.isAdmin ?? false}
            isLoggedIn={!!viewer}
            userName={userName}
            profileHref={profileHref}
          />
        </div>
      </div>
    </header>
  );
}
