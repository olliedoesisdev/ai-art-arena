import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/lib/blog";

export const runtime = "edge";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return new Response("Not found", { status: 404 });
  }

  const tags = post.tags.slice(0, 3);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          background: "#08080e",
          fontFamily: "system-ui, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Purple orb top-right */}
        <div
          style={{
            position: "absolute",
            top: "-140px",
            right: "-100px",
            width: "600px",
            height: "600px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(139,92,246,0.16) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        {/* Purple orb bottom-left */}
        <div
          style={{
            position: "absolute",
            bottom: "-120px",
            left: "-80px",
            width: "400px",
            height: "400px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(139,92,246,0.09) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        {/* Left accent bar */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "4px",
            height: "100%",
            background:
              "linear-gradient(to bottom, #8b5cf6 0%, rgba(139,92,246,0.2) 100%)",
          }}
        />

        {/* Content */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 80px 56px 80px",
          }}
        >
          {/* Top: eyebrow */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: "#8b5cf6",
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#a78bfa",
              }}
            >
              Directed Output — Build Log
            </span>
          </div>

          {/* Middle: title */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "24px",
            }}
          >
            {/* Tags */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {tags.map((tag) => (
                <div
                  key={tag}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    background: "rgba(139,92,246,0.12)",
                    border: "1px solid rgba(139,92,246,0.25)",
                    borderRadius: "100px",
                    padding: "5px 14px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color: "#a78bfa",
                    }}
                  >
                    {tag}
                  </span>
                </div>
              ))}
            </div>

            {/* Title */}
            <div
              style={{
                fontSize: post.title.length > 60 ? "36px" : post.title.length > 40 ? "42px" : "48px",
                fontWeight: 800,
                color: "#eeeeff",
                letterSpacing: "-0.03em",
                lineHeight: 1.1,
                maxWidth: "960px",
              }}
            >
              {post.title}
            </div>
          </div>

          {/* Bottom: author + reading time + site */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              {/* Author avatar placeholder */}
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  background: "rgba(139,92,246,0.2)",
                  border: "1px solid rgba(139,92,246,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "16px",
                    fontWeight: 700,
                    color: "#a78bfa",
                  }}
                >
                  O
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <span
                  style={{
                    fontSize: "15px",
                    fontWeight: 600,
                    color: "#eeeeff",
                    letterSpacing: "-0.01em",
                  }}
                >
                  Oliver White
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#7878a0",
                    letterSpacing: "0.02em",
                  }}
                >
                  {post.readingTime} min read
                </span>
              </div>
            </div>

            <span
              style={{
                fontSize: "13px",
                fontWeight: 600,
                color: "#3a3a58",
                letterSpacing: "0.04em",
              }}
            >
              olliedoesis.dev/blog
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
