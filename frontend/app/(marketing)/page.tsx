import { ArrowRight, CalendarClock, MapPin, ShieldCheck, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Container, Section, SectionHeading } from "@/components/layout/container";
import { DemoBadge } from "@/components/shared/demo-badge";
import { Reveal } from "@/components/shared/reveal";
import { SwipeRow } from "@/components/shared/swipe-row";
import { Button } from "@/components/ui/button";
import { ActivityCard } from "@/features/activities/activity-card";
import { CategoryCard } from "@/features/activities/category-card";
import { CityCard } from "@/features/cities/city-card";
import { CommunityCard } from "@/features/communities/community-card";
import { HeroSearch } from "@/features/discovery/hero-search";
import { howItWorksSteps, safetyFeatures } from "@/features/marketing/content";
import { isDemoMode, services } from "@/services";

// Activity times are relative to "now", so render per request rather than at build time.
export const dynamic = "force-dynamic";

const heroPhotos = {
  main: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=70",
  top: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=600&q=70",
  bottom: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=600&q=70",
};

const quickSearches = ["Cricket", "Trekking", "Badminton", "Food", "Cycling"];

export default async function HomePage() {
  const [trending, categories, communities, cities] = await Promise.all([
    services.activities.list({ sort: "popular", size: 6, hasSlots: true }),
    services.catalog.categories(),
    services.communities.list({ size: 6 }),
    services.catalog.citiesWithStats(),
  ]);

  const featuredCities = cities
    .filter((c) => c.featured)
    .sort((a, b) => b.upcomingActivities - a.upcomingActivities || a.name.localeCompare(b.name))
    .slice(0, 8);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <div className="relative -mt-16 pt-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[radial-gradient(60%_50%_at_85%_10%,color-mix(in_srgb,var(--primary)_12%,transparent),transparent),radial-gradient(40%_40%_at_0%_90%,color-mix(in_srgb,var(--secondary)_10%,transparent),transparent)]"
        />
        <Container className="grid items-center gap-12 py-14 md:py-20 lg:grid-cols-12 lg:gap-8 lg:py-24">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted-foreground shadow-sm">
              <span className="size-1.5 rounded-full bg-secondary" aria-hidden />
              You don&apos;t need a group of friends to enjoy life.
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] text-foreground sm:text-5xl lg:text-6xl">
              Your people are <span className="text-primary">closer</span> than you think.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Find people nearby who love doing what you love. Play, travel, explore and create unforgettable experiences
              together.
            </p>

            <div className="relative z-20 mt-8 max-w-2xl">
              <HeroSearch cities={cities} />
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Popular:</span>
                {quickSearches.map((s) => (
                  <Link
                    key={s}
                    href={`/discover?q=${encodeURIComponent(s)}`}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {s}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/discover">
                  Explore Activities <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/communities/new">Create Your First Group</Link>
              </Button>
            </div>
          </div>

          {/* Phones and tablets: a compact photo strip so the first screen isn't text-only */}
          <div className="relative -mx-4 sm:mx-0 lg:hidden" aria-hidden>
            <div className="flex gap-3 overflow-hidden px-4 sm:px-0">
              <div className="relative aspect-[3/4] w-[46%] shrink-0 overflow-hidden rounded-xl shadow-card sm:w-[38%]">
                <Image src={heroPhotos.main} alt="" fill priority sizes="(min-width: 640px) 38vw, 46vw" className="object-cover" />
              </div>
              <div className="flex w-[46%] shrink-0 flex-col gap-3 sm:w-[30%]">
                <div className="relative flex-1 overflow-hidden rounded-xl shadow-card">
                  <Image src={heroPhotos.top} alt="" fill sizes="(min-width: 640px) 30vw, 46vw" className="object-cover" />
                </div>
                <div className="relative flex-1 overflow-hidden rounded-xl shadow-card">
                  <Image src={heroPhotos.bottom} alt="" fill sizes="(min-width: 640px) 30vw, 46vw" className="object-cover" />
                </div>
              </div>
              <div className="relative hidden aspect-[3/4] w-[30%] shrink-0 overflow-hidden rounded-xl shadow-card sm:block">
                <Image src={categories[4]?.imageUrl ?? heroPhotos.main} alt="" fill sizes="30vw" className="object-cover" />
              </div>
            </div>
            <div className="absolute bottom-3 left-7 flex items-center gap-2 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold shadow-card backdrop-blur sm:left-3">
              <ShieldCheck className="size-4 text-success" />
              Public meeting points
            </div>
          </div>

          {/* Visual composition */}
          <div className="relative hidden lg:col-span-6 lg:block">
            <div className="relative ml-auto grid h-[520px] max-w-[560px] grid-cols-5 grid-rows-6 gap-4">
              <div className="relative col-span-3 row-span-6 overflow-hidden rounded-xl shadow-card">
                <Image src={heroPhotos.main} alt="Friends with arms around each other watching a sunset" fill priority sizes="340px" className="object-cover" />
              </div>
              <div className="relative col-span-2 row-span-3 overflow-hidden rounded-xl shadow-card">
                <Image src={heroPhotos.top} alt="Cricket ground at sunset" fill sizes="220px" className="object-cover" />
              </div>
              <div className="relative col-span-2 row-span-3 overflow-hidden rounded-xl shadow-card">
                <Image src={heroPhotos.bottom} alt="Group of friends sharing a meal" fill sizes="220px" className="object-cover" />
              </div>
            </div>

            {/* Illustrative preview card */}
            <div className="absolute -left-4 bottom-10 w-72 rounded-lg border border-border bg-surface/95 p-4 shadow-pop backdrop-blur" aria-hidden>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">Cricket · Patna</span>
                <DemoBadge />
              </div>
              <p className="mt-1.5 font-display text-sm font-bold">Evening cricket — need 3 more players</p>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5"><CalendarClock className="size-3.5" /> Today, 6:00 PM</p>
                <p className="flex items-center gap-1.5"><MapPin className="size-3.5" /> 2.5 km away</p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium"><Users className="size-3.5" /> 3/6 joined</span>
                <span className="rounded-md bg-secondary-soft px-2 py-1 text-xs font-semibold text-secondary">3 spots left</span>
              </div>
            </div>

            <div className="absolute -right-2 top-8 flex items-center gap-2 rounded-full border border-border bg-surface/95 px-3 py-2 text-xs font-semibold shadow-card backdrop-blur">
              <ShieldCheck className="size-4 text-success" aria-hidden />
              Public meeting points
            </div>
          </div>
        </Container>
      </div>

      {/* ---------- Categories ---------- */}
      <Section className="pt-6 md:pt-10">
        <Container>
          <Reveal>
          <SectionHeading
            eyebrow="Popular activities"
            title="What do you feel like doing?"
            description="Pick an interest and see what's happening around you."
          />
          {/* Phones: a swipeable row. Larger screens: a grid. */}
          <SwipeRow label="Activity categories" gridClassName="sm:grid-cols-4 lg:grid-cols-6" itemClassName="w-[38%] sm:w-auto">
            {categories.map((cat) => <CategoryCard key={cat.id} category={cat} />)}
          </SwipeRow>
        </Reveal>
        </Container>
      </Section>

      {/* ---------- How it works ---------- */}
      <Section className="border-y border-border bg-surface">
        <Container>
          <Reveal>
          <SectionHeading
            eyebrow="How MeetNear works"
            title="From “anyone up for this?” to a plan, in minutes"
            action={
              <Button asChild variant="outline">
                <Link href="/how-it-works">Learn more <ArrowRight aria-hidden /></Link>
              </Button>
            }
          />
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorksSteps.map(({ Icon, title, text }, i) => (
              <li key={title} className="relative rounded-lg border border-border bg-background p-6">
                <span className="absolute right-5 top-5 font-display text-sm font-bold text-muted-foreground/60">0{i + 1}</span>
                <div className="flex size-11 items-center justify-center rounded-md bg-primary-soft text-primary">
                  <Icon className="size-5" aria-hidden />
                </div>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
        </Container>
      </Section>

      {/* ---------- Trending ---------- */}
      <Section>
        <Container>
          <Reveal>
          <SectionHeading
            eyebrow="Trending now"
            title="Activities filling up fast"
            description={
              isDemoMode
                ? "These are sample activities to show how MeetNear works. Real activities near you appear here once hosts start publishing."
                : "Join something this week before the spots are gone."
            }
            action={
              <Button asChild variant="outline">
                <Link href="/discover">See all <ArrowRight aria-hidden /></Link>
              </Button>
            }
          />
          <SwipeRow label="Trending activities" gridClassName="sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
            {trending.items.map((a) => <ActivityCard key={a.id} activity={a} />)}
          </SwipeRow>
        </Reveal>
        </Container>
      </Section>

      {/* ---------- Communities ---------- */}
      <Section className="pt-0 md:pt-0">
        <Container>
          <Reveal>
          <SectionHeading
            eyebrow="Popular communities"
            title="Groups that meet again and again"
            description="Join a community to hear about every game, trek and meetup it organises — or start one for your own crew."
            action={
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href="/communities">All communities <ArrowRight aria-hidden /></Link>
                </Button>
                <Button asChild>
                  <Link href="/communities/new">Start a community</Link>
                </Button>
              </div>
            }
          />
          <SwipeRow label="Popular communities" gridClassName="sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {communities.items.map((c) => <CommunityCard key={c.id} community={c} />)}
          </SwipeRow>
        </Reveal>
        </Container>
      </Section>

      {/* ---------- Cities ---------- */}
      <Section className="border-y border-border bg-surface">
        <Container>
          <Reveal>
          <SectionHeading
            eyebrow="Across India"
            title="Find your people in your city"
            description="From metros to smaller towns — MeetNear works wherever you are."
            action={
              <Button asChild variant="outline">
                <Link href="/cities">All cities <ArrowRight aria-hidden /></Link>
              </Button>
            }
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {featuredCities.map((city, i) => (
              <CityCard key={city.id} city={city} index={i} />
            ))}
          </div>
        </Reveal>
        </Container>
      </Section>

      {/* ---------- Trust & safety ---------- */}
      <Section>
        <Container>
          <Reveal>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="mb-2 text-sm font-semibold text-primary">Trust &amp; safety</p>
              <h2 className="text-3xl font-bold md:text-4xl">Built for meeting strangers safely</h2>
              <p className="mt-4 text-muted-foreground">
                Meeting new people should feel exciting, not risky. Safety information is shown on every activity before you
                join.
              </p>
              <Button asChild variant="outline" className="mt-6">
                <Link href="/safety">Read our safety guide <ArrowRight aria-hidden /></Link>
              </Button>
            </div>
            <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:col-span-8">
              {safetyFeatures.map(({ Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-secondary-soft text-secondary">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <div>
                    <h3 className="font-sans text-base font-semibold tracking-normal">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        </Container>
      </Section>

      {/* ---------- Final CTA ---------- */}
      <Section className="pt-0 md:pt-0">
        <Container>
          <Reveal>
          <div className="relative overflow-hidden rounded-xl bg-navy px-6 py-14 text-center sm:px-12 md:py-20 dark:bg-surface dark:ring-1 dark:ring-border">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_0%,color-mix(in_srgb,var(--primary)_35%,transparent),transparent)]"
            />
            <h2 className="relative mx-auto max-w-2xl text-3xl font-extrabold text-white md:text-5xl">
              Your next great experience starts with one connection.
            </h2>
            <p className="relative mx-auto mt-4 max-w-lg text-slate-300">
              Nobody should miss out just because their friends are busy.
            </p>
            <Button asChild size="lg" className="relative mt-8">
              <Link href="/discover">
                Find Your People <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </Reveal>
        </Container>
      </Section>
    </>
  );
}
