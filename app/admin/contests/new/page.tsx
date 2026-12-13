import { listContestsForAdmin } from "@/lib/data/admin";
import { ContestForm } from "@/components/admin/ContestForm";

export default async function NewContestPage() {
  const contests = await listContestsForAdmin();
  const nextNumber = (contests[0]?.contestNumber ?? 0) + 1;

  return (
    <div style={{ maxWidth: "720px" }}>
      <h1 className="page-title">New contest</h1>
      <p className="lede">Contests start as drafts unless you tick Published. Phases follow the dates: upcoming, then voting, then final results.</p>
      <div className="panel">
        <ContestForm
          values={{
            contestNumber: nextNumber,
            title: "",
            description: null,
            contestType: "ai_art",
            theme: null,
            themeDescription: null,
            submissionsOpenAt: null,
            startDate: null,
            endDate: null,
            maxEntriesPerUser: 1,
            maxEntries: null,
            published: false,
          }}
        />
      </div>
    </div>
  );
}
