"use client";

import { useActionState } from "react";
import { updatePassword, type PasswordFormState } from "./actions";
import { errorNoticeStyle, inputStyle, labelStyle, primaryButtonStyle } from "@/components/auth/formStyles";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<PasswordFormState, FormData>(updatePassword, {});

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {state.error && <div role="alert" style={errorNoticeStyle}>{state.error}</div>}
      <div>
        <label htmlFor="password" style={labelStyle}>New password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          style={inputStyle}
        />
      </div>
      <button type="submit" disabled={pending} style={primaryButtonStyle(pending)}>
        {pending ? "Saving..." : "Save password"}
      </button>
    </form>
  );
}
