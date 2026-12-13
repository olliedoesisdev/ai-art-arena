import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const alt = SITE_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// ImageResponse cannot read CSS custom properties; keep in step with globals.css.
const C = { bg: "#090909", text: "#f2f2ff", muted: "#9898b8", purple: "#a78bfa", purpleDim: "rgba(139,92,246,0.18)" };

/** Default share card for every page without its own. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: `radial-gradient(circle at 20% 10%, ${C.purpleDim}, ${C.bg} 60%)`,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 28, color: C.purple, letterSpacing: 6, textTransform: "uppercase", marginBottom: 24 }}>
          AI art &amp; photo contests
        </div>
        <div style={{ fontSize: 120, fontWeight: 800, color: C.text, letterSpacing: -4, lineHeight: 1 }}>{SITE_NAME}</div>
        <div style={{ fontSize: 40, color: C.muted, marginTop: 28 }}>{SITE_TAGLINE}</div>
      </div>
    ),
    size,
  );
}
