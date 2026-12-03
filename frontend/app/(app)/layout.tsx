import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SiteShell } from "@/components/layout/site-shell";
import { SessionHydrator } from "@/features/auth/session";
import { loginHref } from "@/lib/auth-redirect";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Every page in (app) requires a signed-in user. Middleware redirects first; this is the server-side backstop. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  if (!user) {
    const path = (await headers()).get("x-pathname") ?? "/dashboard";
    redirect(loginHref(path));
  }
  return (
    <SessionHydrator user={user}>
      <SiteShell>{children}</SiteShell>
    </SessionHydrator>
  );
}
