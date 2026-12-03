import { CalendarClock, ChevronRight, MapPin, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { DemoBadge } from "@/components/shared/demo-badge";
import { Badge } from "@/components/ui/badge";
import { formatActivityTime } from "@/lib/utils";
import type { MyActivity } from "@/types/domain";

const ROLE = {
  HOST: { label: "Hosting", variant: "default" as const },
  MEMBER: { label: "Going", variant: "success" as const },
  PENDING: { label: "Requested", variant: "warning" as const },
};

/** Compact row for personal lists. Links to the group for members, to the activity otherwise. */
export function MyActivityRow({ activity: a, linkToGroup = true }: { activity: MyActivity; linkToGroup?: boolean }) {
  const role = ROLE[a.myRole];
  const href = linkToGroup && a.myRole !== "PENDING" ? `/groups/${a.id}` : `/activities/${a.id}`;
  return (
    <Link href={href} className="group flex items-center gap-4 rounded-lg border border-border bg-surface p-3 transition-shadow hover:shadow-card-hover sm:p-4">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-surface-muted sm:size-20">
        <Image src={a.coverImageUrl} alt="" fill sizes="80px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={role.variant}>{role.label}</Badge>
          {a.status === "CANCELLED" && <Badge variant="destructive">Cancelled</Badge>}
          {a.isDemo && <DemoBadge />}
        </div>
        <p className="mt-1 truncate font-display font-bold">{a.title}</p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden /> {formatActivityTime(a.startsAt, a.timezone)}</span>
          <span className="flex items-center gap-1"><MapPin className="size-3.5" aria-hidden /> {a.city.name}</span>
          <span className="flex items-center gap-1"><Users className="size-3.5" aria-hidden /> {a.participantCount}/{a.maxParticipants}</span>
        </p>
      </div>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
