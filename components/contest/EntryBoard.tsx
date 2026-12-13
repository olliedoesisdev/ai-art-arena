"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { castVote } from "@/app/actions/vote";
import { paths } from "@/lib/urls";
import type { ContestPhase } from "@/lib/contests";
import type { Entry } from "@/lib/data/contests";
import { trackEvent } from "@/lib/gtag";

interface EntryBoardProps {
  contestId: string;
  phase: ContestPhase;
  entries: Entry[];
  initialVotedEntryId: string | null;
  signedIn: boolean;
  /** Where to send signed-out visitors who try to vote. */
  signInHref: string;
}

const ACCENTS = [0, 1, 2, 3, 4, 5].map((i) => ({
  color: `var(--color-card-accent-${i})`,
  border: `var(--color-card-accent-${i}-border)`,
  shadow: `var(--color-card-accent-${i}-shadow)`,
  dim: `var(--color-card-accent-${i}-dim)`,
}));

const RANK_COLORS = ["var(--color-status-warning)", "var(--color-rank-silver)", "var(--color-rank-bronze)"];

/**
 * Contest entries plus live rankings. One Realtime channel per contest keeps
 * every card and the sidebar in step; Realtime only delivers rows the
 * visitor's RLS policies let them read.
 */
export function EntryBoard({ contestId, phase, entries, initialVotedEntryId, signedIn, signInHref }: EntryBoardProps) {
  const router = useRouter();
  const [votedId, setVotedId] = useState<string | null>(initialVotedEntryId);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(entries.map((e) => [e.id, e.voteCount])),
  );

  const live = phase === "active";

  useEffect(() => {
    if (!live) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`contest-${contestId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "entries", filter: `contest_id=eq.${contestId}` },
        (payload) => {
          const row = payload.new as { id: string; vote_count: number };
          setCounts((prev) => (row.id in prev ? { ...prev, [row.id]: row.vote_count } : prev));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [contestId, live]);

  const totalVotes = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const topCount = Math.max(0, ...Object.values(counts));
  const showResults = votedId !== null || phase === "archived";
  const canVote = live && votedId === null;

  const ranked = useMemo(
    () => [...entries].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0)),
    [entries, counts],
  );

  function vote(entry: Entry) {
    if (!signedIn) {
      router.push(signInHref);
      return;
    }
    if (!canVote || isPending) return;

    setPendingId(entry.id);
    startTransition(async () => {
      const result = await castVote({ entryId: entry.id });
      setPendingId(null);
      if (result.ok) {
        setVotedId(entry.id);
        setCounts((prev) => ({ ...prev, [entry.id]: Math.max(result.voteCount, (prev[entry.id] ?? 0) + 1) }));
        trackEvent("vote_submitted", { contest_id: contestId, entry_id: entry.id });
        toast.success(`Voted for "${entry.title}"`);
        return;
      }
      toast.error(result.message);
      if (result.code === "ALREADY_VOTED") router.refresh();
      if (result.code === "SIGNED_OUT") router.push(signInHref);
    });
  }

  if (entries.length === 0) {
    return (
      <div className="panel" style={{ textAlign: "center", padding: "64px 20px" }}>
        <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--color-text-muted)" }}>
          {phase === "upcoming"
            ? "Entries appear here once they are approved."
            : "There are no entries in this contest."}
        </p>
      </div>
    );
  }

  const votedEntry = votedId ? entries.find((e) => e.id === votedId) : null;

  return (
    <>
      {votedEntry && live && (
        <div className="notice notice-success animate-slide-down" role="status">
          You voted for <strong style={{ color: "var(--color-text)" }}>{votedEntry.title}</strong>. Results update live.
        </div>
      )}

      <div className={`contest-layout${live || phase === "archived" ? " has-sidebar" : ""}`}>
        <div className="entry-grid">
          {entries.map((entry, index) => {
            const accent = ACCENTS[index % ACCENTS.length];
            const count = counts[entry.id] ?? 0;
            const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            const isMine = entry.id === votedId;
            const isTop = showResults && count === topCount && topCount > 0;
            const byline = entry.submitter?.displayName ?? entry.submitter?.username ?? null;

            return (
              <article
                key={entry.id}
                className="animate-card"
                style={
                  {
                    "--card-delay": `${Math.min(index, 10) * 60}ms`,
                    background: "var(--color-bg-surface)",
                    border: `1.5px solid ${isMine ? accent.color : "var(--color-border-subtle)"}`,
                    boxShadow: isMine ? `0 12px 40px ${accent.shadow}` : "none",
                    borderRadius: "14px",
                    overflow: "hidden",
                  } as React.CSSProperties
                }
              >
                <Link href={paths.entry(entry.id)} className="group" style={{ display: "block" }}>
                  <div className="relative aspect-square overflow-hidden">
                    <Image
                      src={entry.imageUrl}
                      alt={entry.description ? `${entry.title}: ${entry.description}` : entry.title}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      priority={index < 2}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {(isMine || isTop) && (
                      <span
                        className="pill"
                        style={{
                          position: "absolute",
                          top: "10px",
                          right: "10px",
                          background: isMine ? accent.color : "var(--color-status-warning)",
                          borderColor: "transparent",
                          color: "var(--color-bg-base)",
                        }}
                      >
                        {isMine ? "Your vote" : phase === "archived" ? "Winner" : "Leading"}
                      </span>
                    )}
                  </div>
                </Link>

                <div style={{ padding: "14px 16px 16px" }}>
                  <h3
                    style={{
                      fontFamily: "var(--font-syne)",
                      fontWeight: 700,
                      fontSize: "1rem",
                      letterSpacing: "-0.01em",
                      color: "var(--color-text)",
                      margin: "0 0 4px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {entry.title}
                  </h3>

                  {byline && entry.submitter?.username ? (
                    <Link
                      href={paths.profile(entry.submitter.username)}
                      style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-muted)", textDecoration: "none" }}
                    >
                      by {byline}
                    </Link>
                  ) : (
                    <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-dim)" }}>
                      Curated entry
                    </span>
                  )}

                  {showResults && (
                    <div style={{ marginTop: "12px" }}>
                      <div style={{ height: "3px", background: "var(--color-bg-surface3)", borderRadius: "2px", overflow: "hidden" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${pct}%`,
                            background: isMine ? accent.color : isTop ? "var(--color-status-warning)" : "var(--color-purple)",
                            transition: "width 0.6s ease",
                          }}
                        />
                      </div>
                      <div
                        style={{
                          marginTop: "6px",
                          display: "flex",
                          justifyContent: "space-between",
                          fontFamily: "var(--font-dm-mono)",
                          fontSize: "11px",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        <span>{count.toLocaleString()} {count === 1 ? "vote" : "votes"}</span>
                        <span>{pct}%</span>
                      </div>
                    </div>
                  )}

                  {live && votedId === null && (
                    <button
                      type="button"
                      className="btn"
                      onClick={() => vote(entry)}
                      disabled={isPending}
                      aria-label={`Vote for ${entry.title}`}
                      style={{ width: "100%", marginTop: "12px", borderRadius: "8px" }}
                    >
                      {pendingId === entry.id ? "Saving..." : signedIn ? "Vote" : "Sign in to vote"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {(live || phase === "archived") && (
          <aside className="contest-sidebar panel" aria-label="Rankings" style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "16px" }}>
              <p className="eyebrow" style={{ margin: 0 }}>{live ? "Live rankings" : "Final rankings"}</p>
              <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", color: "var(--color-text-dim)" }}>
                {totalVotes.toLocaleString()} votes
              </span>
            </div>
            <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "10px" }}>
              {ranked.map((entry, i) => {
                const count = counts[entry.id] ?? 0;
                const width = topCount > 0 ? (count / topCount) * 100 : 0;
                const color = RANK_COLORS[i] ?? "var(--color-text-dim)";
                return (
                  <li key={entry.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "5px" }}>
                      <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "11px", fontWeight: 700, color, width: "16px", textAlign: "right" }}>
                        {i + 1}
                      </span>
                      <span style={{ flex: 1, fontSize: "12px", color: "var(--color-text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {entry.title}
                      </span>
                      <span style={{ fontFamily: "var(--font-dm-mono)", fontSize: "12px", color: i === 0 ? color : "var(--color-text-muted)" }}>
                        {count.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ height: "3px", marginLeft: "26px", background: "var(--color-bg-surface3)", borderRadius: "2px", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${width}%`, background: i < 3 ? color : "var(--color-border-mid)", transition: "width 0.6s ease" }} />
                    </div>
                  </li>
                );
              })}
            </ol>
          </aside>
        )}
      </div>
    </>
  );
}
