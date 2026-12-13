import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getOwnVotes, getProfileByUsername, getProfileEntries } from "@/lib/data/profiles";
import { getViewer } from "@/lib/auth/viewer";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getProfileByUsername((await params).username);
  if (!profile) return { title: `Profile not found | ${SITE_NAME}` };

  const name = profile.displayName ?? `@${profile.username}`;
  const description = profile.bio ?? `${name} on ${SITE_NAME}.`;
  return {
    title: `${name} | ${SITE_NAME}`,
    description,
    alternates: { canonical: absoluteUrl(paths.profile(profile.username)) },
    robots: profile.isPublic ? undefined : { index: false, follow: false },
    openGraph: { title: `${name} | ${SITE_NAME}`, description, url: absoluteUrl(paths.profile(profile.username)), siteName: SITE_NAME, type: "profile" },
  };
}

export default async function ProfilePage({ params }: Props) {
  const requested = (await params).username;
  const [profile, viewer] = await Promise.all([getProfileByUsername(requested), getViewer()]);
  if (!profile) notFound();

  // One canonical URL per member, whatever casing was typed.
  if (profile.username !== requested) permanentRedirect(paths.profile(profile.username));

  const isOwn = viewer?.id === profile.id;
  const [entries, votes] = await Promise.all([
    getProfileEntries(profile.id),
    isOwn ? getOwnVotes(profile.id) : Promise.resolve([]),
  ]);

  const name = profile.displayName ?? profile.username;
  const votesReceived = entries.reduce((sum, e) => sum + e.voteCount, 0);
  const joined = new Date(profile.joinedAt).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell" style={{ maxWidth: "900px" }}>
        {isOwn && !profile.isPublic && (
          <div className="notice notice-warning">Your profile is private. Only you can see this page.</div>
        )}

        <header className="panel" style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center", marginBottom: "32px" }}>
          <div
            className="relative overflow-hidden"
            style={{ width: "88px", height: "88px", borderRadius: "50%", flexShrink: 0, background: "var(--color-bg-surface2)", border: "1px solid var(--color-border-mid)" }}
          >
            {profile.avatarUrl ? (
              <Image src={profile.avatarUrl} alt={`${name} avatar`} fill sizes="88px" className="object-cover" />
            ) : (
              <span
                aria-hidden
                style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "2rem", color: "var(--color-purple-light)" }}
              >
                {name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div style={{ flex: 1, minWidth: "200px" }}>
            <h1 className="page-title" style={{ fontSize: "1.75rem", marginBottom: "2px" }}>{name}</h1>
            <p style={{ margin: "0 0 8px", fontFamily: "var(--font-dm-mono)", fontSize: "12px", color: "var(--color-text-muted)" }}>
              @{profile.username} &middot; joined {joined}
            </p>
            {profile.bio && <p style={{ margin: "0 0 8px", color: "var(--color-text-muted)", lineHeight: 1.6, maxWidth: "560px" }}>{profile.bio}</p>}
            {profile.websiteUrl && (
              <a href={profile.websiteUrl} target="_blank" rel="noopener noreferrer nofollow ugc" className="link-inline" style={{ fontSize: "0.8125rem" }}>
                {profile.websiteUrl.replace(/^https:\/\//, "")}
              </a>
            )}
          </div>

          {isOwn && (
            <Link href="/account" className="btn btn-ghost btn-sm">Edit profile</Link>
          )}
        </header>

        <section aria-label="Stats" style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "40px" }}>
          {[
            { value: entries.length, label: "Approved entries" },
            { value: votesReceived, label: "Votes received" },
            ...(isOwn ? [{ value: votes.length, label: "Votes cast" }] : []),
          ].map((stat) => (
            <div key={stat.label} className="panel" style={{ flex: "1 1 160px", padding: "18px 22px" }}>
              <p style={{ margin: "0 0 4px", fontFamily: "var(--font-dm-mono)", fontSize: "1.5rem", color: "var(--color-text)" }}>
                {stat.value.toLocaleString()}
              </p>
              <p className="eyebrow" style={{ margin: 0, fontSize: "10px", color: "var(--color-text-muted)" }}>{stat.label}</p>
            </div>
          ))}
        </section>

        <section style={{ marginBottom: "48px" }}>
          <h2 className="section-title">Entries</h2>
          {entries.length === 0 ? (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
              {isOwn ? (
                <>
                  You have no approved entries yet. <Link href={paths.contests()} className="link-inline">Find a contest to enter</Link>.
                </>
              ) : (
                "No approved entries yet."
              )}
            </p>
          ) : (
            <div className="entry-grid">
              {entries.map((entry, i) => (
                <Link key={entry.id} href={paths.entry(entry.id)} className="card-link group">
                  <div className="relative aspect-square overflow-hidden">
                    <Image
                      src={entry.imageUrl}
                      alt={entry.title}
                      fill
                      priority={i < 2}
                      sizes="(max-width: 768px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div style={{ padding: "12px 14px" }}>
                    <p style={{ margin: "0 0 4px", fontWeight: 700, color: "var(--color-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.title}</p>
                    <p style={{ margin: 0, fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-muted)" }}>
                      Contest #{entry.contestNumber} &middot; {entry.voteCount.toLocaleString()} votes
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {isOwn && (
          <section>
            <h2 className="section-title">Your votes</h2>
            <p style={{ margin: "0 0 16px", fontSize: "0.8125rem", color: "var(--color-text-dim)" }}>Only you can see this list.</p>
            {votes.length === 0 ? (
              <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem" }}>
                You have not voted yet. <Link href={paths.contests()} className="link-inline">See open contests</Link>.
              </p>
            ) : (
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
                {votes.map((vote) => (
                  <li key={vote.entryId}>
                    <Link href={paths.entry(vote.entryId)} className="card-link" style={{ display: "flex", alignItems: "center", gap: "14px", padding: "10px 14px" }}>
                      <div className="relative overflow-hidden" style={{ width: "44px", height: "44px", borderRadius: "6px", flexShrink: 0, background: "var(--color-bg-surface2)" }}>
                        {vote.imageUrl && <Image src={vote.imageUrl} alt={vote.entryTitle} fill sizes="44px" className="object-cover" />}
                      </div>
                      <span style={{ flex: 1, minWidth: 0, color: "var(--color-text)", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {vote.entryTitle}
                      </span>
                      <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>
                        Contest #{vote.contestNumber}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
