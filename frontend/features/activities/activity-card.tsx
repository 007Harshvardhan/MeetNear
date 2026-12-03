import { BadgeCheck, CalendarClock, MapPin, Navigation, Star, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Avatar } from "@/components/shared/avatar";
import { DemoBadge } from "@/components/shared/demo-badge";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatActivityTime, formatDistance, formatFee, spotsLeft } from "@/lib/utils";
import type { ActivitySummary } from "@/types/domain";

export function ActivityCard({ activity, priority = false }: { activity: ActivitySummary; priority?: boolean }) {
  const left = spotsLeft(activity.participantCount, activity.maxParticipants);
  const full = left === 0;
  const fillPct = Math.round((activity.participantCount / activity.maxParticipants) * 100);
  const distance = formatDistance(activity.distanceKm);
  const href = `/activities/${activity.id}`;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-[box-shadow,transform] duration-200 ease-out-soft hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted">
        <Image
          src={activity.coverImageUrl}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <Badge variant="solid">{activity.category.name}</Badge>
          {activity.isDemo && <DemoBadge />}
        </div>
        <div className="absolute bottom-3 left-3">
          <Badge variant="solid" className="text-sm">
            {formatFee(activity.feePaise)}
            {activity.feePaise > 0 && <span className="font-medium text-muted-foreground">/person</span>}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base font-bold leading-snug text-foreground">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {activity.title}
          </Link>
        </h3>

        <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            <CalendarClock className="size-4 shrink-0" aria-hidden />
            <time dateTime={activity.startsAt}>{formatActivityTime(activity.startsAt, activity.timezone)}</time>
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0" aria-hidden />
            <span className="truncate">
              {activity.venueName}, {activity.city.name}
            </span>
          </li>
          {distance && (
            <li className="flex items-center gap-2">
              <Navigation className="size-4 shrink-0" aria-hidden />
              {distance}
            </li>
          )}
        </ul>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="flex items-center gap-1.5 text-foreground">
              <Users className="size-3.5" aria-hidden />
              {activity.participantCount}/{activity.maxParticipants} joined
            </span>
            <span className={cn(full ? "text-destructive" : "text-secondary")}>
              {full ? "Full" : `${left} ${left === 1 ? "spot" : "spots"} left`}
            </span>
          </div>
          <div
            className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted"
            role="progressbar"
            aria-label="Spots filled"
            aria-valuenow={activity.participantCount}
            aria-valuemin={0}
            aria-valuemax={activity.maxParticipants}
          >
            <div className={cn("h-full rounded-full", full ? "bg-destructive" : "bg-secondary")} style={{ width: `${fillPct}%` }} />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar name={activity.host.name} size="sm" />
            <div className="min-w-0 text-xs">
              <p className="flex items-center gap-1 truncate font-semibold text-foreground">
                {activity.host.name}
                {activity.host.verified && <BadgeCheck className="size-3.5 text-primary" aria-label="Verified host" />}
              </p>
              <p className="flex items-center gap-1 text-muted-foreground">
                {activity.host.rating != null ? (
                  <>
                    <Star className="size-3 fill-warning text-warning" aria-hidden /> {activity.host.rating.toFixed(1)} host rating
                  </>
                ) : (
                  "New host"
                )}
              </p>
            </div>
          </div>
          <span
            className={cn(
              "relative z-10 shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold",
              full ? "bg-surface-muted text-muted-foreground" : "bg-primary text-primary-foreground",
            )}
            aria-hidden
          >
            {full ? "View" : activity.joinMode === "AUTO" ? "Join" : "Request"}
          </span>
        </div>
      </div>
    </article>
  );
}

export function ActivityCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <Skeleton className="aspect-[16/10] rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-1.5 w-full" />
        <div className="flex items-center gap-2 pt-2">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    </div>
  );
}
