import Link from "next/link";
import Image from "next/image";
import { auth } from "@/auth";
import { createPublicClient } from "@/lib/supabase/server";
import { MobileMenu } from "./MobileMenu";
import { HeaderAuth } from "./HeaderAuth";
import { NavLinks } from "./NavLinks";
import { existsSync } from "fs";
import { join } from "path";

const HAS_LOGO = existsSync(join(process.cwd(), "public", "logo-do.svg"));

async function getActiveContest(): Promise<{ id: string; contest_type: string } | null> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("contests")
    .select("id, contest_type")
    .eq("status", "active")
    .order("contest_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ?? null;
}

export async function Header() {
  const [activeContest, session] = await Promise.all([
    getActiveContest(),
    auth(),
  ]);

  const contestHref = activeContest
    ? `/contests/${activeContest.contest_type === "photo" ? "photo" : "ai-art"}/${activeContest.id}`
    : "/archive";
  const isAdmin = session?.user?.role === "admin";

  const NAV_LINKS = [
    { href: "/contests", label: "Contests" },
    { href: "/archive", label: "Archive" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/blog", label: "Blog" },
  ];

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
      <div
        className="shell"
        style={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Wordmark / Logo */}
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            textDecoration: "none",
            flexShrink: 0,
          }}
        >
          {HAS_LOGO ? (
            <Image
              src="/logo-do.svg"
              alt="Directed Output"
              width={52}
              height={36}
              priority
              style={{ display: "block" }}
            />
          ) : (
            <span
              style={{
                fontFamily: "var(--font-syne)",
                fontWeight: 800,
                fontSize: "1.125rem",
                color: "var(--color-text)",
                letterSpacing: "-0.03em",
              }}
            >
              Directed Output
            </span>
          )}
        </Link>

        {/* Desktop nav — hidden below md via .nav-links in globals.css */}
        <nav className="nav-links">
          <NavLinks links={NAV_LINKS} contestHref={contestHref} />
        </nav>

        {/* Right side: auth actions (desktop) + Vote CTA + mobile hamburger */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div className="nav-links" style={{ gap: "12px" }}>
            <HeaderAuth />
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

          {/* Mobile menu — visible below md, hidden on md+ via .nav-mobile-btn */}
          <MobileMenu
            navLinks={NAV_LINKS}
            contestHref={contestHref}
            isAdmin={isAdmin}
          />
        </div>
      </div>
    </header>
  );
}
