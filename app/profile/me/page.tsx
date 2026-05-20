import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function MyProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/profile/me");
  }

  const username = (session.user as { username?: string | null }).username;
  if (username) {
    redirect(`/profile/${username}`);
  }
  redirect("/onboarding/username");
}
