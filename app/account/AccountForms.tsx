"use client";

import { useActionState } from "react";
import Image from "next/image";
import { removeAvatar, updateProfile, uploadAvatar, type FormState } from "./actions";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/image-limits";

const initial: FormState = { status: "idle", message: null };

function Notice({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <div className={`notice ${state.status === "success" ? "notice-success" : "notice-error"}`} role="status" style={{ margin: 0 }}>
      {state.message}
    </div>
  );
}

export function ProfileForm({
  displayName,
  bio,
  websiteUrl,
  isPublic,
}: {
  displayName: string | null;
  bio: string | null;
  websiteUrl: string | null;
  isPublic: boolean;
}) {
  const [state, action, pending] = useActionState(updateProfile, initial);

  return (
    <form action={action} className="form-stack">
      <Notice state={state} />
      <div className="field">
        <label htmlFor="displayName" className="field-label">Display name</label>
        <input id="displayName" name="displayName" defaultValue={displayName ?? ""} maxLength={50} className="field-input" />
        <span className="field-hint">Shown instead of your username. Leave empty to use your username.</span>
      </div>
      <div className="field">
        <label htmlFor="bio" className="field-label">Bio</label>
        <textarea id="bio" name="bio" defaultValue={bio ?? ""} maxLength={300} rows={3} className="field-input" />
      </div>
      <div className="field">
        <label htmlFor="websiteUrl" className="field-label">Website</label>
        <input id="websiteUrl" name="websiteUrl" type="url" defaultValue={websiteUrl ?? ""} placeholder="https://" maxLength={200} className="field-input" />
      </div>
      <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "0.875rem", color: "var(--color-text)" }}>
        <input type="checkbox" name="isPublic" defaultChecked={isPublic} style={{ marginTop: "3px" }} />
        <span>
          Public profile
          <span className="field-hint" style={{ display: "block" }}>
            When off, only you can see your profile page. Your approved entries still appear in contests without your name.
          </span>
        </span>
      </label>
      <button type="submit" className="btn btn-primary" disabled={pending} style={{ alignSelf: "flex-start" }}>
        {pending ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}

export function AvatarForm({ avatarUrl, letter }: { avatarUrl: string | null; letter: string }) {
  const [state, action, pending] = useActionState(uploadAvatar, initial);

  return (
    <div className="form-stack">
      <Notice state={state} />
      <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
        <div
          className="relative overflow-hidden"
          style={{ width: "72px", height: "72px", borderRadius: "50%", background: "var(--color-bg-surface2)", border: "1px solid var(--color-border-mid)", flexShrink: 0 }}
        >
          {avatarUrl ? (
            <Image src={avatarUrl} alt="Your avatar" fill sizes="72px" className="object-cover" />
          ) : (
            <span aria-hidden style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: "1.5rem", color: "var(--color-purple-light)" }}>
              {letter}
            </span>
          )}
        </div>
        <form action={action} style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
          <label htmlFor="avatar" className="sr-only">Choose an avatar image</label>
          <input id="avatar" name="avatar" type="file" accept={ACCEPTED_IMAGE_TYPES} required className="field-input" style={{ maxWidth: "260px" }} />
          <button type="submit" className="btn btn-sm" disabled={pending}>{pending ? "Uploading..." : "Upload"}</button>
        </form>
        {avatarUrl && (
          <form action={removeAvatar}>
            <button type="submit" className="btn btn-ghost btn-sm">Remove</button>
          </form>
        )}
      </div>
      <span className="field-hint">JPEG, PNG or WebP up to 4 MB. Cropped to a square; photo metadata is removed.</span>
    </div>
  );
}
