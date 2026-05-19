const pulse: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--color-bg-surface) 25%, var(--color-bg-surface2) 50%, var(--color-bg-surface) 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.5s infinite",
  borderRadius: "8px",
};

export default function BlogLoading() {
  return (
    <div style={{ paddingTop: "56px", paddingBottom: "100px" }}>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div className="shell">
        {/* Header */}
        <div style={{ maxWidth: "720px", marginBottom: "56px" }}>
          <div style={{ ...pulse, height: "11px", width: "80px", marginBottom: "20px" }} />
          <div style={{ ...pulse, height: "48px", width: "320px", marginBottom: "16px" }} />
          <div style={{ ...pulse, height: "17px", width: "90%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "17px", width: "70%" }} />
        </div>

        {/* Post list */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                ...pulse,
                height: "88px",
                borderRadius: i === 1 ? "14px 14px 4px 4px" : i === 5 ? "4px 4px 14px 14px" : "4px",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
