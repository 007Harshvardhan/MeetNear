import Link from "next/link";
import { cn } from "@/lib/utils";

/** Brand mark: two overlapping location pins forming a meeting point. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <circle cx="12.5" cy="14" r="5" fill="none" stroke="#fff" strokeWidth="2.4" />
      <circle cx="19.5" cy="14" r="5" fill="none" stroke="var(--secondary)" strokeWidth="2.4" />
      <path d="M16 22.5 L16 25" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="MeetNear home" className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
        Meet<span className="text-primary">Near</span>
      </span>
    </Link>
  );
}
