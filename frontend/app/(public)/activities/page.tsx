import { CalendarSearch, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { ActivityCard } from "@/features/activities/activity-card";
import { cn } from "@/lib/utils";
import { isDemoMode, services } from "@/services";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ category?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { category } = await searchParams;
  const cats = await services.catalog.categories();
  const cat = cats.find((c) => c.slug === category);
  return {
    title: cat ? `${cat.name} activities` : "All activities",
    description: cat
      ? `Upcoming ${cat.name.toLowerCase()} activities on MeetNear — join people nearby.`
      : "Browse upcoming activities on MeetNear: sports, treks, food walks, cafe meetups and more.",
    alternates: { canonical: cat ? `/activities?category=${cat.slug}` : "/activities" },
  };
}

export default async function ActivitiesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const categories = await services.catalog.categories();
  const category = categories.find((c) => c.slug === sp.category);
  const pageNum = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const result = await services.activities.list({ categorySlug: category?.slug, sort: "date", page: pageNum - 1, size: 12 });

  const href = (p: number, cat = category?.slug) => {
    const q = new URLSearchParams();
    if (cat) q.set("category", cat);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/activities?${s}` : "/activities";
  };

  return (
    <Container className="py-10 md:py-14">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold md:text-4xl">{category ? `${category.name} activities` : "All activities"}</h1>
          <p className="mt-2 text-muted-foreground">
            {result.totalItems} upcoming {result.totalItems === 1 ? "activity" : "activities"}, soonest first
            {isDemoMode && " · demo data"}.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href={category ? `/discover?cat=${category.slug}` : "/discover"}>
            <SlidersHorizontal aria-hidden /> Search with filters
          </Link>
        </Button>
      </div>

      <nav aria-label="Categories" className="-mx-4 mt-8 overflow-x-auto px-4 pb-2">
        <ul className="flex w-max gap-2">
          {[{ slug: undefined, name: "All" }, ...categories].map((c) => {
            const active = c.slug === category?.slug;
            return (
              <li key={c.name}>
                <Link
                  href={href(1, c.slug)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                    active ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface hover:border-muted-foreground/40",
                  )}
                >
                  {c.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {result.items.length === 0 ? (
        <EmptyState
          icon={CalendarSearch}
          title={`No upcoming ${category?.name.toLowerCase() ?? ""} activities yet`}
          description="Nothing scheduled right now. Start one and others nearby can join you."
          action={
            <Button asChild>
              <Link href="/create-activity">Host an activity</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((a, i) => (
              <ActivityCard key={a.id} activity={a} priority={i < 3} />
            ))}
          </div>
          <Pagination className="mt-10" page={result.page + 1} totalPages={result.totalPages} hrefFor={(p) => href(p)} />
        </>
      )}
    </Container>
  );
}
