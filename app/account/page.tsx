import type { Metadata } from "next";
import Link from "next/link";
import { requireUsername } from "@/lib/auth/viewer";
import { getProfileByUsername } from "@/lib/data/profiles";
import { paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";
import { AvatarForm, ProfileForm } from "./AccountForms";

export const metadata: Metadata = {
  title: `Account settings | ${SITE_NAME}`,
  robots: { index: false },
};

export default async function AccountPage() {
  const viewer = await requireUsername("/account");
  const profile = await getProfileByUsername(viewer.username!);
  if (!profile) throw new Error("Signed-in user has no profile row");

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell" style={{ maxWidth: "640px" }}>
        <Link href={paths.profile(profile.username)} className="link-inline" style={{ fontSize: "0.8125rem" }}>
          Back to your profile
        </Link>
        <h1 className="page-title" style={{ marginTop: "24px" }}>Account settings</h1>
        <p className="lede">
          Signed in as @{profile.username}
          {viewer.email ? ` (${viewer.email})` : ""}. Usernames cannot be changed.
        </p>

        <section className="panel" style={{ marginBottom: "20px" }}>
          <h2 className="section-title">Avatar</h2>
          <AvatarForm avatarUrl={profile.avatarUrl} letter={(profile.displayName ?? profile.username).charAt(0).toUpperCase()} />
        </section>

        <section className="panel" style={{ marginBottom: "20px" }}>
          <h2 className="section-title">Profile</h2>
          <ProfileForm displayName={profile.displayName} bio={profile.bio} websiteUrl={profile.websiteUrl} isPublic={profile.isPublic} />
        </section>

        <section className="panel">
          <h2 className="section-title">Password</h2>
          <p style={{ margin: "0 0 16px", fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
            Set or change the password for email sign-in. GitHub and magic-link sign-in keep working either way.
          </p>
          <Link href="/account/password" className="btn btn-ghost btn-sm">Change password</Link>
        </section>
      </div>
    </div>
  );
}
