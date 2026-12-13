"use client";

import { useActionState, useState } from "react";
import { setUsername, type UsernameFormState } from "./actions";
import { errorNoticeStyle } from "@/components/auth/formStyles";

const VALID = /^[a-zA-Z0-9_-]{3,30}$/;

export function UsernameForm({ next }: { next: string }) {
  const [value, setValue] = useState("");
  const [state, formAction, pending] = useActionState<UsernameFormState, FormData>(setUsername, {});
  const isValid = VALID.test(value);
  const disabled = !isValid || pending;

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <input type="hidden" name="next" value={next} />
      <div style={{ position: "relative" }}>
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "18px",
            top: "50%",
            transform: "translateY(-50%)",
            fontFamily: "var(--font-dm-mono)",
            fontSize: "1rem",
            color: "var(--color-text-muted)",
            pointerEvents: "none",
          }}
        >
          @
        </span>
        <label htmlFor="username" className="sr-only">Handle</label>
        <input
          id="username"
          name="username"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="yourhandle"
          minLength={3}
          maxLength={30}
          pattern="[a-zA-Z0-9_\-]{3,30}"
          autoFocus
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={pending}
          aria-describedby="username-hint"
          style={{
            width: "100%",
            background: "var(--color-bg-surface2)",
            border: `1px solid ${state.error ? "var(--color-status-error)" : isValid ? "var(--color-border-strong)" : "var(--color-border-mid)"}`,
            borderRadius: "10px",
            padding: "14px 18px 14px 32px",
            fontSize: "1rem",
            color: "var(--color-text)",
            outline: "none",
            fontFamily: "var(--font-dm-mono)",
            letterSpacing: "0.02em",
            boxSizing: "border-box",
          }}
        />
      </div>

      <p id="username-hint" style={{ fontSize: "0.75rem", color: "var(--color-text-dim)", fontFamily: "var(--font-dm-mono)", margin: 0 }}>
        Letters, numbers, underscores, hyphens. 3-30 characters.
      </p>

      {state.error && <div role="alert" style={errorNoticeStyle}>{state.error}</div>}

      <button
        type="submit"
        disabled={disabled}
        style={{
          padding: "14px 24px",
          background: disabled ? "var(--color-purple-dim)" : "var(--color-purple)",
          border: "none",
          borderRadius: "10px",
          fontSize: "0.9375rem",
          fontWeight: 700,
          color: disabled ? "var(--color-text-dim)" : "var(--color-text)",
          cursor: disabled ? "not-allowed" : "pointer",
          fontFamily: "var(--font-syne)",
        }}
      >
        {pending ? "Saving..." : "Set my handle →"}
      </button>
    </form>
  );
}
