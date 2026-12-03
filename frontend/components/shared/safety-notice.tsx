import { ShieldCheck } from "lucide-react";
import Link from "next/link";

/** Shown before every join action, per the trust & safety requirements. */
export function SafetyNotice() {
  return (
    <div className="rounded-md border border-secondary/30 bg-secondary-soft p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-foreground">
        <ShieldCheck className="size-4 text-secondary" aria-hidden />
        Before you go
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground marker:text-secondary">
        <li>Meet only at the listed public venue.</li>
        <li>Keep chats on MeetNear — don&apos;t share your phone number or home address.</li>
        <li>Tell a friend where you&apos;re going.</li>
      </ul>
      <Link href="/safety" className="mt-2 inline-block font-medium text-secondary hover:underline">
        Read safety tips
      </Link>
    </div>
  );
}
