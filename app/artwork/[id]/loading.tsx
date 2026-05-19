const pulse: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--color-bg-surface) 25%, var(--color-bg-surface2) 50%, var(--color-bg-surface) 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.5s infinite",
  borderRadius: "8px",
};

export default function ArtworkLoading() {
  return (
    <div style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div className="shell">
        {/* Back nav */}
        <div style={{ ...pulse, height: "11px", width: "120px", marginBottom: "32px" }} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "48px" }}>
          {/* Left — image + prompt */}
          <div>
            <div style={{ ...pulse, aspectRatio: "1 / 1", borderRadius: "14px", width: "100%" }} />
            <div style={{ marginTop: "16px", ...pulse, height: "80px", borderRadius: "10px" }} />
          </div>

          {/* Right — info */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div>
              <div style={{ ...pulse, height: "22px", width: "140px", borderRadius: "100px", marginBottom: "12px" }} />
              <div style={{ ...pulse, height: "40px", width: "85%", marginBottom: "8px" }} />
              <div style={{ ...pulse, height: "40px", width: "60%" }} />
            </div>
            {/* Submitter */}
            <div style={{ ...pulse, height: "66px", borderRadius: "10px" }} />
            {/* Vote panel */}
            <div style={{ ...pulse, height: "120px", borderRadius: "12px" }} />
            {/* Comments */}
            <div>
              <div style={{ ...pulse, height: "11px", width: "80px", marginBottom: "16px" }} />
              {[1, 2, 3].map((i) => (
                <div key={i} style={{ ...pulse, height: "56px", borderRadius: "8px", marginBottom: "8px" }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
