import Link from "next/link";
import { BUILT_BY, SITE_NAME } from "@/lib/site";

const NAV = [
  { href: "/contests", label: "Contests" },
  { href: "/archive", label: "Archive" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

const linkStyle: React.CSSProperties = {
  fontSize: "0.8125rem",
  color: "var(--color-text-muted)",
  textDecoration: "none",
};

export function Footer() {
  return (
    <footer style={{ borderTop: "1px solid var(--color-border-subtle)", padding: "40px 0" }}>
      <div
        className="shell"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}
      >
        <p style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", margin: 0 }}>
          &copy; {new Date().getFullYear()} {SITE_NAME}
          <span aria-hidden="true" style={{ margin: "0 8px", color: "var(--color-text-dim)" }}>·</span>
          <a href={BUILT_BY.href} target="_blank" rel="noopener noreferrer" className="link-inline">
            {BUILT_BY.label}
          </a>
        </p>

        <nav aria-label="Footer navigation" style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href} style={linkStyle}>{label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
