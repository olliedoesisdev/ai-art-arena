const pulse: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--color-bg-surface) 25%, var(--color-bg-surface2) 50%, var(--color-bg-surface) 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.5s infinite",
  borderRadius: "8px",
};

export default function JoinLoading() {
  return (
    <div style={{ paddingTop: "56px", paddingBottom: "100px" }}>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div className="shell" style={{ maxWidth: "640px" }}>
        {/* Track toggle */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "48px" }}>
          <div style={{ ...pulse, height: "44px", flex: 1, borderRadius: "8px" }} />
          <div style={{ ...pulse, height: "44px", flex: 1, borderRadius: "8px" }} />
        </div>

        {/* Heading */}
        <div style={{ ...pulse, height: "44px", width: "320px", marginBottom: "16px" }} />
        <div style={{ ...pulse, height: "17px", width: "90%", marginBottom: "8px" }} />
        <div style={{ ...pulse, height: "17px", width: "75%", marginBottom: "40px" }} />

        {/* Form fields */}
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ marginBottom: "20px" }}>
            <div style={{ ...pulse, height: "11px", width: "100px", marginBottom: "8px" }} />
            <div style={{ ...pulse, height: "46px", width: "100%", borderRadius: "6px" }} />
          </div>
        ))}

        {/* Submit */}
        <div style={{ ...pulse, height: "52px", width: "100%", borderRadius: "6px", marginTop: "8px" }} />
      </div>
    </div>
  );
}
