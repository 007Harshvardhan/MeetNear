import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { accountsEnabled, services } from "@/services";
import type { UserMe } from "@/types/account";
import { SESSION_COOKIES } from "./routes";

/**
 * The signed-in user for this request (server components only), or null.
 * Middleware has already refreshed an expired access token on protected routes.
 * Network/server errors propagate to the nearest error boundary rather than silently signing the user out.
 */
export const getSession = cache(async (): Promise<UserMe | null> => {
  if (!accountsEnabled) return null;
  const store = await cookies();
  if (!store.has(SESSION_COOKIES.access)) return null;
  const cookieHeader = store
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
  return services.account.me({ cookieHeader });
});

/** The incoming request's cookies, for server-side API calls that should know who is asking. */
export async function requestCookieHeader(): Promise<string | undefined> {
  if (!accountsEnabled) return undefined;
  const store = await cookies();
  if (!store.has(SESSION_COOKIES.access)) return undefined;
  return store
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}
