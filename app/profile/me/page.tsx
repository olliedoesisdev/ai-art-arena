import { redirect } from "next/navigation";
import { requireUsername } from "@/lib/auth/viewer";
import { paths } from "@/lib/urls";

/** Stable link to "my profile" for places that do not know the username. */
export default async function MyProfilePage() {
  const viewer = await requireUsername("/profile/me");
  redirect(paths.profile(viewer.username!));
}
