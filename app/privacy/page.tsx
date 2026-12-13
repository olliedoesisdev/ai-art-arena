import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy policy | ${SITE_NAME}`,
  description: `How ${SITE_NAME} handles your account, votes and uploads.`,
  alternates: { canonical: absoluteUrl(paths.privacy()) },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="December 2026"
      sections={[
        {
          heading: "What we collect",
          body: "When you create an account we store your email address and, if you sign in with GitHub, the basic profile GitHub shares. You choose a username and may add a display name, bio, website and avatar. When you vote we record which entry you chose in which contest. When you submit work we store the image, title and description.",
        },
        {
          heading: "Who can see it",
          body: "Your username, display name, bio, website, avatar and approved entries are public unless you make your profile private. Your email address is never shown. Your votes are private: only you and site administrators can see which entry you voted for; everyone else sees only totals.",
        },
        {
          heading: "Uploaded images",
          body: "Images are re-encoded on our server before they are stored. This removes embedded metadata such as GPS location and camera details. Submissions stay in private storage until an administrator approves them.",
        },
        {
          heading: "Cookies and analytics",
          body: "We set cookies that keep you signed in. We use Google Analytics and Vercel Analytics to understand how the site is used; Google Analytics sets its own cookies. We do not run advertising.",
        },
        {
          heading: "Services we rely on",
          body: "Supabase hosts the database, sign-in and file storage. Vercel hosts the site. Upstash provides rate limiting. Sentry receives error reports. Each processes data under its own privacy policy. We do not sell your data.",
        },
        {
          heading: "Deleting your data",
          body: "Email us to delete your account. Deleting an account removes your profile, your entries and your votes.",
        },
        {
          heading: "Contact",
          body: "Questions? Email olliedoesis.dev@gmail.com.",
        },
      ]}
    />
  );
}
