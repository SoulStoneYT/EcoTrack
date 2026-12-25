/**
 * Validates that a redirect target from URL query parameters (`?next=`)
 * is a safe same-origin relative path (prevents open-redirect attacks).
 */
export function getSafeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  return trimmed;
}
