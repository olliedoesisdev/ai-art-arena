export function StepCard({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <div
      style={{
        background: "var(--color-bg-surface)",
        border: "1px solid var(--color-border-subtle)",
        borderRadius: "14px",
        padding: "28px",
        flex: "1 1 180px",
      }}
    >
      <p
        style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "11px",
          fontWeight: 700,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--color-purple-light)",
          margin: "0 0 12px",
        }}
      >
        {number}
      </p>
      <h3
        style={{
          fontFamily: "var(--font-syne)",
          fontSize: "1rem",
          fontWeight: 700,
          color: "var(--color-text)",
          margin: "0 0 8px",
          letterSpacing: "-0.01em",
        }}
      >
        {title}
      </h3>
      <p
        style={{
          fontSize: "0.875rem",
          color: "var(--color-text-muted)",
          margin: 0,
          lineHeight: 1.65,
        }}
      >
        {body}
      </p>
    </div>
  );
}
