"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { BadgeCheck, CalendarCheck, CalendarPlus, ChevronDown, LayoutDashboard, LogOut, MessagesSquare, Plus, Settings2, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/shared/avatar";
import type { UserMe } from "@/types/account";
import { useSignOut } from "./session";

const item =
  "flex cursor-pointer select-none items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-surface-muted";

export function AccountMenu({ user }: { user: UserMe }) {
  const signOut = useSignOut();
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        className="flex items-center gap-1.5 rounded-full p-1 pr-2 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
        aria-label={`Account menu for ${user.fullName}`}
      >
        <Avatar name={user.fullName} size="sm" />
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={8} className="z-50 w-64 rounded-md border border-border bg-surface p-1.5 shadow-pop">
          <div className="px-2.5 py-2">
            <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
              {user.fullName}
              {user.emailVerified && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Email verified" />}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <Menu.Separator className="my-1 h-px bg-border" />
          <Menu.Item asChild className={item}>
            <Link href="/dashboard"><LayoutDashboard className="size-4" aria-hidden /> Dashboard</Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/my-activities"><CalendarCheck className="size-4" aria-hidden /> My activities</Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/my-groups"><MessagesSquare className="size-4" aria-hidden /> My groups</Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/my-communities"><UsersRound className="size-4" aria-hidden /> My communities</Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/create-activity"><CalendarPlus className="size-4" aria-hidden /> Host an activity</Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/communities/new"><Plus className="size-4" aria-hidden /> Start a community</Link>
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-border" />
          <Menu.Item asChild className={item}>
            <Link href="/profile"><UserRound className="size-4" aria-hidden /> Your profile</Link>
          </Menu.Item>
          <Menu.Item asChild className={item}>
            <Link href="/profile/edit"><Settings2 className="size-4" aria-hidden /> Edit profile &amp; privacy</Link>
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-border" />
          <Menu.Item className={item} onSelect={() => void signOut()}>
            <LogOut className="size-4" aria-hidden /> Log out
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
