import Link from "next/link";

interface PostCardProps {
  slug: string;
  title: string;
  excerpt: string;
  tags: string[];
  readingTime: number;
}

export function PostCard({ slug, title, excerpt, tags, readingTime }: PostCardProps) {
  return (
    <Link href={`/blog/${slug}`} style={{ textDecoration: "none", flex: "1 1 280px" }}>
      <article
        className="blog-post-row"
        style={{
          height: "100%",
          background: "var(--color-bg-surface)",
          border: "1px solid var(--color-border-subtle)",
          borderRadius: "14px",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          transition: "border-color 0.2s, transform 0.2s",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              style={{
                fontFamily: "var(--font-dm-mono)",
                fontSize: "9px",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--color-purple-light)",
                background: "var(--color-purple-dim)",
                padding: "2px 8px",
                borderRadius: "100px",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
        <h3
          style={{
            fontFamily: "var(--font-syne)",
            fontSize: "0.9375rem",
            fontWeight: 700,
            color: "var(--color-text)",
            margin: 0,
            lineHeight: 1.35,
            letterSpacing: "-0.01em",
            flex: 1,
          }}
        >
          {title}
        </h3>
        <p
          style={{
            fontSize: "0.8125rem",
            color: "var(--color-text-muted)",
            margin: 0,
            lineHeight: 1.6,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {excerpt}
        </p>
        <p
          style={{
            fontFamily: "var(--font-dm-mono)",
            fontSize: "11px",
            color: "var(--color-text-dim)",
            margin: 0,
          }}
        >
          {readingTime} min read →
        </p>
      </article>
    </Link>
  );
}
