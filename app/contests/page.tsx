import type { Metadata } from "next";
import Link from "next/link";
import { listContests, type ContestSummary } from "@/lib/data/contests";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";
import { ContestCard } from "@/components/contest/ContestCard";

const title = `Contests | ${SITE_NAME}`;
const description = `Vote on live AI art and photography contests, or submit your work to upcoming ones on ${SITE_NAME}.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl(paths.contests()) },
  openGraph: { title, description, url: absoluteUrl(paths.contests()), siteName: SITE_NAME, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

function Section({ heading, contests, empty }: { heading: string; contests: ContestSummary[]; empty?: string }) {
  if (contests.length === 0 && !empty) return null;
  return (
    <section style={{ marginBottom: "56px" }}>
      <h2 className="section-title">{heading}</h2>
      {contests.length === 0 ? (
        <div className="panel" style={{ textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--color-text-muted)" }}>{empty}</p>
        </div>
      ) : (
        <div className="grid-2">
          {contests.map((contest, i) => (
            <ContestCard key={contest.id} contest={contest} priority={i === 0} />
          ))}
        </div>
      )}
    </section>
  );
}

export default async function ContestsPage() {
  const contests = await listContests();
  const byPhase = (phase: ContestSummary["phase"]) => contests.filter((c) => c.phase === phase);

  const active = byPhase("active");
  const upcoming = byPhase("upcoming").reverse(); // soonest first
  const drafts = byPhase("draft"); // only admins receive these, via RLS
  const recent = byPhase("archived").slice(0, 2);

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell">
        <p className="eyebrow">All contests</p>
        <h1 className="page-title">Contests</h1>
        <p className="lede">Vote on live contests, or submit your work to upcoming ones. Everyone gets one vote per contest.</p>

        <Section heading="Voting now" contests={active} empty="No contest is open for voting right now. Check back soon." />
        <Section heading="Coming up" contests={upcoming} />
        <Section heading="Drafts (admin only)" contests={drafts} />
        <Section heading="Recently finished" contests={recent} />

        <Link href={paths.archive()} className="btn btn-ghost">
          All past results
        </Link>
      </div>
    </div>
  );
}
