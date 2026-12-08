/** Route prefixes that require a signed-in user. Kept in one place for middleware, robots and tests. */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/explore",
  "/map",
  "/create-activity",
  "/my-activities",
  "/my-groups",
  "/groups",
  "/notifications",
  "/profile",
  "/settings",
  "/verify-email",
  "/my-communities",
  "/communities/new",
  "/admin",
] as const;

export function isProtectedPath(pathname: string): boolean {
  if (/^\/(activities|communities)\/[^/]+\/edit\/?$/.test(pathname)) return true;
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Cookies set by the backend (see backend AuthCookies). Only `hint` is readable by JavaScript. */
export const SESSION_COOKIES = { access: "mn_at", refresh: "mn_rt", hint: "mn_session" } as const;
