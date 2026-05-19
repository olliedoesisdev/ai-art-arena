const pulse: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--color-bg-surface) 25%, var(--color-bg-surface2) 50%, var(--color-bg-surface) 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.5s infinite",
  borderRadius: "8px",
};

export default function VsVibeCodingLoading() {
  return (
    <div style={{ paddingTop: "56px", paddingBottom: "100px" }}>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div className="shell">
        {/* Header */}
        <div style={{ maxWidth: "720px", marginBottom: "72px" }}>
          <div style={{ ...pulse, height: "11px", width: "100px", marginBottom: "20px" }} />
          <div style={{ ...pulse, height: "52px", width: "460px", marginBottom: "24px" }} />
          <div style={{ ...pulse, height: "17px", width: "100%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "17px", width: "75%" }} />
        </div>

        {/* Comparison table */}
        <div style={{ marginBottom: "72px" }}>
          <div style={{ ...pulse, height: "28px", width: "140px", marginBottom: "24px" }} />
          <div style={{ ...pulse, height: "320px", borderRadius: "14px" }} />
        </div>

        {/* Why it matters */}
        <div style={{ maxWidth: "680px", marginBottom: "72px" }}>
          <div style={{ ...pulse, height: "28px", width: "260px", marginBottom: "16px" }} />
          <div style={{ ...pulse, height: "17px", width: "100%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "17px", width: "100%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "17px", width: "80%" }} />
        </div>

        {/* CTAs */}
        <div style={{ borderTop: "1px solid var(--color-border-subtle)", paddingTop: "48px", display: "flex", gap: "16px" }}>
          <div style={{ ...pulse, height: "44px", width: "220px", borderRadius: "100px" }} />
          <div style={{ ...pulse, height: "44px", width: "180px", borderRadius: "100px" }} />
        </div>
      </div>
    </div>
  );
}
