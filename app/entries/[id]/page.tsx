import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getEntry, getViewerVote } from "@/lib/data/contests";
import { getViewer } from "@/lib/auth/viewer";
import { CONTEST_TYPE_LABEL, contestTitle } from "@/lib/contests";
import { absoluteUrl, paths } from "@/lib/urls";
import { SITE_NAME } from "@/lib/site";
import { EntryVotePanel } from "@/components/contest/EntryVotePanel";

type Props = { params: Promise<{ id: string }> };

const idSchema = z.uuid();

async function loadEntry(params: Props["params"]) {
  const parsed = idSchema.safeParse((await params).id);
  return parsed.success ? getEntry(parsed.data) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadEntry(params);
  if (!entry) return { title: `Entry not found | ${SITE_NAME}` };

  const by = entry.submitter?.displayName ?? entry.submitter?.username;
  const title = `${entry.title}${by ? ` by ${by}` : ""} | ${SITE_NAME}`;
  const description =
    entry.description ?? `An entry in ${CONTEST_TYPE_LABEL[entry.contest.type]} contest #${entry.contest.contestNumber} on ${SITE_NAME}.`;
  const url = absoluteUrl(paths.entry(entry.id));

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, type: "article", images: [{ url: entry.imageUrl, alt: entry.title }] },
    twitter: { card: "summary_large_image", title, description, images: [entry.imageUrl] },
  };
}

export default async function EntryPage({ params }: Props) {
  const entry = await loadEntry(params);
  if (!entry) notFound();

  const viewer = await getViewer();
  const votedEntryId = await getViewerVote(entry.contest.id, viewer?.id ?? null);
  const contestHref = paths.contest(entry.contest.contestNumber);
  const by = entry.submitter?.displayName ?? entry.submitter?.username ?? null;

  return (
    <div className="animate-page" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="shell">
        <Link href={contestHref} className="link-inline" style={{ fontSize: "0.8125rem" }}>
          Back to {contestTitle(entry.contest)}
        </Link>

        <div className="grid-artwork-detail" style={{ marginTop: "24px" }}>
          <div className="relative aspect-square overflow-hidden" style={{ borderRadius: "14px", background: "var(--color-bg-surface)" }}>
            <Image
              src={entry.imageUrl}
              alt={entry.description ? `${entry.title}: ${entry.description}` : entry.title}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 55vw"
              className="object-contain"
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div>
              <p className="eyebrow">
                {CONTEST_TYPE_LABEL[entry.contest.type]} contest #{entry.contest.contestNumber}
              </p>
              <h1 className="page-title" style={{ fontSize: "clamp(1.75rem, 4vw, 2.5rem)" }}>{entry.title}</h1>
              {by && entry.submitter?.username ? (
                <p style={{ margin: 0, color: "var(--color-text-muted)" }}>
                  by{" "}
                  <Link href={paths.profile(entry.submitter.username)} className="link-inline">
                    {by}
                  </Link>
                </p>
              ) : (
                <p style={{ margin: 0, color: "var(--color-text-dim)" }}>Curated entry</p>
              )}
            </div>

            {entry.description && (
              <p style={{ margin: 0, color: "var(--color-text-muted)", lineHeight: 1.65, whiteSpace: "pre-line" }}>
                {entry.description}
              </p>
            )}

            <EntryVotePanel
              entryId={entry.id}
              entryTitle={entry.title}
              phase={entry.contest.phase}
              voteCount={entry.voteCount}
              votedEntryId={votedEntryId}
              signedIn={viewer !== null}
              signInHref={paths.signIn(paths.entry(entry.id))}
              contestHref={contestHref}
            />

            <Link href={contestHref} className="btn btn-ghost" style={{ alignSelf: "flex-start" }}>
              See every entry
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
