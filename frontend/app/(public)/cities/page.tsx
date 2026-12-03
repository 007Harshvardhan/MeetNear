import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { CityCard } from "@/features/cities/city-card";
import { isDemoMode, services } from "@/services";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cities",
  description: "Find activities and communities in cities and towns across India.",
  alternates: { canonical: "/cities" },
};

export default async function CitiesPage() {
  const cities = await services.catalog.citiesWithStats();
  const featured = cities
    .filter((c) => c.featured)
    .sort((a, b) => b.upcomingActivities - a.upcomingActivities || a.name.localeCompare(b.name));

  const byState = new Map<string, typeof cities>();
  for (const c of [...cities].sort((a, b) => a.name.localeCompare(b.name))) {
    byState.set(c.state, [...(byState.get(c.state) ?? []), c]);
  }
  const states = [...byState.keys()].sort((a, b) => a.localeCompare(b));

  return (
    <Container className="py-10 md:py-14">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-extrabold md:text-4xl">Cities</h1>
        <p className="mt-2 text-muted-foreground">
          MeetNear works anywhere in India. Pick a city to see what&apos;s happening — or be the first to host something there.
          {isDemoMode && " Activity counts reflect demo data."}
        </p>
      </div>

      <section className="mt-10" aria-labelledby="featured">
        <h2 id="featured" className="mb-6 text-2xl font-bold">Popular cities</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {featured.map((c, i) => (
            <CityCard key={c.id} city={c} index={i} />
          ))}
        </div>
      </section>

      <section className="mt-16" aria-labelledby="by-state">
        <h2 id="by-state" className="text-2xl font-bold">Browse by state</h2>
        <div className="mt-6 columns-1 gap-8 sm:columns-2 lg:columns-3">
          {states.map((state) => (
            <div key={state} className="mb-6 break-inside-avoid">
              <h3 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">{state}</h3>
              <ul className="mt-2 space-y-1">
                {byState.get(state)!.map((c) => (
                  <li key={c.id}>
                    <Link href={`/discover?city=${c.slug}`} className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-surface">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {c.upcomingActivities > 0 ? `${c.upcomingActivities} upcoming` : "—"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Don&apos;t see your town? Search for it on <Link href="/discover" className="font-medium text-primary hover:underline">Discover</Link>{" "}
          — more places are added as people start hosting.
        </p>
      </section>
    </Container>
  );
}
