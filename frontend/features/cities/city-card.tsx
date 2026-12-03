import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { CityWithStats } from "@/types/domain";

// Deterministic accent per city so the grid has rhythm without needing city photography.
const ACCENTS = [
  { bg: "from-primary/15 to-primary/0", text: "text-primary" },
  { bg: "from-secondary/20 to-secondary/0", text: "text-secondary" },
  { bg: "from-warning/20 to-warning/0", text: "text-amber-600 dark:text-warning" },
] as const;

export function CityCard({ city, index = 0 }: { city: CityWithStats; index?: number }) {
  const accent = ACCENTS[index % ACCENTS.length]!;
  const activityLabel =
    city.upcomingActivities === 0
      ? "Be the first to host"
      : `${city.upcomingActivities} upcoming ${city.upcomingActivities === 1 ? "activity" : "activities"}`;

  return (
    <Link
      href={`/discover?city=${city.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-surface p-5 shadow-card transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-br opacity-80", accent.bg)} aria-hidden />
      <span
        className={cn("relative font-display text-4xl font-extrabold leading-none opacity-90", accent.text)}
        aria-hidden
      >
        {city.name.slice(0, 2)}
      </span>
      <div className="relative mt-6">
        <h3 className="flex items-center justify-between font-display text-lg font-bold">
          {city.name}
          <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </h3>
        <p className="text-xs text-muted-foreground">{city.state}</p>
        <p className="mt-3 text-sm font-medium text-foreground">{activityLabel}</p>
      </div>
    </Link>
  );
}
