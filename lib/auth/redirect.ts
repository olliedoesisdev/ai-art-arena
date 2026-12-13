/**
 * Returns a same-origin path to redirect to after auth, or the fallback.
 *
 * Only relative paths are accepted. Rejects absolute URLs, protocol-relative
 * URLs (`//evil.com`) and backslash tricks (`/\evil.com`, which some browsers
 * normalise to `//evil.com`). This closes the open redirect the legacy
 * sign-in page had via `redirect(params.callbackUrl)`.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next) return fallback;
  if (!next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  return next;
}
