import Link from "next/link";
import { listContestsForAdmin, listPendingEntries } from "@/lib/data/admin";
import { PHASE_LABEL, CONTEST_TYPE_LABEL, formatContestDate } from "@/lib/contests";
import { paths } from "@/lib/urls";
import { AdminEntryCard } from "@/components/admin/AdminEntryCard";

export default async function AdminOverviewPage() {
  const [contests, pending] = await Promise.all([listContestsForAdmin(), listPendingEntries()]);

  return (
    <>
      <h1 className="page-title">Admin</h1>

      <section style={{ marginBottom: "48px" }}>
        <h2 className="section-title">Waiting for review ({pending.length})</h2>
        {pending.length === 0 ? (
          <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem" }}>Nothing to review.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "16px" }}>
            {pending.map((entry) => (
              <AdminEntryCard key={entry.id} entry={entry} showContest />
            ))}
          </div>
        )}
      </section>

      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", flexWrap: "wrap" }}>
          <h2 className="section-title">Contests</h2>
          <Link href={paths.adminNewContest()} className="btn btn-sm">New contest</Link>
        </div>
        {contests.length === 0 ? (
          <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem" }}>No contests yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
              <thead>
                <tr style={{ textAlign: "left", color: "var(--color-text-muted)", fontFamily: "var(--font-dm-mono)", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  <th style={{ padding: "8px" }}>#</th>
                  <th style={{ padding: "8px" }}>Title</th>
                  <th style={{ padding: "8px" }}>Type</th>
                  <th style={{ padding: "8px" }}>Phase</th>
                  <th style={{ padding: "8px" }}>Voting</th>
                  <th style={{ padding: "8px" }}>Entries</th>
                  <th style={{ padding: "8px" }}>Pending</th>
                </tr>
              </thead>
              <tbody>
                {contests.map((c) => (
                  <tr key={c.id} style={{ borderTop: "1px solid var(--color-border-subtle)" }}>
                    <td style={{ padding: "10px 8px", fontFamily: "var(--font-dm-mono)" }}>{c.contestNumber}</td>
                    <td style={{ padding: "10px 8px" }}>
                      <Link href={paths.adminContest(c.contestNumber)} className="link-inline">{c.title}</Link>
                    </td>
                    <td style={{ padding: "10px 8px", color: "var(--color-text-muted)" }}>{CONTEST_TYPE_LABEL[c.type]}</td>
                    <td style={{ padding: "10px 8px", color: "var(--color-text-muted)" }}>{PHASE_LABEL[c.phase]}</td>
                    <td style={{ padding: "10px 8px", color: "var(--color-text-muted)", fontSize: "0.75rem" }}>
                      {formatContestDate(c.startDate)} to {formatContestDate(c.endDate)}
                    </td>
                    <td style={{ padding: "10px 8px", fontFamily: "var(--font-dm-mono)" }}>{c.approvedCount}</td>
                    <td style={{ padding: "10px 8px", fontFamily: "var(--font-dm-mono)", color: c.pendingCount > 0 ? "var(--color-status-warning)" : undefined }}>
                      {c.pendingCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
