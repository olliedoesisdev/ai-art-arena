import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContestByNumber, getOwnSubmissions } from "@/lib/data/contests";
import { isEmailVerified, requireUsername } from "@/lib/auth/viewer";
import {
  CONTEST_TYPE_LABEL,
  contestTitle,
  formatContestDate,
  parseContestNumber,
  submissionsOpen,
} from "@/lib/contests";
import { paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";
import { SubmitForm } from "./SubmitForm";
import { withdrawEntry } from "./actions";

type Props = { params: Promise<{ number: string }> };

export const metadata: Metadata = {
  title: `Submit an entry | ${SITE_NAME}`,
  robots: { index: false },
};

const STATUS_PILL = {
  pending: { className: "pill pill-warning", label: "In review" },
  approved: { className: "pill pill-success", label: "Approved" },
  rejected: { className: "pill pill-error", label: "Not accepted" },
} as const;

export default async function SubmitPage({ params }: Props) {
  const contestNumber = parseContestNumber((await params).number);
  if (!contestNumber) notFound();

  const viewer = await requireUsername(paths.contestSubmit(contestNumber));
  const contest = await getContestByNumber(contestNumber);
  if (!contest) notFound();

  const [submissions, verified] = await Promise.all([
    getOwnSubmissions(contest.id, viewer.id),
    isEmailVerified(),
  ]);

  const open = submissionsOpen(contest);
  const activeCount = submissions.filter((s) => s.status !== "rejected").length;
  const atLimit = activeCount >= contest.maxEntriesPerUser;
  const kind = contest.type === "photo" ? "photo" : "artwork";

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell" style={{ maxWidth: "720px" }}>
        <Link href={paths.contest(contestNumber)} className="link-inline" style={{ fontSize: "0.8125rem" }}>
          Back to the contest
        </Link>

        <p className="eyebrow" style={{ marginTop: "24px" }}>
          {CONTEST_TYPE_LABEL[contest.type]} contest #{contest.contestNumber}
        </p>
        <h1 className="page-title">Submit to {contestTitle(contest)}</h1>
        <p className="lede">
          Entries are reviewed before they go live. You can enter {contest.maxEntriesPerUser === 1 ? "once" : `up to ${contest.maxEntriesPerUser} times`}.
          {open && ` Submissions close when voting opens on ${formatContestDate(contest.startDate)}.`}
        </p>

        {!open ? (
          <div className="notice">Submissions are not open for this contest right now.</div>
        ) : !verified ? (
          <div className="notice notice-warning">
            Confirm your email address to submit. We sent a link when you signed up; check your inbox, then reload this page.
          </div>
        ) : atLimit ? (
          <div className="notice">You have used all your entries for this contest. Withdraw a pending entry to submit a different one.</div>
        ) : (
          <div className="panel">
            <SubmitForm contestNumber={contestNumber} kind={kind} />
          </div>
        )}

        {submissions.length > 0 && (
          <section style={{ marginTop: "40px" }}>
            <h2 className="section-title">Your entries</h2>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "10px" }}>
              {submissions.map((s) => (
                <li key={s.id} className="panel" style={{ padding: "14px 18px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
                  <span style={{ flex: 1, minWidth: "160px", color: "var(--color-text)", fontWeight: 600 }}>{s.title}</span>
                  <span className={STATUS_PILL[s.status].className}>{STATUS_PILL[s.status].label}</span>
                  {s.status === "approved" && (
                    <Link href={paths.entry(s.id)} className="btn btn-ghost btn-sm">View</Link>
                  )}
                  {s.status === "pending" && (
                    <form action={withdrawEntry}>
                      <input type="hidden" name="entryId" value={s.id} />
                      <input type="hidden" name="contestNumber" value={contestNumber} />
                      <button type="submit" className="btn btn-ghost btn-sm">Withdraw</button>
                    </form>
                  )}
                  {s.status === "rejected" && s.rejectionReason && (
                    <p style={{ flexBasis: "100%", margin: 0, fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
                      {s.rejectionReason}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
