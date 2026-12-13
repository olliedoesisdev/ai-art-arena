import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/server";
import { absoluteUrl, paths } from "@/lib/urls";
import { toPhase } from "@/lib/contests";

export const revalidate = 3600;

/** Public pages only. Anonymous RLS already hides drafts and unapproved entries. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createPublicClient();
  const { data: contests } = await supabase
    .from("contests")
    .select("contest_number, end_date, updated_at, contest_phase")
    .order("contest_number", { ascending: false });

  const contestUrls: MetadataRoute.Sitemap = (contests ?? []).map((c) => {
    const phase = toPhase(c.contest_phase);
    return {
      url: absoluteUrl(paths.contest(c.contest_number)),
      lastModified: new Date(phase === "archived" ? c.end_date : c.updated_at),
      changeFrequency: phase === "archived" ? "never" : "hourly",
      priority: phase === "active" ? 0.9 : 0.6,
    };
  });

  const now = new Date();
  return [
    { url: absoluteUrl(paths.home()), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl(paths.contests()), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl(paths.archive()), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: absoluteUrl(paths.leaderboard()), lastModified: now, changeFrequency: "daily", priority: 0.7 },
    ...contestUrls,
    { url: absoluteUrl(paths.privacy()), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl(paths.terms()), changeFrequency: "yearly", priority: 0.2 },
  ];
}
