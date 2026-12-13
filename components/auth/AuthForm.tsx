"use client";

import { useActionState, useState } from "react";
import {
  requestPasswordReset,
  sendMagicLink,
  signInWithGitHub,
  signInWithPassword,
  signUp,
  type AuthFormState,
} from "@/app/signin/actions";
import {
  errorNoticeStyle,
  inputStyle,
  labelStyle,
  linkButtonStyle,
  primaryButtonStyle,
  successNoticeStyle,
} from "./formStyles";

type Mode = "signin" | "signup" | "magic" | "reset";

const ACTIONS: Record<Mode, (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>> = {
  signin: signInWithPassword,
  signup: signUp,
  magic: sendMagicLink,
  reset: requestPasswordReset,
};

const SUBMIT_LABEL: Record<Mode, [idle: string, pending: string]> = {
  signin: ["Sign in", "Signing in..."],
  signup: ["Create account", "Creating account..."],
  magic: ["Email me a sign-in link", "Sending..."],
  reset: ["Send reset link", "Sending..."],
};

interface AuthFormProps {
  next: string;
  defaultMode: "signin" | "signup";
  initialError?: string;
}

export function AuthForm({ next, defaultMode, initialError }: AuthFormProps) {
  const [mode, setMode] = useState<Mode>(defaultMode);
  // Keyed by mode so switching modes resets the form state and messages.
  return (
    <div>
      <Tabs mode={mode} onChange={setMode} />
      <ModeForm key={mode} mode={mode} next={next} onModeChange={setMode} initialError={initialError} />
      <GitHubButton next={next} />
    </div>
  );
}

function Tabs({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const active = mode === "signup" ? "signup" : "signin";
  return (
    <div
      role="tablist"
      style={{
        display: "flex",
        background: "var(--color-bg-surface2)",
        borderRadius: "8px",
        padding: "4px",
        marginBottom: "28px",
      }}
    >
      {(["signin", "signup"] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={active === t}
          onClick={() => onChange(t)}
          style={{
            flex: 1,
            padding: "8px",
            border: "none",
            borderRadius: "6px",
            fontSize: "0.875rem",
            fontWeight: 600,
            cursor: "pointer",
            background: active === t ? "var(--color-purple)" : "transparent",
            color: active === t ? "var(--color-bg-base)" : "var(--color-text-muted)",
            transition: "all 0.15s",
          }}
        >
          {t === "signin" ? "Sign in" : "Sign up"}
        </button>
      ))}
    </div>
  );
}

function ModeForm({
  mode,
  next,
  onModeChange,
  initialError,
}: {
  mode: Mode;
  next: string;
  onModeChange: (m: Mode) => void;
  initialError?: string;
}) {
  const [state, formAction, pending] = useActionState(ACTIONS[mode], {
    error: mode === "signin" ? initialError : undefined,
  });
  const needsPassword = mode === "signin" || mode === "signup";
  const [idleLabel, pendingLabel] = SUBMIT_LABEL[mode];

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <input type="hidden" name="next" value={next} />

      {state.error && <div role="alert" style={errorNoticeStyle}>{state.error}</div>}
      {state.message && <div role="status" style={successNoticeStyle}>{state.message}</div>}

      {(mode === "magic" || mode === "reset") && (
        <p style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", margin: 0, lineHeight: 1.6 }}>
          {mode === "magic"
            ? "We will email you a one-time link. No password needed."
            : "Enter your account email and we will send a link to set a new password."}
        </p>
      )}

      <div>
        <label htmlFor="email" style={labelStyle}>Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          style={inputStyle}
        />
      </div>

      {needsPassword && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px" }}>
            <label htmlFor="password" style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
            {mode === "signin" && (
              <button type="button" onClick={() => onModeChange("reset")} style={{ ...linkButtonStyle, color: "var(--color-text-muted)", fontWeight: 400, fontSize: "0.75rem" }}>
                Forgot password?
              </button>
            )}
          </div>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "signup" ? 8 : undefined}
            maxLength={72}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"}
            style={inputStyle}
          />
        </div>
      )}

      <button type="submit" disabled={pending} style={primaryButtonStyle(pending)}>
        {pending ? pendingLabel : idleLabel}
      </button>

      <p style={{ textAlign: "center", fontSize: "0.8125rem", color: "var(--color-text-muted)", margin: "4px 0 0" }}>
        {mode === "signin" && (
          <button type="button" onClick={() => onModeChange("magic")} style={linkButtonStyle}>
            Email me a sign-in link instead
          </button>
        )}
        {mode === "signup" && (
          <>Already have an account?{" "}
            <button type="button" onClick={() => onModeChange("signin")} style={linkButtonStyle}>Sign in</button>
          </>
        )}
        {(mode === "magic" || mode === "reset") && (
          <button type="button" onClick={() => onModeChange("signin")} style={linkButtonStyle}>
            Back to password sign-in
          </button>
        )}
      </p>
    </form>
  );
}

function GitHubButton({ next }: { next: string }) {
  return (
    <form
      action={signInWithGitHub}
      style={{ marginTop: "24px", paddingTop: "24px", borderTop: "1px solid var(--color-border-subtle)" }}
    >
      <input type="hidden" name="next" value={next} />
      <button
        type="submit"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
          width: "100%",
          padding: "10px",
          background: "var(--color-bg-surface3)",
          border: "1px solid var(--color-border-mid)",
          borderRadius: "8px",
          color: "var(--color-text)",
          fontSize: "0.875rem",
          fontWeight: 500,
          cursor: "pointer",
        }}
      >
        <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
        Continue with GitHub
      </button>
    </form>
  );
}
