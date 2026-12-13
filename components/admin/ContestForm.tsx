"use client";

import { useActionState, useEffect, useState } from "react";
import { createContest, updateContest, type AdminFormState } from "@/app/admin/actions";

export interface ContestFormValues {
  id?: string;
  contestNumber: number | null;
  title: string;
  description: string | null;
  contestType: "ai_art" | "photo";
  theme: string | null;
  themeDescription: string | null;
  submissionsOpenAt: string | null;
  startDate: string | null;
  endDate: string | null;
  maxEntriesPerUser: number;
  maxEntries: number | null;
  published: boolean;
}

const initial: AdminFormState = { status: "idle", message: null };

/** ISO timestamp → value for <input type="datetime-local"> in the admin browser time zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** datetime-local value (browser local time) → ISO with offset, or "" when empty. */
function toIso(local: string): string {
  if (!local) return "";
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function ContestForm({ values }: { values: ContestFormValues }) {
  const editing = Boolean(values.id);
  const [state, action, pending] = useActionState(editing ? updateContest : createContest, initial);
  const [dates, setDates] = useState({ submissionsOpenAt: "", startDate: "", endDate: "" });

  // Local time depends on the browser's zone, which the server cannot know.
  // Filling the fields after mount keeps server and client HTML identical.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDates({
      submissionsOpenAt: toLocalInput(values.submissionsOpenAt),
      startDate: toLocalInput(values.startDate),
      endDate: toLocalInput(values.endDate),
    });
  }, [values.submissionsOpenAt, values.startDate, values.endDate]);
  const errors = state.fieldErrors ?? {};
  const tz = "your local time zone";

  return (
    <form action={action} className="form-stack">
      {values.id && <input type="hidden" name="contestId" value={values.id} />}
      {/* Dates are sent as ISO strings so the server never has to guess a time zone. */}
      <input type="hidden" name="submissionsOpenAt" value={toIso(dates.submissionsOpenAt)} />
      <input type="hidden" name="startDate" value={toIso(dates.startDate)} />
      <input type="hidden" name="endDate" value={toIso(dates.endDate)} />

      {state.message && (
        <div className={`notice ${state.status === "success" ? "notice-success" : "notice-error"}`} role="status" style={{ margin: 0 }}>
          {state.message}
        </div>
      )}

      <div className="form-row">
        <Field id="contestNumber" label="Contest number" error={errors.contestNumber} hint="Used in the URL: /contests/N">
          <input id="contestNumber" name="contestNumber" type="number" min={1} required defaultValue={values.contestNumber ?? ""} className="field-input" />
        </Field>
        <Field id="contestType" label="Type" error={errors.contestType}>
          <select id="contestType" name="contestType" defaultValue={values.contestType} className="field-input">
            <option value="ai_art">AI art</option>
            <option value="photo">Photo</option>
          </select>
        </Field>
      </div>

      <Field id="title" label="Title" error={errors.title}>
        <input id="title" name="title" required maxLength={120} defaultValue={values.title} className="field-input" />
      </Field>

      <Field id="description" label="Description" error={errors.description}>
        <textarea id="description" name="description" rows={3} maxLength={2000} defaultValue={values.description ?? ""} className="field-input" />
      </Field>

      <div className="form-row">
        <Field id="theme" label="Theme (optional)" error={errors.theme}>
          <input id="theme" name="theme" maxLength={80} defaultValue={values.theme ?? ""} className="field-input" />
        </Field>
        <Field id="themeDescription" label="Theme description (optional)" error={errors.themeDescription}>
          <input id="themeDescription" name="themeDescription" maxLength={1000} defaultValue={values.themeDescription ?? ""} className="field-input" />
        </Field>
      </div>

      <Field
        id="submissionsOpenAtLocal"
        label="Submissions open (optional)"
        error={errors.submissionsOpenAt}
        hint={`Leave empty for an admin-curated contest. Times are in ${tz}. Submissions close when voting opens.`}
      >
        <input
          id="submissionsOpenAtLocal"
          type="datetime-local"
          value={dates.submissionsOpenAt}
          onChange={(e) => setDates((d) => ({ ...d, submissionsOpenAt: e.target.value }))}
          className="field-input"
        />
      </Field>

      <div className="form-row">
        <Field id="startDateLocal" label="Voting opens" error={errors.startDate}>
          <input
            id="startDateLocal"
            type="datetime-local"
            required
            value={dates.startDate}
            onChange={(e) => setDates((d) => ({ ...d, startDate: e.target.value }))}
            className="field-input"
          />
        </Field>
        <Field id="endDateLocal" label="Voting closes" error={errors.endDate}>
          <input
            id="endDateLocal"
            type="datetime-local"
            required
            value={dates.endDate}
            onChange={(e) => setDates((d) => ({ ...d, endDate: e.target.value }))}
            className="field-input"
          />
        </Field>
      </div>

      <div className="form-row">
        <Field id="maxEntriesPerUser" label="Entries per person" error={errors.maxEntriesPerUser}>
          <input id="maxEntriesPerUser" name="maxEntriesPerUser" type="number" min={1} max={10} defaultValue={values.maxEntriesPerUser} className="field-input" />
        </Field>
        <Field id="maxEntries" label="Total entry cap (optional)" error={errors.maxEntries}>
          <input id="maxEntries" name="maxEntries" type="number" min={1} defaultValue={values.maxEntries ?? ""} className="field-input" />
        </Field>
      </div>

      <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "0.875rem", color: "var(--color-text)" }}>
        <input type="checkbox" name="published" defaultChecked={values.published} style={{ marginTop: "3px" }} />
        <span>
          Published
          <span className="field-hint" style={{ display: "block" }}>Unpublished contests are drafts: only admins can see them.</span>
        </span>
      </label>

      <button type="submit" className="btn btn-primary" disabled={pending} style={{ alignSelf: "flex-start" }}>
        {pending ? "Saving..." : editing ? "Save contest" : "Create contest"}
      </button>
    </form>
  );
}
