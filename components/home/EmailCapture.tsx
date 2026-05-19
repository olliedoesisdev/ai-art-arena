"use client";

import { useState } from "react";

export function EmailCapture() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || state === "loading") return;
    setState("loading");
    try {
      const res = await fetch("/api/v1/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setState("success");
        setEmail("");
      } else {
        setState("error");
      }
    } catch {
      setState("error");
    }
  }

  if (state === "success") {
    return (
      <p
        style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "13px",
          color: "var(--color-status-success)",
          margin: 0,
        }}
      >
        You are in. New posts land in your inbox.
      </p>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "flex",
        gap: "8px",
        justifyContent: "center",
        flexWrap: "wrap",
      }}
    >
      <input
        type="email"
        required
        placeholder="your@email.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{
          background: "var(--color-bg-surface2)",
          border: "1px solid var(--color-border-mid)",
          borderRadius: "100px",
          padding: "11px 20px",
          fontSize: "0.9375rem",
          color: "var(--color-text)",
          fontFamily: "var(--font-dm-mono)",
          outline: "none",
          width: "260px",
        }}
      />
      <button
        type="submit"
        disabled={state === "loading"}
        style={{
          background: "var(--color-purple)",
          color: "#fff",
          fontFamily: "var(--font-syne)",
          fontSize: "0.9375rem",
          fontWeight: 700,
          padding: "11px 24px",
          borderRadius: "100px",
          border: "none",
          cursor: state === "loading" ? "not-allowed" : "pointer",
          opacity: state === "loading" ? 0.7 : 1,
          letterSpacing: "-0.01em",
        }}
      >
        {state === "loading" ? "Subscribing..." : "Follow the build"}
      </button>
      {state === "error" && (
        <p
          style={{
            width: "100%",
            textAlign: "center",
            fontFamily: "var(--font-dm-mono)",
            fontSize: "12px",
            color: "var(--color-status-error)",
            margin: "4px 0 0",
          }}
        >
          Something went wrong. Try again.
        </p>
      )}
    </form>
  );
}
