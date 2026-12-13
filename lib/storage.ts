const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export type PublicBucket = "avatars" | "entries";

/** Public URL for an object in a public bucket. Private buckets use signed URLs. */
export function publicObjectUrl(bucket: PublicBucket, path: string | null | undefined): string | null {
  if (!path) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${encoded}`;
}
