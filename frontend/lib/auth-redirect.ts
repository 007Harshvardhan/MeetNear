/**
 * Builds a login URL that returns the user to where they were, optionally with an intent
 * (e.g. join=1) that the destination page resumes after sign-in.
 * Only same-site relative paths are accepted to prevent open redirects.
 */
export function loginHref(next: string): string {
  return `/login?next=${encodeURIComponent(safeNext(next))}`;
}

export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
