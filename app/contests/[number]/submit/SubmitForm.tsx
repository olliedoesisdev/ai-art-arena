"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitEntry, type SubmitState } from "./actions";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/image-limits";

const initial: SubmitState = { status: "idle", message: null };

export function SubmitForm({ contestNumber, kind }: { contestNumber: number; kind: "photo" | "artwork" }) {
  const [state, action, pending] = useActionState(submitEntry, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="form-stack" noValidate>
      <input type="hidden" name="contestNumber" value={contestNumber} />

      {state.message && (
        <div className={`notice ${state.status === "success" ? "notice-success" : "notice-error"}`} role="status">
          {state.message}
        </div>
      )}

      <div className="field">
        <label htmlFor="image" className="field-label">Image</label>
        <input
          id="image"
          name="image"
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          required
          className="field-input"
          aria-describedby="image-hint"
          aria-invalid={state.fieldErrors?.image ? true : undefined}
        />
        <span id="image-hint" className="field-hint">
          JPEG, PNG or WebP, up to 4 MB. Location and camera data are removed before your {kind} is stored.
        </span>
        {state.fieldErrors?.image && <span className="field-error">{state.fieldErrors.image}</span>}
      </div>

      <div className="field">
        <label htmlFor="title" className="field-label">Title</label>
        <input
          id="title"
          name="title"
          type="text"
          maxLength={100}
          required
          className="field-input"
          aria-invalid={state.fieldErrors?.title ? true : undefined}
        />
        {state.fieldErrors?.title && <span className="field-error">{state.fieldErrors.title}</span>}
      </div>

      <div className="field">
        <label htmlFor="description" className="field-label">
          {kind === "artwork" ? "Prompt or description (optional)" : "Description (optional)"}
        </label>
        <textarea id="description" name="description" rows={3} maxLength={500} className="field-input" />
        {state.fieldErrors?.description && <span className="field-error">{state.fieldErrors.description}</span>}
      </div>

      <button type="submit" className="btn btn-primary" disabled={pending} style={{ alignSelf: "flex-start" }}>
        {pending ? "Uploading..." : "Submit for review"}
      </button>
    </form>
  );
}
