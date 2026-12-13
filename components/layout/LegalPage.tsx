import Link from "next/link";
import { paths } from "@/lib/urls";

export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <div className="animate-page" style={{ paddingTop: "64px", paddingBottom: "100px" }}>
      <div className="shell" style={{ maxWidth: "720px" }}>
        <p className="eyebrow">Legal</p>
        <h1 className="page-title">{title}</h1>
        <p style={{ fontSize: "0.8125rem", color: "var(--color-text-muted)", marginBottom: "48px" }}>Last updated: {updated}</p>
        {sections.map(({ heading, body }) => (
          <section key={heading} style={{ marginBottom: "32px" }}>
            <h2 className="section-title" style={{ marginBottom: "10px" }}>{heading}</h2>
            <p style={{ fontSize: "0.9375rem", color: "var(--color-text-muted)", lineHeight: 1.7, margin: 0 }}>{body}</p>
          </section>
        ))}
        <Link href={paths.home()} className="link-inline" style={{ fontSize: "0.875rem" }}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
