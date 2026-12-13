import { ImageResponse } from "next/og";
import { createPublicClient } from "@/lib/supabase/server";
import { publicObjectUrl } from "@/lib/storage";
import { CONTEST_TYPE_LABEL, PHASE_LABEL, parseContestNumber, toContestType, toPhase } from "@/lib/contests";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} contest`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// ImageResponse renders outside the browser and cannot read CSS custom
// properties, so the palette is repeated here. Keep in step with globals.css.
const C = {
  bg: "#090909",
  surface: "#111111",
  text: "#f2f2ff",
  muted: "#9898b8",
  purple: "#a78bfa",
  gold: "#fbbf24",
};

/** Share card: the leading (or winning) entry plus the contest name. Anonymous read, published contests only. */
export default async function Image({ params }: { params: Promise<{ number: string }> }) {
  const contestNumber = parseContestNumber((await params).number);
  const supabase = createPublicClient();

  const { data: contest } = contestNumber
    ? await supabase
        .from("contests")
        .select("title, contest_type, contest_phase, entries(title, public_path, vote_count)")
        .eq("contest_number", contestNumber)
        .eq("entries.status", "approved")
        .order("vote_count", { referencedTable: "entries", ascending: false })
        .limit(1, { referencedTable: "entries" })
        .maybeSingle()
    : { data: null };

  const top = contest?.entries?.[0];
  const imageUrl = publicObjectUrl("entries", top?.public_path);
  const phase = toPhase(contest?.contest_phase);
  const typeLabel = CONTEST_TYPE_LABEL[toContestType(contest?.contest_type)];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.bg, fontFamily: "sans-serif" }}>
        <div style={{ width: "560px", height: "630px", display: "flex", background: C.surface }}>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img
            <img src={imageUrl} alt="" width={560} height={630} style={{ objectFit: "cover" }} />
          )}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "56px" }}>
          <div style={{ fontSize: 22, color: C.purple, letterSpacing: 4, textTransform: "uppercase", marginBottom: 20 }}>{SITE_NAME}</div>
          <div style={{ fontSize: 24, color: C.muted, marginBottom: 12 }}>
            {contest ? `${typeLabel} contest #${contestNumber} · ${PHASE_LABEL[phase]}` : "Contest"}
          </div>
          <div style={{ fontSize: 52, fontWeight: 800, color: C.text, lineHeight: 1.1, marginBottom: 32 }}>
            {contest?.title ?? "Vote on the art"}
          </div>
          {top && (
            <div style={{ display: "flex", fontSize: 26, color: phase === "archived" ? C.gold : C.muted }}>
              {phase === "archived" ? "Winner: " : "Leading: "}
              {top.title} · {top.vote_count.toLocaleString()} votes
            </div>
          )}
        </div>
      </div>
    ),
    size,
  );
}
