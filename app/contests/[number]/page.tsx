import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContestByNumber, getContestEntries, getViewerVote } from "@/lib/data/contests";
import { getViewer } from "@/lib/auth/viewer";
import {
  CONTEST_TYPE_LABEL,
  contestTitle,
  formatContestDate,
  parseContestNumber,
  submissionsOpen,
} from "@/lib/contests";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";
import { ContestHeader } from "@/components/contest/ContestHeader";
import { EntryBoard } from "@/components/contest/EntryBoard";
import { JsonLd } from "@/components/layout/JsonLd";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const contestNumber = parseContestNumber((await params).number);
  const contest = contestNumber ? await getContestByNumber(contestNumber) : null;
  if (!contest) return { title: `Contest not found | ${SITE_NAME}` };

  const title = `${contestTitle(contest)} | ${CONTEST_TYPE_LABEL[contest.type]} contest #${contest.contestNumber}`;
  const description =
    contest.phase === "archived"
      ? `Final results of ${CONTEST_TYPE_LABEL[contest.type]} contest #${contest.contestNumber} on ${SITE_NAME}.`
      : `Vote for your favorite entry in ${CONTEST_TYPE_LABEL[contest.type]} contest #${contest.contestNumber} on ${SITE_NAME}. One vote per person.`;
  const url = absoluteUrl(paths.contest(contest.contestNumber));

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: contest.phase === "draft" ? { index: false } : undefined,
    openGraph: { title, description, url, siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ContestPage({ params }: Props) {
  const contestNumber = parseContestNumber((await params).number);
  if (!contestNumber) notFound();

  const [contest, viewer] = await Promise.all([getContestByNumber(contestNumber), getViewer()]);
  if (!contest) notFound();

  const [entries, votedEntryId] = await Promise.all([
    getContestEntries(contest.id),
    getViewerVote(contest.id, viewer?.id ?? null),
  ]);

  // Final results read best as a ranking; live contests keep the curated order.
  const ordered =
    contest.phase === "archived" ? [...entries].sort((a, b) => b.voteCount - a.voteCount) : entries;

  const contestPath = paths.contest(contest.contestNumber);
  const canSubmit = submissionsOpen(contest);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `${SITE_NAME}: ${contestTitle(contest)}`,
    description: `${CONTEST_TYPE_LABEL[contest.type]} voting contest. One vote per person.`,
    startDate: contest.startDate,
    endDate: contest.endDate,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    location: { "@type": "VirtualLocation", url: absoluteUrl(contestPath) },
    organizer: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl(paths.home()) },
    url: absoluteUrl(contestPath),
  };

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      {contest.phase !== "draft" && <JsonLd data={jsonLd} />}
      <div className="shell">
        <ContestHeader contest={contest} />

        {contest.phase === "draft" && (
          <div className="notice notice-warning">
            Draft: only admins can see this contest. Publish it from the{" "}
            <Link href={paths.adminContest(contest.contestNumber)} className="link-inline">
              admin page
            </Link>
            .
          </div>
        )}

        {contest.phase === "upcoming" && (
          <div className="notice">
            Voting opens {formatContestDate(contest.startDate)}.
            {canSubmit && " Submissions are open now."}
          </div>
        )}

        {contest.phase === "archived" && <div className="notice">This contest has ended. Results are final.</div>}

        {canSubmit && (
          <div
            className="panel"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "20px",
              marginBottom: "32px",
              borderColor: "var(--color-border-mid)",
            }}
          >
            <div>
              <p className="eyebrow">Submissions open</p>
              <h2 className="section-title" style={{ marginBottom: "4px" }}>Enter this contest</h2>
              <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
                Upload your {contest.type === "photo" ? "photo" : "AI artwork"} for review. Approved entries appear when voting opens.
              </p>
            </div>
            <Link
              href={viewer ? paths.contestSubmit(contest.contestNumber) : paths.signIn(paths.contestSubmit(contest.contestNumber))}
              className="btn btn-primary"
            >
              {viewer ? "Submit an entry" : "Sign in to submit"}
            </Link>
          </div>
        )}

        <EntryBoard
          contestId={contest.id}
          phase={contest.phase}
          entries={ordered}
          initialVotedEntryId={votedEntryId}
          signedIn={viewer !== null}
          signInHref={paths.signIn(contestPath)}
        />

        <nav aria-label="More contests" style={{ marginTop: "56px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <Link href={paths.contests()} className="btn btn-ghost">All contests</Link>
          <Link href={paths.archive()} className="btn btn-ghost">Past results</Link>
        </nav>
      </div>
    </div>
  );
}
