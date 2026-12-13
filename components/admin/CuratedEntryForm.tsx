"use client";

import { useActionState, useEffect, useRef } from "react";
import { addCuratedEntry, type AdminFormState } from "@/app/admin/actions";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/image-limits";

const initial: AdminFormState = { status: "idle", message: null };

export function CuratedEntryForm({ contestNumber }: { contestNumber: number }) {
  const [state, action, pending] = useActionState(addCuratedEntry, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="form-stack">
      <input type="hidden" name="contestNumber" value={contestNumber} />
      {state.message && (
        <div className={`notice ${state.status === "success" ? "notice-success" : "notice-error"}`} role="status" style={{ margin: 0 }}>
          {state.message}
        </div>
      )}
      <div className="form-row">
        <div className="field">
          <label htmlFor="curated-image" className="field-label">Image</label>
          <input id="curated-image" name="image" type="file" accept={ACCEPTED_IMAGE_TYPES} required className="field-input" />
        </div>
        <div className="field">
          <label htmlFor="curated-title" className="field-label">Title</label>
          <input id="curated-title" name="title" required maxLength={100} className="field-input" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="curated-description" className="field-label">Prompt or description (optional)</label>
        <textarea id="curated-description" name="description" rows={2} maxLength={500} className="field-input" />
      </div>
      <button type="submit" className="btn btn-sm" disabled={pending} style={{ alignSelf: "flex-start" }}>
        {pending ? "Uploading..." : "Add entry"}
      </button>
    </form>
  );
}
