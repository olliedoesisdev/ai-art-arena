import Link from "next/link";
import { notFound } from "next/navigation";
import { getContestByNumber } from "@/lib/data/contests";
import { listEntriesForAdmin } from "@/lib/data/admin";
import { PHASE_LABEL, parseContestNumber } from "@/lib/contests";
import { paths } from "@/lib/urls";
import { ContestForm } from "@/components/admin/ContestForm";
import { CuratedEntryForm } from "@/components/admin/CuratedEntryForm";
import { AdminEntryCard } from "@/components/admin/AdminEntryCard";
import { deleteDraftContest } from "@/app/admin/actions";

type Props = { params: Promise<{ number: string }> };

export default async function AdminContestPage({ params }: Props) {
  const contestNumber = parseContestNumber((await params).number);
  if (!contestNumber) notFound();

  const contest = await getContestByNumber(contestNumber);
  if (!contest) notFound();
  const entries = await listEntriesForAdmin(contest.id);

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", flexWrap: "wrap" }}>
        <div>
          <p className="eyebrow">Contest #{contest.contestNumber} &middot; {PHASE_LABEL[contest.phase]}</p>
          <h1 className="page-title">{contest.title}</h1>
        </div>
        <Link href={paths.contest(contest.contestNumber)} className="btn btn-ghost btn-sm">View public page</Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px", alignItems: "start", marginTop: "24px" }}>
        <section className="panel">
          <h2 className="section-title">Settings</h2>
          <ContestForm
            values={{
              id: contest.id,
              contestNumber: contest.contestNumber,
              title: contest.title,
              description: contest.description,
              contestType: contest.type,
              theme: contest.theme,
              themeDescription: contest.themeDescription,
              submissionsOpenAt: contest.submissionsOpenAt,
              startDate: contest.startDate,
              endDate: contest.endDate,
              maxEntriesPerUser: contest.maxEntriesPerUser,
              maxEntries: contest.maxEntries,
              published: contest.publishedAt !== null,
            }}
          />
          {contest.publishedAt === null && (
            <form action={deleteDraftContest} style={{ marginTop: "24px", paddingTop: "16px", borderTop: "1px solid var(--color-border-subtle)" }}>
              <input type="hidden" name="contestId" value={contest.id} />
              <button type="submit" className="btn btn-danger btn-sm">Delete draft</button>
              <span className="field-hint" style={{ marginLeft: "10px" }}>Deletes the contest and all of its entries.</span>
            </form>
          )}
        </section>

        <section className="panel">
          <h2 className="section-title">Add a curated entry</h2>
          <p style={{ margin: "0 0 16px", fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>
            Goes live immediately with no submitter credit. Use it for admin-run AI art rounds.
          </p>
          <CuratedEntryForm contestNumber={contest.contestNumber} />
        </section>
      </div>

      <section style={{ marginTop: "40px" }}>
        <h2 className="section-title">Entries ({entries.length})</h2>
        {entries.length === 0 ? (
          <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem" }}>No entries yet.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "16px" }}>
            {entries.map((entry) => (
              <AdminEntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
