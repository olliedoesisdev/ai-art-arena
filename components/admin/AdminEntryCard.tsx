import Image from "next/image";
import Link from "next/link";
import { deleteEntry, reviewEntry } from "@/app/admin/actions";
import { paths } from "@/lib/urls";
import type { AdminEntry } from "@/lib/data/admin";

const STATUS_PILL = {
  pending: "pill pill-warning",
  approved: "pill pill-success",
  rejected: "pill pill-error",
} as const;

/** One entry with its review controls. Server component: the buttons are plain forms. */
export function AdminEntryCard({ entry, showContest = false }: { entry: AdminEntry; showContest?: boolean }) {
  return (
    <article className="panel" style={{ padding: 0, overflow: "hidden" }}>
      <div className="relative aspect-square" style={{ background: "var(--color-bg-surface2)" }}>
        {entry.previewUrl ? (
          // Pending previews are short-lived signed URLs: skip the optimizer so
          // private images are never stored in the shared image cache.
          <Image src={entry.previewUrl} alt={entry.title} fill unoptimized={entry.status !== "approved"} sizes="240px" className="object-cover" />
        ) : (
          <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", color: "var(--color-text-dim)" }}>
            No preview
          </span>
        )}
        <span className={STATUS_PILL[entry.status]} style={{ position: "absolute", top: "8px", left: "8px" }}>
          {entry.status}
        </span>
      </div>

      <div style={{ padding: "14px", display: "flex", flexDirection: "column", gap: "8px" }}>
        <p style={{ margin: 0, fontWeight: 700, color: "var(--color-text)" }}>{entry.title}</p>
        <p style={{ margin: 0, fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-muted)" }}>
          {entry.submitterUsername ? `@${entry.submitterUsername}` : "Curated"}
          {showContest && (
            <>
              {" "}&middot;{" "}
              <Link href={paths.adminContest(entry.contestNumber)} className="link-inline">#{entry.contestNumber}</Link>
            </>
          )}
          {entry.status === "approved" && ` · ${entry.voteCount} votes`}
        </p>
        {entry.description && <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--color-text-muted)" }}>{entry.description}</p>}
        {entry.rejectionReason && (
          <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--color-status-error)" }}>Reason: {entry.rejectionReason}</p>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "4px" }}>
          {entry.status !== "approved" && (
            <form action={reviewEntry}>
              <input type="hidden" name="entryId" value={entry.id} />
              <input type="hidden" name="decision" value="approve" />
              <button type="submit" className="btn btn-sm">Approve</button>
            </form>
          )}
          <form action={deleteEntry}>
            <input type="hidden" name="entryId" value={entry.id} />
            <button type="submit" className="btn btn-danger btn-sm">Delete</button>
          </form>
        </div>

        {entry.status !== "rejected" && (
          <form action={reviewEntry} style={{ display: "flex", gap: "6px" }}>
            <input type="hidden" name="entryId" value={entry.id} />
            <input type="hidden" name="decision" value="reject" />
            <label htmlFor={`reason-${entry.id}`} className="sr-only">Rejection reason</label>
            <input id={`reason-${entry.id}`} name="reason" placeholder="Reason (shown to submitter)" maxLength={500} className="field-input" style={{ padding: "6px 10px", fontSize: "0.75rem" }} />
            <button type="submit" className="btn btn-ghost btn-sm">Reject</button>
          </form>
        )}
      </div>
    </article>
  );
}
