import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Terms of use | ${SITE_NAME}`,
  description: `Terms of use for ${SITE_NAME}.`,
  alternates: { canonical: absoluteUrl(paths.terms()) },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      updated="December 2026"
      sections={[
        {
          heading: "Acceptance",
          body: `By using ${SITE_NAME} you agree to these terms. If you do not agree, please do not use the site.`,
        },
        {
          heading: "Accounts and voting",
          body: "You need an account with a confirmed email address to vote or submit. Each person gets one vote per contest, and a vote cannot be changed. Creating extra accounts or using automation to influence results is not allowed; we may remove votes and suspend accounts that do.",
        },
        {
          heading: "Your submissions",
          body: "You keep ownership of the work you submit. By submitting, you confirm you have the right to share it and you allow us to display it on the site and in share images for as long as it stays published. Photo contests are for your own photographs; AI art contests are for images you generated. Administrators may decline or remove any entry.",
        },
        {
          heading: "Acceptable content",
          body: "Do not submit anything illegal, hateful, sexually explicit, or that infringes someone else's rights, and do not include personal information about other people.",
        },
        {
          heading: "Disclaimer",
          body: `${SITE_NAME} is provided as is, without warranties of any kind. We are not liable for damages arising from your use of the site.`,
        },
        {
          heading: "Changes",
          body: "We may update these terms. Continuing to use the site after a change means you accept the new terms.",
        },
        {
          heading: "Contact",
          body: "Questions? Email olliedoesis.dev@gmail.com.",
        },
      ]}
    />
  );
}
