import { Plus, Search, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { GatedLink } from "@/features/auth/gated-link";
import { Pagination } from "@/components/ui/pagination";
import { CommunityCard } from "@/features/communities/community-card";
import { isDemoMode, services } from "@/services";

export const metadata: Metadata = {
  title: "Communities",
  description: "Join interest-based communities across India — cricket, trekking, badminton, food, cycling, photography and more.",
  alternates: { canonical: "/communities" },
};

type Props = { searchParams: Promise<{ q?: string; city?: string; category?: string; page?: string }> };

const selectClass =
  "h-11 rounded-sm border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring";

/**
 * Server-rendered with a plain GET form, so filtering works even before JavaScript loads
 * (useful on slow connections and low-end phones).
 */
export default async function CommunitiesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [categories, cities] = await Promise.all([services.catalog.categories(), services.catalog.cities()]);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const city = cities.find((c) => c.slug === sp.city);
  const category = categories.find((c) => c.slug === sp.category);
  const result = await services.communities.list({ q, citySlug: city?.slug, categorySlug: category?.slug, page: page - 1, size: 9 });
  const filtered = Boolean(q || city || category);

  const href = (p: number) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    if (city) s.set("city", city.slug);
    if (category) s.set("category", category.slug);
    if (p > 1) s.set("page", String(p));
    const str = s.toString();
    return str ? `/communities?${str}` : "/communities";
  };

  return (
    <Container className="py-10 md:py-14">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold md:text-4xl">Communities</h1>
          <p className="mt-2 text-muted-foreground">
            Groups that meet regularly around a shared interest. Join one to hear about every activity it runs — or start your own.
          </p>
        </div>
        <GatedLink href="/communities/new" returnTo="/communities/new" className={buttonVariants({ size: "lg" })}>
          <Plus aria-hidden /> Start a community
        </GatedLink>
      </div>

      <form action="/communities" method="get" role="search" className="mt-8 grid gap-3 rounded-lg border border-border bg-surface p-3 shadow-card md:grid-cols-[1fr_200px_200px_auto]">
        <label className="flex items-center gap-2 rounded-sm border border-border px-3 focus-within:border-primary">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <span className="sr-only">Search communities</span>
          <input name="q" defaultValue={q} placeholder="Search communities" className="h-11 w-full bg-transparent text-sm focus:outline-none" />
        </label>
        <label>
          <span className="sr-only">City</span>
          <select name="city" defaultValue={city?.slug ?? ""} className={`${selectClass} w-full`}>
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Interest</span>
          <select name="category" defaultValue={category?.slug ?? ""} className={`${selectClass} w-full`}>
            <option value="">All interests</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </label>
        <Button type="submit" className="h-11">Search</Button>
      </form>

      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        {result.totalItems} {result.totalItems === 1 ? "community" : "communities"}
        {isDemoMode && " · demo data"}
        {filtered && (
          <>
            {" · "}
            <Link href="/communities" className="font-medium text-primary hover:underline">Clear filters</Link>
          </>
        )}
      </p>

      {result.items.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No communities match yet"
          description="There isn't a community for this here yet. Be the one who starts it — people nearby can join straight away."
          action={
            <GatedLink href="/communities/new" returnTo="/communities/new" className={buttonVariants()}>
              <Plus aria-hidden /> Start a community
            </GatedLink>
          }
        />
      ) : (
        <>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((c) => (
              <CommunityCard key={c.id} community={c} />
            ))}
          </div>
          <Pagination className="mt-10" page={result.page + 1} totalPages={result.totalPages} hrefFor={href} />
        </>
      )}
    </Container>
  );
}
