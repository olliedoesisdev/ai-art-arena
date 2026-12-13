"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { castVote } from "@/app/actions/vote";
import type { ContestPhase } from "@/lib/contests";
import { trackEvent } from "@/lib/gtag";

interface EntryVotePanelProps {
  entryId: string;
  entryTitle: string;
  phase: ContestPhase;
  voteCount: number;
  /** The entry the viewer voted for in this contest, if any. */
  votedEntryId: string | null;
  signedIn: boolean;
  signInHref: string;
  contestHref: string;
}

export function EntryVotePanel({
  entryId,
  entryTitle,
  phase,
  voteCount,
  votedEntryId,
  signedIn,
  signInHref,
  contestHref,
}: EntryVotePanelProps) {
  const router = useRouter();
  const [voted, setVoted] = useState(votedEntryId);
  const [count, setCount] = useState(voteCount);
  const [isPending, startTransition] = useTransition();

  const live = phase === "active";

  function vote() {
    if (!signedIn) {
      router.push(signInHref);
      return;
    }
    startTransition(async () => {
      const result = await castVote({ entryId });
      if (result.ok) {
        setVoted(entryId);
        setCount(result.voteCount);
        trackEvent("vote_submitted", { entry_id: entryId });
        toast.success(`Voted for "${entryTitle}"`);
        return;
      }
      toast.error(result.message);
      if (result.code === "ALREADY_VOTED") router.refresh();
    });
  }

  return (
    <div className="panel">
      <p className="eyebrow">{live ? "Votes so far" : "Final votes"}</p>
      <p style={{ fontFamily: "var(--font-dm-mono)", fontSize: "2rem", fontWeight: 500, color: "var(--color-text)", margin: "0 0 16px" }}>
        {count.toLocaleString()}
      </p>

      {live && voted === null && (
        <button type="button" className="btn btn-primary" onClick={vote} disabled={isPending} style={{ width: "100%" }}>
          {isPending ? "Saving..." : signedIn ? "Vote for this entry" : "Sign in to vote"}
        </button>
      )}
      {live && voted === entryId && <div className="notice notice-success" style={{ margin: 0 }}>You voted for this entry.</div>}
      {live && voted !== null && voted !== entryId && (
        <div className="notice" style={{ margin: 0 }}>
          You already voted in this contest.{" "}
          <Link href={contestHref} className="link-inline">See your pick</Link>
        </div>
      )}
      {phase === "upcoming" && <div className="notice" style={{ margin: 0 }}>Voting has not opened yet.</div>}
      {phase === "archived" && <div className="notice" style={{ margin: 0 }}>This contest has ended.</div>}
    </div>
  );
}
