"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LocateFixed, MapPin, Plus, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Sheet } from "@/components/ui/sheet";
import { ActivityCard, ActivityCardSkeleton } from "@/features/activities/activity-card";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { coarsen } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { isDemoMode, services } from "@/services";
import type { Category, City } from "@/types/domain";
import { CityCombobox } from "./city-combobox";
import {
  countActiveFilters,
  DATE_OPTIONS,
  PRICE_OPTIONS,
  parseDiscoverParams,
  resolveCity,
  serializeDiscoverParams,
  SORT_OPTIONS,
  toActivityFilters,
  type DiscoverParams,
} from "./filters";
import { FiltersPanel } from "./filters-panel";

export function DiscoverView({ categories, cities }: { categories: Category[]; cities: City[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useMemo(() => parseDiscoverParams(new URLSearchParams(searchParams.toString())), [searchParams]);
  const city = resolveCity(params.city, cities);
  const filters = toActivityFilters(params, city);
  const hasOrigin = Boolean(city || params.near);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [geoState, setGeoState] = useState<"idle" | "locating" | "error">("idle");
  const [geoError, setGeoError] = useState("");

  // Router navigation is async, so several quick updates must build on the latest *requested* state,
  // not on the URL from the last render — otherwise the earlier change is lost.
  const pending = useRef<DiscoverParams | null>(null);
  useEffect(() => {
    pending.current = null;
  }, [params]);

  function merge(base: DiscoverParams, patch: Partial<DiscoverParams>, resetPage: boolean): DiscoverParams {
    return { ...base, ...patch, ...(resetPage && !("page" in patch) ? { page: undefined } : {}) };
  }
  function toHref(p: DiscoverParams) {
    const qs = serializeDiscoverParams(p);
    return qs ? `${pathname}?${qs}` : pathname;
  }
  function hrefWith(patch: Partial<DiscoverParams>, resetPage = true) {
    return toHref(merge(params, patch, resetPage));
  }
  function update(patch: Partial<DiscoverParams>) {
    const next = merge(pending.current ?? params, patch, true);
    pending.current = next;
    router.replace(toHref(next), { scroll: false });
  }

  // Free-text search: local state, debounced into the URL.
  const [text, setText] = useState(params.q ?? "");
  const debounced = useDebouncedValue(text, 350);
  useEffect(() => {
    if ((debounced.trim() || undefined) !== params.q) update({ q: debounced.trim() || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the debounced text
  }, [debounced]);
  // Reflect external URL changes (back button, "clear all") into the input.
  const [lastQ, setLastQ] = useState(params.q);
  if (lastQ !== params.q) {
    setLastQ(params.q);
    if ((text.trim() || undefined) !== params.q) setText(params.q ?? "");
  }

  const query = useQuery({
    queryKey: ["activities", filters],
    queryFn: () => services.activities.list(filters),
    placeholderData: keepPreviousData,
  });

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setGeoState("error");
      setGeoError("Your browser doesn't support location. Choose a city instead.");
      return;
    }
    setGeoState("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Rounded to ~1 km; used for this search only and never stored.
        const p = coarsen({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoState("idle");
        update({ near: `${p.lat},${p.lng}`, city: undefined, sort: "distance", radius: params.radius ?? 25 });
      },
      () => {
        setGeoState("error");
        setGeoError("We couldn't get your location. Choose a city instead — browsing works without it.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  }

  const clearAll = () => {
    pending.current = {};
    router.replace(pathname, { scroll: false });
  };
  const activeCount = countActiveFilters(params);
  const page = query.data ? query.data.page + 1 : (params.page ?? 1);

  const chips: { label: string; clear: Partial<DiscoverParams> }[] = [
    params.q && { label: `“${params.q}”`, clear: { q: undefined } },
    city && { label: city.name, clear: { city: undefined, radius: undefined } },
    params.city && !city && { label: `${params.city} (not found)`, clear: { city: undefined } },
    params.near && { label: "Near you (approx.)", clear: { near: undefined, radius: undefined, sort: undefined } },
    params.cat && { label: categories.find((c) => c.slug === params.cat)?.name ?? params.cat, clear: { cat: undefined } },
    params.date && { label: DATE_OPTIONS.find((o) => o.value === params.date)?.label ?? params.date, clear: { date: undefined } },
    params.radius && hasOrigin && { label: `Within ${params.radius} km`, clear: { radius: undefined } },
    params.price && { label: PRICE_OPTIONS.find((o) => o.value === params.price)?.label ?? "", clear: { price: undefined } },
    params.slots && { label: "Spots left", clear: { slots: undefined } },
  ].filter(Boolean) as { label: string; clear: Partial<DiscoverParams> }[];

  const locationLabel = city ? ` in ${city.name}` : params.near ? " near you" : "";

  return (
    <div>
      {/* Search bar */}
      <div className="rounded-xl border border-border bg-surface p-2 shadow-card">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <label className="flex flex-[1.4] items-center gap-3 rounded-lg px-3 py-2.5 focus-within:bg-surface-muted">
            <Search className="size-5 shrink-0 text-primary" aria-hidden />
            <span className="sr-only">Search activities</span>
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search cricket, treks, cafes…"
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </label>
          <div className="hidden h-8 w-px bg-border md:block" aria-hidden />
          <div className="flex flex-1 items-center gap-3 rounded-lg px-3 py-2.5 focus-within:bg-surface-muted">
            <MapPin className="size-5 shrink-0 text-secondary" aria-hidden />
            <CityCombobox
              cities={cities}
              value={city?.slug ?? ""}
              ariaLabel="City"
              placeholder={params.near ? "Near you" : "Any city"}
              onChange={(slug) => update({ city: slug || undefined, near: undefined, radius: slug ? params.radius : undefined })}
              className="flex-1"
            />
          </div>
          <Button
            variant="soft"
            onClick={locateMe}
            disabled={geoState === "locating"}
            className="md:mr-1"
            aria-describedby={geoState === "error" ? "geo-error" : undefined}
          >
            <LocateFixed aria-hidden />
            {geoState === "locating" ? "Locating…" : "Near me"}
          </Button>
        </div>
      </div>
      {geoState === "error" && (
        <p id="geo-error" role="alert" className="mt-2 text-sm text-destructive">
          {geoError}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Desktop filters */}
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-24 rounded-lg border border-border bg-surface p-5">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Filters</h2>
              {activeCount > 0 && (
                <button type="button" onClick={() => update({ cat: undefined, date: undefined, price: undefined, radius: undefined, slots: undefined })} className="text-sm font-medium text-primary hover:underline">
                  Reset
                </button>
              )}
            </div>
            <FiltersPanel params={params} update={update} categories={categories} hasOrigin={hasOrigin} idPrefix="side" />
          </div>
        </aside>

        <section aria-labelledby="results-heading" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="results-heading" className="font-sans text-sm font-medium tracking-normal text-muted-foreground" aria-live="polite">
              {query.data ? (
                <>
                  <span className="font-display text-lg font-bold text-foreground">{query.data.totalItems}</span>{" "}
                  {query.data.totalItems === 1 ? "activity" : "activities"}
                  {locationLabel}
                  {isDemoMode && " · demo data"}
                </>
              ) : (
                "Searching…"
              )}
            </h2>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal aria-hidden />
                Filters
                {activeCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{activeCount}</span>
                )}
              </Button>
              <label className="flex items-center gap-2 text-sm">
                <span className="hidden text-muted-foreground sm:inline">Sort</span>
                <select
                  value={params.sort ?? "date"}
                  onChange={(e) => update({ sort: e.target.value as DiscoverParams["sort"] })}
                  className="h-9 rounded-md border border-border bg-surface px-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.value === "distance" && !hasOrigin}>
                      {o.label}
                      {o.value === "distance" && !hasOrigin ? " (pick a location)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {chips.length > 0 && (
            <ul className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
              {chips.map((chip) => (
                <li key={chip.label}>
                  <button
                    type="button"
                    onClick={() => update(chip.clear)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft py-1 pl-3 pr-2 text-sm font-medium text-primary hover:brightness-95"
                    aria-label={`Remove filter ${chip.label}`}
                  >
                    {chip.label}
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={clearAll} className="px-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                  Clear all
                </button>
              </li>
            </ul>
          )}

          <div className="mt-6">
            {query.isPending ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <ActivityCardSkeleton key={i} />
                ))}
              </div>
            ) : query.isError ? (
              <ErrorState title="We couldn't load activities" onRetry={() => query.refetch()} />
            ) : query.data.items.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No activities match yet"
                description="Try a different date, a wider distance, or fewer filters. Or be the one who starts it."
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    <Button variant="outline" onClick={clearAll}>Clear filters</Button>
                    <Button asChild>
                      <Link href="/create-activity">
                        <Plus aria-hidden /> Host an activity
                      </Link>
                    </Button>
                  </div>
                }
              />
            ) : (
              <>
                <div
                  className={cn("grid gap-6 transition-opacity sm:grid-cols-2 xl:grid-cols-3", query.isPlaceholderData && "opacity-60")}
                  aria-busy={query.isFetching}
                >
                  {query.data.items.map((a) => (
                    <ActivityCard key={a.id} activity={a} />
                  ))}
                </div>
                <Pagination
                  className="mt-10"
                  page={page}
                  totalPages={query.data.totalPages}
                  hrefFor={(p) => hrefWith({ page: p }, false)}
                />
              </>
            )}
          </div>
        </section>
      </div>

      {/* Mobile filters */}
      <Sheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filters"
        footer={
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => update({ cat: undefined, date: undefined, price: undefined, radius: undefined, slots: undefined })}>
              Reset
            </Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
              Show {query.data?.totalItems ?? ""} results
            </Button>
          </div>
        }
      >
        <FiltersPanel params={params} update={update} categories={categories} hasOrigin={hasOrigin} idPrefix="sheet" />
      </Sheet>
    </div>
  );
}
