const pulse: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--color-bg-surface) 25%, var(--color-bg-surface2) 50%, var(--color-bg-surface) 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.5s infinite",
  borderRadius: "8px",
};

export default function BlogPostLoading() {
  return (
    <div style={{ paddingTop: "56px", paddingBottom: "100px" }}>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div className="shell">
        <div style={{ maxWidth: "720px" }}>
          {/* Tags */}
          <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
            <div style={{ ...pulse, height: "20px", width: "72px", borderRadius: "100px" }} />
            <div style={{ ...pulse, height: "20px", width: "60px", borderRadius: "100px" }} />
            <div style={{ ...pulse, height: "20px", width: "80px", borderRadius: "100px" }} />
          </div>

          {/* Title */}
          <div style={{ ...pulse, height: "40px", width: "90%", marginBottom: "12px" }} />
          <div style={{ ...pulse, height: "40px", width: "70%", marginBottom: "24px" }} />

          {/* Excerpt */}
          <div style={{ ...pulse, height: "17px", width: "100%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "17px", width: "85%", marginBottom: "32px" }} />

          {/* Author row */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "48px", paddingBottom: "32px", borderBottom: "1px solid var(--color-border-subtle)" }}>
            <div style={{ ...pulse, width: "32px", height: "32px", borderRadius: "50%", flexShrink: 0 }} />
            <div>
              <div style={{ ...pulse, height: "12px", width: "100px", marginBottom: "6px" }} />
              <div style={{ ...pulse, height: "11px", width: "140px" }} />
            </div>
          </div>

          {/* Body sections */}
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ marginBottom: "32px" }}>
              <div style={{ ...pulse, height: "22px", width: i === 1 ? "55%" : "45%", marginBottom: "16px" }} />
              <div style={{ ...pulse, height: "15px", width: "100%", marginBottom: "8px" }} />
              <div style={{ ...pulse, height: "15px", width: "95%", marginBottom: "8px" }} />
              <div style={{ ...pulse, height: "15px", width: "80%" }} />
            </div>
          ))}

          {/* Code block */}
          <div style={{ ...pulse, height: "120px", width: "100%", borderRadius: "12px", marginBottom: "32px" }} />

          {/* Trailing paragraphs */}
          <div style={{ ...pulse, height: "15px", width: "100%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "15px", width: "90%", marginBottom: "8px" }} />
          <div style={{ ...pulse, height: "15px", width: "75%" }} />
        </div>
      </div>
    </div>
  );
}
