const pulse: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--color-bg-surface) 25%, var(--color-bg-surface2) 50%, var(--color-bg-surface) 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.5s infinite",
  borderRadius: "8px",
};

export default function ProcessLoading() {
  return (
    <div style={{ paddingTop: "56px", paddingBottom: "100px" }}>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div className="shell">
        {/* Header */}
        <div style={{ maxWidth: "680px", marginBottom: "72px" }}>
          <div style={{ ...pulse, height: "11px", width: "120px", marginBottom: "20px" }} />
          <div style={{ ...pulse, height: "52px", width: "420px", marginBottom: "12px" }} />
          <div style={{ ...pulse, height: "28px", width: "260px", marginBottom: "24px" }} />
          <div style={{ ...pulse, height: "17px", width: "100%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "17px", width: "85%" }} />
        </div>

        {/* Steps */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2px", marginBottom: "72px" }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ ...pulse, height: "90px", borderRadius: i === 1 ? "14px 14px 4px 4px" : i === 5 ? "4px 4px 14px 14px" : "4px" }} />
          ))}
        </div>

        {/* CTA */}
        <div style={{ borderTop: "1px solid var(--color-border-subtle)", paddingTop: "48px", display: "flex", gap: "32px", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ flex: 1 }}>
            <div style={{ ...pulse, height: "11px", width: "100px", marginBottom: "8px" }} />
            <div style={{ ...pulse, height: "15px", width: "80%", marginBottom: "6px" }} />
            <div style={{ ...pulse, height: "15px", width: "60%" }} />
          </div>
          <div style={{ ...pulse, height: "44px", width: "160px", borderRadius: "100px", flexShrink: 0 }} />
        </div>
      </div>
    </div>
  );
}
