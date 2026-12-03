"use client";

import Link from "next/link";
import { loginHref } from "@/lib/auth-redirect";
import { useSession } from "./session";

/**
 * A link that needs an account: signed-out visitors go to log in (returning to `returnTo`),
 * signed-in users go straight to `href`. If `href` is omitted, signed-in users see `signedInFallback`.
 */
export function GatedLink({
  href,
  returnTo,
  className,
  children,
  signedInFallback,
}: {
  href?: string;
  returnTo: string;
  className?: string;
  children: React.ReactNode;
  signedInFallback?: React.ReactNode;
}) {
  const session = useSession();
  if (session.status === "signed-in") {
    if (href) return <Link href={href} className={className}>{children}</Link>;
    return <>{signedInFallback}</>;
  }
  return <Link href={loginHref(returnTo)} className={className}>{children}</Link>;
}
