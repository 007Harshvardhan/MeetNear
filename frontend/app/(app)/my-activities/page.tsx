import { CalendarPlus, CalendarSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { MyActivityRow } from "@/features/activities/my-activity-row";
import { requestCookieHeader } from "@/lib/session";
import { cn } from "@/lib/utils";
import { services } from "@/services";

export const metadata: Metadata = { title: "My activities" };

type Props = { searchParams: Promise<{ when?: string }> };

export default async function MyActivitiesPage({ searchParams }: Props) {
  const when = (await searchParams).when === "past" ? "past" : "upcoming";
  const items = await services.activities.mine(when, { cookieHeader: await requestCookieHeader() });
  const hosting = items.filter((a) => a.myRole === "HOST");
  const joined = items.filter((a) => a.myRole !== "HOST");

  return (
    <Container className="max-w-4xl py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold md:text-4xl">My activities</h1>
          <p className="mt-2 text-muted-foreground">Everything you&apos;re hosting, going to or waiting to hear back on.</p>
        </div>
        <Button asChild><Link href="/create-activity"><CalendarPlus aria-hidden /> Host an activity</Link></Button>
      </div>

      <nav aria-label="Time" className="mt-8 flex gap-2">
        {(["upcoming", "past"] as const).map((w) => (
          <Link
            key={w}
            href={w === "upcoming" ? "/my-activities" : "/my-activities?when=past"}
            aria-current={when === w ? "page" : undefined}
            className={cn("rounded-full border px-4 py-2 text-sm font-medium", when === w ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface hover:border-muted-foreground/40")}
          >
            {w === "upcoming" ? "Upcoming" : "Past"}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <EmptyState
          icon={CalendarSearch}
          title={when === "upcoming" ? "Nothing coming up" : "No past activities yet"}
          description={when === "upcoming" ? "Join something nearby, or host your own and let people come to you." : "Activities you've been part of will show up here."}
          action={<Button asChild variant="outline"><Link href="/discover">Find something to do</Link></Button>}
        />
      ) : (
        <div className="mt-8 space-y-10">
          {hosting.length > 0 && (
            <section aria-labelledby="hosting">
              <h2 id="hosting" className="text-lg font-bold">Hosting ({hosting.length})</h2>
              <ul className="mt-3 space-y-3">{hosting.map((a) => <li key={a.id}><MyActivityRow activity={a} linkToGroup={false} /></li>)}</ul>
            </section>
          )}
          {joined.length > 0 && (
            <section aria-labelledby="joined">
              <h2 id="joined" className="text-lg font-bold">Joined &amp; requested ({joined.length})</h2>
              <ul className="mt-3 space-y-3">{joined.map((a) => <li key={a.id}><MyActivityRow activity={a} /></li>)}</ul>
            </section>
          )}
        </div>
      )}
    </Container>
  );
}
