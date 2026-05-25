import { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/site";
import { ALL_POSTS } from "@/lib/blog";

const BASE = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createPublicClient();

  const [{ data: contests }, { data: active }] = await Promise.all([
    supabase
      .from("contests")
      .select("id, contest_type, end_date")
      .eq("status", "archived")
      .order("contest_number", { ascending: false }),
    supabase
      .from("contests")
      .select("id, contest_type")
      .eq("status", "active")
      .limit(1)
      .maybeSingle(),
  ]);

  const archiveUrls: MetadataRoute.Sitemap = (contests ?? []).map((c) => ({
    url: `${BASE}/contests/${c.contest_type === "photo" ? "photo" : "ai-art"}/${c.id}`,
    lastModified: new Date(c.end_date),
    changeFrequency: "never",
    priority: 0.6,
  }));

  const contestUrls: MetadataRoute.Sitemap = active?.id
    ? [{
        url: `${BASE}/contests/${active.contest_type === "photo" ? "photo" : "ai-art"}/${active.id}`,
        lastModified: new Date(),
        changeFrequency: "hourly",
        priority: 0.9,
      }]
    : [];

  const blogUrls: MetadataRoute.Sitemap = ALL_POSTS.map((post) => ({
    url: `${BASE}/blog/${post.slug}`,
    lastModified: new Date(post.publishedAt),
    changeFrequency: (post.featured ? "weekly" : "monthly") as "weekly" | "monthly",
    priority: post.featured ? 0.9 : 0.7,
  }));

  return [
    { url: BASE, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/process`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE}/vs-vibe-coding`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    ...contestUrls,
    { url: `${BASE}/contests`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/archive`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE}/leaderboard`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/blog`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    ...blogUrls,
    { url: `${BASE}/join`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/signin`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/privacy`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/terms`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    ...archiveUrls,
  ];
}
