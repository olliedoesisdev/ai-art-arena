import { createPublicClient } from "@/lib/supabase/server";

interface TickerVote {
  id: string;
  artwork_title: string;
  contest_number: number;
  user_name: string | null;
  user_id: string | null;
}

function TickerItem({ vote }: { vote: TickerVote }) {
  const who = vote.user_name ?? "anon";
  const isAnon = !vote.user_id;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "11px",
          color: isAnon ? "var(--color-text-dim)" : "var(--color-purple-light)",
          fontWeight: 500,
        }}
      >
        {who}
      </span>
      <span style={{ color: "var(--color-text-dim)", fontSize: "11px", fontFamily: "var(--font-dm-mono)" }}>
        voted for
      </span>
      <span
        style={{
          fontFamily: "var(--font-dm-mono)",
          fontSize: "11px",
          color: "var(--color-text)",
          fontWeight: 600,
        }}
      >
        &ldquo;{vote.artwork_title}&rdquo;
      </span>
      <span style={{ color: "var(--color-text-dim)", fontSize: "11px", fontFamily: "var(--font-dm-mono)" }}>
        · Contest #{vote.contest_number}
      </span>
      <span
        style={{
          color: "var(--color-border-mid)",
          fontSize: "11px",
          fontFamily: "var(--font-dm-mono)",
          margin: "0 16px",
        }}
      >
        /
      </span>
    </span>
  );
}

export async function VoteTicker() {
  const supabase = createPublicClient();

  const { data: votes } = await supabase
    .from("votes")
    .select(`
      id,
      user_id,
      artworks ( title ),
      contests ( contest_number ),
      users ( name )
    `)
    .order("created_at", { ascending: false })
    .limit(20);

  if (!votes || votes.length === 0) return null;

  const items: TickerVote[] = votes.map((v) => {
    const artwork = Array.isArray(v.artworks) ? v.artworks[0] : v.artworks;
    const contest = Array.isArray(v.contests) ? v.contests[0] : v.contests;
    const user = Array.isArray(v.users) ? v.users[0] : v.users;
    return {
      id: v.id,
      artwork_title: (artwork as { title: string } | null)?.title ?? "Unknown",
      contest_number: (contest as { contest_number: number } | null)?.contest_number ?? 0,
      user_name: (user as { name: string | null } | null)?.name ?? null,
      user_id: v.user_id,
    };
  });

  // Duplicate items so the marquee loops seamlessly
  const doubled = [...items, ...items];

  return (
    <div
      style={{
        width: "100%",
        height: "40px",
        background: "var(--color-bg-surface)",
        borderBottom: "1px solid var(--color-border-subtle)",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        position: "relative",
      }}
    >
      {/* Left fade */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: "60px",
          background: "linear-gradient(to right, var(--color-bg-surface), transparent)",
          zIndex: 1,
          pointerEvents: "none",
        }}
      />
      {/* Right fade */}
      <div
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          bottom: 0,
          width: "60px",
          background: "linear-gradient(to left, var(--color-bg-surface), transparent)",
          zIndex: 1,
          pointerEvents: "none",
        }}
      />

      <div className="vote-ticker-track">
        {doubled.map((vote, i) => (
          <TickerItem key={`${vote.id}-${i}`} vote={vote} />
        ))}
      </div>
    </div>
  );
}
