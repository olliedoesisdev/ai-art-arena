import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { publicObjectUrl } from "@/lib/storage";

/*
 * Profile reads, all through the viewer's session. RLS hides private profiles
 * from everyone except their owner (and admins), and limits vote history to
 * its owner, so "someone else's votes" is not a query this app can make.
 */

export interface Profile {
  id: string;
  username: string;
  displayName: string | null;
  bio: string | null;
  websiteUrl: string | null;
  avatarUrl: string | null;
  avatarPath: string | null;
  isPublic: boolean;
  joinedAt: string;
}

/** LIKE treats _ and % as wildcards; usernames may contain _, so escape it. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/** Usernames are unique case-insensitively, so look them up the same way. */
export const getProfileByUsername = cache(async (username: string): Promise<Profile | null> => {
  if (!/^[a-zA-Z0-9_-]{3,30}$/.test(username)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, website_url, avatar_path, is_public, created_at")
    .ilike("username", escapeLike(username))
    .maybeSingle();
  if (error) throw error;
  if (!data?.username) return null;

  return {
    id: data.id,
    username: data.username,
    displayName: data.display_name,
    bio: data.bio,
    websiteUrl: data.website_url,
    avatarUrl: publicObjectUrl("avatars", data.avatar_path),
    avatarPath: data.avatar_path,
    isPublic: data.is_public,
    joinedAt: data.created_at,
  };
});

export interface ProfileEntry {
  id: string;
  title: string;
  imageUrl: string;
  voteCount: number;
  contestNumber: number;
  contestTitle: string;
}

/** A member's approved entries, newest first. */
export async function getProfileEntries(profileId: string): Promise<ProfileEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select("id, title, public_path, vote_count, contest:contests!inner(contest_number, title)")
    .eq("submitted_by", profileId)
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (data ?? []).flatMap((row) => {
    const imageUrl = publicObjectUrl("entries", row.public_path);
    const contest = row.contest as unknown as { contest_number: number; title: string };
    return imageUrl
      ? [{ id: row.id, title: row.title, imageUrl, voteCount: row.vote_count, contestNumber: contest.contest_number, contestTitle: contest.title }]
      : [];
  });
}

export interface OwnVote {
  votedAt: string;
  entryId: string;
  entryTitle: string;
  imageUrl: string | null;
  contestNumber: number;
  contestTitle: string;
}

/** The signed-in viewer's own votes. RLS returns nothing for anyone else's. */
export async function getOwnVotes(viewerId: string): Promise<OwnVote[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("votes")
    .select("created_at, entry:entries!votes_entry_in_contest(id, title, public_path, contest:contests(contest_number, title))")
    .eq("user_id", viewerId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;

  return (data ?? []).flatMap((row) => {
    const entry = row.entry as unknown as {
      id: string;
      title: string;
      public_path: string | null;
      contest: { contest_number: number; title: string } | null;
    } | null;
    if (!entry?.contest) return [];
    return [
      {
        votedAt: row.created_at,
        entryId: entry.id,
        entryTitle: entry.title,
        imageUrl: publicObjectUrl("entries", entry.public_path),
        contestNumber: entry.contest.contest_number,
        contestTitle: entry.contest.title,
      },
    ];
  });
}
