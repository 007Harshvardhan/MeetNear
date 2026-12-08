import { BadgeCheck, CalendarClock, CalendarPlus, ChevronLeft, Flag, MapPin, Repeat, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Container } from "@/components/layout/container";
import { Avatar } from "@/components/shared/avatar";
import { DemoBadge } from "@/components/shared/demo-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ActivityCard } from "@/features/activities/activity-card";
import { GatedLink } from "@/features/auth/gated-link";
import { CommunityActions } from "@/features/communities/community-actions";
import { plural } from "@/lib/plural";
import { requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const dynamic = "force-dynamic";

const getCommunity = cache(async (id: string) => services.communities.get(id, { cookieHeader: await requestCookieHeader() }));
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = await getCommunity(id);
  if (!c) return { title: "Community not found" };
  return {
    title: c.name,
    description: `${c.tagline}. ${plural(c.memberCount, "member")} in ${c.city.name}.`,
    alternates: { canonical: `/communities/${c.slug}` },
    robots: c.isDemo ? { index: false, follow: true } : undefined,
    openGraph: { title: c.name, description: c.tagline, images: [{ url: c.coverImageUrl }] },
  };
}

export default async function CommunityPage({ params }: Props) {
  const { id } = await params;
  const c = await getCommunity(id);
  if (!c) notFound();
  const upcoming = await services.activities.list({ communityId: c.id, sort: "date", size: 6 });
  const since = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(c.createdAt));

  return (
    <>
      <div className="relative h-56 bg-surface-muted sm:h-72 md:h-80">
        <Image src={c.coverImageUrl} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/0" aria-hidden />
      </div>

      <Container className="relative -mt-20 pb-16">
        <div className="rounded-xl border border-border bg-surface p-6 shadow-card md:p-8">
          <Link href="/communities" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ChevronLeft className="size-4" aria-hidden /> All communities
          </Link>
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="flex flex-wrap gap-2">
                <Badge>{c.category.name}</Badge>
                {c.isDemo && <DemoBadge />}
              </div>
              <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{c.name}</h1>
              <p className="mt-2 text-lg text-muted-foreground">{c.tagline}</p>
              <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden /> {c.city.name}, {c.city.state}</li>
                <li className="flex items-center gap-1.5"><Users className="size-4" aria-hidden /> {plural(c.memberCount, "member")}</li>
                <li className="flex items-center gap-1.5"><CalendarClock className="size-4" aria-hidden /> Since {since}</li>
              </ul>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-2 sm:flex-row md:w-60 md:flex-col [&_a]:w-full [&_button]:w-full sm:[&>*]:flex-1">
              <CommunityActions community={c} />
              <GatedLink href={`/create-activity?community=${c.id}`} returnTo={`/create-activity?community=${c.id}`} className={buttonVariants({ size: "lg", variant: "outline" })}>
                <CalendarPlus aria-hidden /> Host an activity
              </GatedLink>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0">
            <section aria-labelledby="about">
              <h2 id="about" className="text-xl font-bold">About</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">{c.description}</p>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Interests">
                {c.interests.map((i) => (
                  <li key={i}><Badge variant="outline" className="px-3 py-1 text-sm">{i}</Badge></li>
                ))}
              </ul>
            </section>

            <section className="mt-10" aria-labelledby="upcoming">
              <h2 id="upcoming" className="text-xl font-bold">Upcoming activities</h2>
              {upcoming.items.length === 0 ? (
                <EmptyState
                  className="py-10"
                  icon={CalendarClock}
                  title="Nothing scheduled right now"
                  description="Join the community to be notified when the next activity is posted."
                />
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2">
                  {upcoming.items.map((a) => (
                    <ActivityCard key={a.id} activity={a} />
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            {c.recurring.length > 0 && (
              <div className="rounded-lg border border-border bg-surface p-5">
                <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal">
                  <Repeat className="size-4 text-primary" aria-hidden /> Recurring activities
                </h2>
                <ul className="mt-3 space-y-3">
                  {c.recurring.map((r) => (
                    <li key={r.title}>
                      <p className="text-sm font-medium">{r.title}</p>
                      <p className="text-xs text-muted-foreground">{r.schedule}</p>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-muted-foreground">Members can follow recurring activities to get reminders.</p>
              </div>
            )}

            <div className="rounded-lg border border-border bg-surface p-5">
              <h2 className="font-sans text-sm font-semibold tracking-normal">Organiser</h2>
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={c.organiser.name} />
                <p className="flex items-center gap-1.5 font-medium">
                  {c.organiser.name}
                  {c.organiser.verified && <BadgeCheck className="size-4 text-primary" aria-label="Verified" />}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-5">
              <h2 className="font-sans text-sm font-semibold tracking-normal">Community guidelines</h2>
              <ul className="mt-3 space-y-2">
                {c.guidelines.map((g) => (
                  <li key={g} className="flex gap-2.5 text-sm text-muted-foreground">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-secondary" aria-hidden />
                    {g}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Plus MeetNear&apos;s <Link href="/safety" className="text-primary hover:underline">community guidelines</Link>.
              </p>
            </div>

            <GatedLink href="/contact?topic=safety" returnTo={`/communities/${c.slug}?report=1`} className="flex items-center justify-center gap-2 py-2 text-sm font-medium text-muted-foreground hover:text-destructive">
              <Flag className="size-4" aria-hidden /> Report this community
            </GatedLink>
          </aside>
        </div>
      </Container>
    </>
  );
}
