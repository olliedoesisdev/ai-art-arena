import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export default async function LegacyContestPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: contest } = await supabase
    .from("contests")
    .select("id, contest_type, status")
    .eq("id", id)
    .single();

  if (!contest) notFound();

  const typePath = contest.contest_type === "photo" ? "photo" : "ai-art";

  if (contest.status === "archived") {
    redirect(`/archive`);
  }

  redirect(`/contests/${typePath}/${id}`);
}
