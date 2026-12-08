import { MapPin, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { DemoBadge } from "@/components/shared/demo-badge";
import { Badge } from "@/components/ui/badge";
import { plural } from "@/lib/plural";
import type { CommunitySummary } from "@/types/domain";

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

export function CommunityCard({ community }: { community: CommunitySummary }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="relative aspect-[2/1] overflow-hidden bg-surface-muted">
        <Image
          src={community.coverImageUrl}
          alt=""
          fill
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-3 top-3 flex justify-between">
          <Badge variant="solid">{community.category.name}</Badge>
          {community.isDemo && <DemoBadge />}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base font-bold">
          <Link href={`/communities/${community.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {community.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{community.tagline}</p>
        <div className="mt-auto flex items-center gap-4 pt-4 text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Users className="size-3.5" aria-hidden />
            {plural(community.memberCount, "member", "members", (n) => compact.format(n))}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5" aria-hidden />
            {community.city.name}
          </span>
        </div>
      </div>
    </article>
  );
}
