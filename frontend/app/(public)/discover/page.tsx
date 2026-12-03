import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { ActivityCardSkeleton } from "@/features/activities/activity-card";
import { DiscoverView } from "@/features/discovery/discover-view";
import { services } from "@/services";

// Rendered per request so builds never depend on the API being reachable.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Discover activities near you",
  description:
    "Search cricket matches, treks, badminton, food walks, cafe meetups and more happening near you. Filter by city, date, distance and price.",
  alternates: { canonical: "/discover" },
};

export default async function DiscoverPage() {
  const [categories, cities] = await Promise.all([services.catalog.categories(), services.catalog.cities()]);

  return (
    <Container className="py-10 md:py-14">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-3xl font-extrabold md:text-4xl">Discover activities</h1>
        <p className="mt-2 text-muted-foreground">Find something to do this week — and people to do it with.</p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <ActivityCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <DiscoverView categories={categories} cities={cities} />
      </Suspense>
    </Container>
  );
}
