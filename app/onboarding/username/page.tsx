"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";

const VALID = /^[a-zA-Z0-9_-]{3,30}$/;

export default function ChooseUsernamePage() {
  const { update } = useSession();
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState<"idle" | "checking" | "submitting" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const isValid = VALID.test(username);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setStatus("submitting");
    setErrorMsg("");

    const res = await fetch("/api/v1/username", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });

    if (res.ok) {
      // Hard navigate so the middleware gets a fresh JWT with username populated.
      // router.replace is client-side and the cookie won't update before the
      // onboarding guard runs, causing an immediate redirect back here.
      await update({ username });
      window.location.href = "/";
      return;
    } else {
      const data = (await res.json()) as { error?: string };
      setErrorMsg(data.error ?? "Something went wrong. Please try again.");
      setStatus("error");
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "var(--color-bg-surface2)",
    border: `1px solid ${errorMsg ? "var(--color-status-error)" : isValid && username ? "var(--color-border-strong)" : "var(--color-border-mid)"}`,
    borderRadius: "10px",
    padding: "14px 18px",
    fontSize: "1rem",
    color: "var(--color-text)",
    outline: "none",
    fontFamily: "var(--font-dm-mono)",
    letterSpacing: "0.02em",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 24px",
      }}
    >
      <div style={{ width: "100%", maxWidth: "420px" }}>
        <p
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "var(--color-purple-light)",
            marginBottom: "12px",
          }}
        >
          One last thing
        </p>
        <h1
          style={{
            fontFamily: "var(--font-syne)",
            fontWeight: 800,
            fontSize: "2rem",
            color: "var(--color-text)",
            letterSpacing: "-0.03em",
            margin: "0 0 8px",
          }}
        >
          Choose your handle
        </h1>
        <p
          style={{
            fontSize: "0.9375rem",
            color: "var(--color-text-muted)",
            lineHeight: 1.6,
            margin: "0 0 36px",
          }}
        >
          This is how you appear on comments and your profile. You can change it later.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: "18px",
                top: "50%",
                transform: "translateY(-50%)",
                fontFamily: "var(--font-dm-mono)",
                fontSize: "1rem",
                color: "var(--color-text-muted)",
                pointerEvents: "none",
                userSelect: "none",
              }}
            >
              @
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setStatus("idle");
                setErrorMsg("");
              }}
              placeholder="yourhandle"
              minLength={3}
              maxLength={30}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              disabled={status === "submitting"}
              style={{ ...inputStyle, paddingLeft: "32px" }}
            />
          </div>

          <p
            style={{
              fontSize: "0.75rem",
              color: "var(--color-text-dim)",
              fontFamily: "var(--font-dm-mono)",
              margin: 0,
            }}
          >
            Letters, numbers, underscores, hyphens. 3-30 characters.
          </p>

          {errorMsg && (
            <div
              style={{
                background: "rgba(248,113,113,0.06)",
                border: "1px solid rgba(248,113,113,0.2)",
                borderRadius: "8px",
                padding: "10px 14px",
                fontSize: "0.8125rem",
                color: "var(--color-status-error)",
              }}
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={!isValid || status === "submitting"}
            style={{
              padding: "14px 24px",
              background: !isValid || status === "submitting" ? "var(--color-purple-dim)" : "var(--color-purple)",
              border: "none",
              borderRadius: "10px",
              fontSize: "0.9375rem",
              fontWeight: 700,
              color: !isValid || status === "submitting" ? "var(--color-text-dim)" : "var(--color-text)",
              cursor: !isValid || status === "submitting" ? "not-allowed" : "pointer",
              transition: "background 0.15s, color 0.15s",
              fontFamily: "var(--font-syne)",
              letterSpacing: "-0.01em",
            }}
          >
            {status === "submitting" ? "Saving..." : "Set my handle →"}
          </button>
        </form>
      </div>
    </div>
  );
}
