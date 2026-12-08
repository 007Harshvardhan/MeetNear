"use client";

import { Compass, Home, LogIn, MessagesSquare, Plus, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/features/auth/session";
import { cn } from "@/lib/utils";

/** Pages that already have their own bottom action bar (join, save, publish). */
const HIDE_ON = [/^\/activities\/[^/]+$/, /\/edit$/, /^\/create-activity/, /^\/communities\/new$/];

type Tab = { href: string; label: string; Icon: typeof Home; match: (p: string) => boolean; primary?: boolean };

/**
 * App-style navigation for phones and small tablets: always one thumb-tap away from the main places.
 * Hidden on large screens, where the header nav is enough.
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const session = useSession();
  if (HIDE_ON.some((r) => r.test(pathname))) return null;

  const tabs: Tab[] =
    session.status === "signed-in"
      ? [
          { href: "/dashboard", label: "Home", Icon: Home, match: (p) => p === "/dashboard" },
          { href: "/discover", label: "Explore", Icon: Compass, match: (p) => p.startsWith("/discover") || p.startsWith("/activities") },
          { href: "/create-activity", label: "Host", Icon: Plus, match: () => false, primary: true },
          { href: "/my-groups", label: "Groups", Icon: MessagesSquare, match: (p) => p.startsWith("/my-groups") || p.startsWith("/groups") || p.startsWith("/my-activities") },
          { href: "/profile", label: "Profile", Icon: UserRound, match: (p) => p.startsWith("/profile") },
        ]
      : [
          { href: "/", label: "Home", Icon: Home, match: (p) => p === "/" },
          { href: "/discover", label: "Explore", Icon: Compass, match: (p) => p.startsWith("/discover") || p.startsWith("/activities") },
          { href: "/communities", label: "Groups", Icon: UsersRound, match: (p) => p.startsWith("/communities") },
          { href: "/login", label: "Log in", Icon: LogIn, match: (p) => p === "/login" },
        ];

  return (
    <>
      {/* Spacer so page content never hides behind the bar. */}
      <div className="h-16 lg:hidden" aria-hidden />
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
      >
        <ul className="mx-auto flex h-16 max-w-lg items-stretch justify-around px-2">
          {tabs.map(({ href, label, Icon, match, primary }) => {
            const active = match(pathname);
            return (
              <li key={href} className="flex flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-semibold transition-colors",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {primary ? (
                    <span className="-mt-5 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-pop ring-4 ring-background">
                      <Icon className="size-6" aria-hidden />
                    </span>
                  ) : (
                    <Icon className={cn("size-5", active && "stroke-[2.4]")} aria-hidden />
                  )}
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
