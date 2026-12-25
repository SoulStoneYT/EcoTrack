import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/frontend/utils/safeRedirect";

export const instant = false;

/**
 * Convenience route redirecting `/login` to `/account` while safely preserving `?next=`.
 */
export default async function LoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const safeNext = getSafeNextPath(params.next);
  redirect(safeNext ? `/account?next=${encodeURIComponent(safeNext)}` : "/account");
}
