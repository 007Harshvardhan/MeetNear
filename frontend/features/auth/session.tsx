"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { SESSION_COOKIES } from "@/lib/routes";
import { accountsEnabled, services } from "@/services";
import type { UserMe } from "@/types/account";

export const ME_KEY = ["me"] as const;

const subscribe = () => () => {};
/** Reads the non-secret `mn_session` hint cookie. Null during SSR = "don't know yet". */
function useSessionHint(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => document.cookie.split("; ").some((c) => c.startsWith(`${SESSION_COOKIES.hint}=`)),
    () => null,
  );
}

export type SessionState =
  | { status: "unknown"; user: null }
  | { status: "signed-out"; user: null }
  | { status: "signed-in"; user: UserMe };

export function useSession(): SessionState {
  const hint = useSessionHint();
  const qc = useQueryClient();
  const hydrated = qc.getQueryData<UserMe | null>(ME_KEY);
  const query = useQuery({
    queryKey: ME_KEY,
    queryFn: () => services.account.me(),
    enabled: accountsEnabled && (hint === true || hydrated !== undefined),
    staleTime: 5 * 60_000,
  });
  if (query.data) return { status: "signed-in", user: query.data };
  if (!accountsEnabled || hint === false || query.data === null) return { status: "signed-out", user: null };
  return { status: "unknown", user: null };
}

/** Seeds the client cache with the user the server already loaded, so signed-in pages render without a flash. */
export function SessionHydrator({ user, children }: { user: UserMe; children: React.ReactNode }) {
  const qc = useQueryClient();
  useState(() => qc.setQueryData(ME_KEY, user));
  return <>{children}</>;
}

export function useSignOut() {
  const qc = useQueryClient();
  const router = useRouter();
  return async () => {
    try {
      await services.auth.logout();
    } finally {
      qc.setQueryData(ME_KEY, null);
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
      router.replace("/");
      router.refresh();
    }
  };
}
