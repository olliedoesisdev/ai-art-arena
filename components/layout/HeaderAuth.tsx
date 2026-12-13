import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/app/actions/session";

interface Props {
  user: { name: string | null; avatarUrl: string | null; isAdmin: boolean; profileHref: string } | null;
}

const pillLink: React.CSSProperties = {
  fontSize: "0.8125rem",
  fontWeight: 500,
  color: "var(--color-text-muted)",
  textDecoration: "none",
  padding: "5px 12px",
  border: "1px solid var(--color-border-mid)",
  borderRadius: "100px",
  whiteSpace: "nowrap",
};

const signOutButton: React.CSSProperties = {
  fontSize: "0.75rem",
  fontWeight: 500,
  color: "var(--color-text-muted)",
  background: "transparent",
  border: "none",
  cursor: "pointer",
  padding: "4px 0",
};

// Server Component: the only interactive part is a plain form posting to a server action.
export function HeaderAuth({ user }: Props) {
  if (!user) {
    return <Link href="/signin" style={pillLink}>Sign in</Link>;
  }

  const displayName = user.name ?? "You";

  return (
    <>
      <Link href={user.profileHref} title="My profile" style={{ display: "flex", textDecoration: "none" }}>
        <span
          style={{
            position: "relative",
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            overflow: "hidden",
            border: "2px solid var(--color-border-mid)",
            background: "var(--color-bg-surface2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {user.avatarUrl ? (
            <Image src={user.avatarUrl} alt={displayName} fill sizes="28px" className="object-cover" />
          ) : (
            <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", fontWeight: 700, color: "var(--color-purple-light)" }}>
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
        </span>
      </Link>

      {user.isAdmin && (
        <Link href="/admin" style={{ ...pillLink, fontSize: "0.75rem", fontWeight: 600, color: "var(--color-purple-light)", padding: "4px 10px" }}>
          Dashboard
        </Link>
      )}

      <form action={signOut}>
        <button type="submit" style={signOutButton}>Sign out</button>
      </form>
    </>
  );
}
