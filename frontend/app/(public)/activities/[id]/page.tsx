import {
  BadgeCheck,
  CalendarDays,
  ChevronLeft,
  Clock,
  Flag,
  IndianRupee,
  MapPin,
  Navigation,
  Star,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Container } from "@/components/layout/container";
import { Avatar } from "@/components/shared/avatar";
import { DemoBadge } from "@/components/shared/demo-badge";
import { SafetyNotice } from "@/components/shared/safety-notice";
import { Badge } from "@/components/ui/badge";
import { ActivityActions } from "@/features/activities/activity-actions";
import { HostPanel } from "@/features/activities/host-panel";
import { GatedLink } from "@/features/auth/gated-link";
import { config } from "@/lib/config";
import { formatLongDate, formatTimeRange } from "@/lib/dates";
import { osmEmbedUrl, osmLinkUrl } from "@/lib/geo";
import { cn, formatActivityTime, formatFee, spotsLeft } from "@/lib/utils";
import { requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const dynamic = "force-dynamic";

// Cookies are forwarded so the API returns this visitor's view (membership, meeting point, host tools).
const getActivity = cache(async (id: string) => services.activities.get(id, { cookieHeader: await requestCookieHeader() }));

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ join?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const a = await getActivity(id);
  if (!a) return { title: "Activity not found" };
  const title = `${a.title} · ${a.city.name}`;
  const description = `${a.category.name} on ${formatActivityTime(a.startsAt, a.timezone)} at ${a.venueName}, ${a.city.name}. ${spotsLeft(a.participantCount, a.maxParticipants)} spots left · ${formatFee(a.feePaise)}.`;
  return {
    title,
    description,
    alternates: { canonical: `/activities/${a.id}` },
    // Demo and private activities must not be indexed.
    robots: a.isDemo || a.visibility === "PRIVATE" ? { index: false, follow: true } : undefined,
    openGraph: { title, description, type: "article", images: [{ url: a.coverImageUrl }] },
  };
}

export default async function ActivityPage({ params, searchParams }: Props) {
  const { id } = await params;
  const joinIntent = (await searchParams).join === "1";
  const a = await getActivity(id);
  if (!a) notFound();

  const left = spotsLeft(a.participantCount, a.maxParticipants);
  const full = left === 0;
  const pct = Math.round((a.participantCount / a.maxParticipants) * 100);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: a.title,
    description: a.description,
    startDate: a.startsAt,
    endDate: a.endsAt,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    image: [a.coverImageUrl],
    location: {
      "@type": "Place",
      name: a.venueName,
      address: { "@type": "PostalAddress", streetAddress: a.venueAddress, addressLocality: a.city.name, addressRegion: a.city.state, addressCountry: "IN" },
    },
    organizer: { "@type": "Person", name: a.host.name },
    offers: { "@type": "Offer", price: a.feePaise / 100, priceCurrency: "INR", availability: full ? "https://schema.org/SoldOut" : "https://schema.org/InStock", url: `${config.siteUrl}/activities/${a.id}` },
    maximumAttendeeCapacity: a.maxParticipants,
    remainingAttendeeCapacity: left,
  };

  const facts = [
    { Icon: CalendarDays, label: "Date", value: formatLongDate(a.startsAt, a.timezone) },
    { Icon: Clock, label: "Time", value: `${formatTimeRange(a.startsAt, a.endsAt, a.timezone)} IST` },
    { Icon: MapPin, label: "Venue", value: `${a.venueName}, ${a.venueAddress}` },
    { Icon: Navigation, label: "Meeting point", value: a.meetingPoint ?? "Shared with the group after you join" },
    { Icon: Users, label: "Group size", value: `${a.minParticipants}–${a.maxParticipants} people · ${a.minParticipants} needed to go ahead` },
    { Icon: IndianRupee, label: "Participation fee", value: a.feePaise > 0 ? `${formatFee(a.feePaise)} per person` : "Free" },
  ];

  return (
    <>
      {!a.isDemo && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Container className="pb-28 pt-6 lg:pb-16">
        <Link href="/discover" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden /> Back to discover
        </Link>

        {a.status === "CANCELLED" && (
          <p role="status" className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
            <strong className="font-semibold">This activity was cancelled by the host.</strong> It&apos;s kept here so members can see what happened.
          </p>
        )}
        {joinIntent && a.viewer?.canJoin && (
          <p role="status" className="mt-4 rounded-md border border-primary/30 bg-primary-soft px-4 py-2.5 text-sm">
            You&apos;re signed in. <strong className="font-semibold">Confirm with the {a.joinMode === "AUTO" ? "Join Now" : "Request to Join"} button</strong> to take your spot.
          </p>
        )}
        {a.isDemo && (
          <p className="mt-4 rounded-md border border-dashed border-border bg-surface px-4 py-2.5 text-sm text-muted-foreground">
            <strong className="font-semibold text-foreground">Demo activity.</strong> This is sample content showing how an activity page works — it isn&apos;t a real event.
          </p>
        )}

        <div className="relative mt-4 aspect-[16/9] overflow-hidden rounded-xl bg-surface-muted sm:aspect-[21/9]">
          <Image src={a.coverImageUrl.replace("w=800", "w=1600")} alt="" fill priority sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover" />
          <div className="absolute left-4 top-4 flex gap-2">
            <Badge variant="solid">{a.category.name}</Badge>
            {a.isDemo && <DemoBadge />}
          </div>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-primary">
              {formatActivityTime(a.startsAt, a.timezone)} · {a.city.name}, {a.city.state}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold md:text-4xl">{a.title}</h1>
            {a.community && (
              <p className="mt-2 text-sm text-muted-foreground">
                Organised in{" "}
                <Link href={`/communities/${a.community.slug ?? a.community.id}`} className="font-medium text-primary hover:underline">
                  {a.community.name}
                </Link>
              </p>
            )}

            <section className="mt-8" aria-labelledby="about">
              <h2 id="about" className="text-xl font-bold">About this activity</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">{a.description}</p>
            </section>

            <section className="mt-8 grid gap-4 sm:grid-cols-2" aria-label="Details">
              {facts.map(({ Icon, label, value }) => (
                <div key={label} className="flex gap-3 rounded-lg border border-border bg-surface p-4">
                  <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                    <p className="mt-0.5 text-sm font-medium text-foreground">{value}</p>
                  </div>
                </div>
              ))}
            </section>

            <section className="mt-8" aria-labelledby="where">
              <div className="flex items-end justify-between">
                <h2 id="where" className="text-xl font-bold">Where you&apos;ll meet</h2>
                <a href={osmLinkUrl(a.venueLocation)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline">
                  Open in map
                </a>
              </div>
              <div className="mt-3 overflow-hidden rounded-lg border border-border">
                <iframe
                  title={`Map of ${a.venueName}`}
                  src={osmEmbedUrl(a.venueLocation)}
                  loading="lazy"
                  className="h-64 w-full border-0"
                  referrerPolicy="no-referrer"
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Public venue. Exact meeting details are confirmed in the group chat.</p>
            </section>

            <section className="mt-8" aria-labelledby="rules">
              <h2 id="rules" className="text-xl font-bold">Group rules</h2>
              <ul className="mt-3 space-y-2">
                {a.rules.map((r) => (
                  <li key={r} className="flex gap-3 text-sm text-muted-foreground">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    {r}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-8" aria-labelledby="cancellation">
              <h2 id="cancellation" className="text-xl font-bold">Cancellation policy</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a.cancellationPolicy}</p>
            </section>

            <section className="mt-8" aria-labelledby="who">
              <h2 id="who" className="text-xl font-bold">Who&apos;s going ({a.participantCount})</h2>
              <ul className="mt-4 flex flex-wrap gap-3">
                <li className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 text-sm">
                  <Avatar name={a.host.name} size="sm" />
                  <span className="font-medium">{a.host.name}</span>
                  <Badge variant="default" className="text-[10px]">Host</Badge>
                </li>
                {a.members.map((m) => (
                  <li key={m.id} className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 text-sm">
                    <Avatar name={m.name} size="sm" />
                    {m.name}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Only first names and initials are shown. Profiles respect each member&apos;s privacy settings.</p>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-lg border border-border bg-surface p-5 shadow-card">
              <div className="flex items-baseline justify-between">
                <p className="font-display text-2xl font-extrabold">
                  {formatFee(a.feePaise)}
                  {a.feePaise > 0 && <span className="text-sm font-medium text-muted-foreground"> / person</span>}
                </p>
                <span className={cn("text-sm font-semibold", full ? "text-destructive" : "text-secondary")}>
                  {full ? "Full" : `${left} ${left === 1 ? "spot" : "spots"} left`}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Spots filled" aria-valuenow={a.participantCount} aria-valuemin={0} aria-valuemax={a.maxParticipants}>
                <div className={cn("h-full rounded-full", full ? "bg-destructive" : "bg-secondary")} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{a.participantCount} of {a.maxParticipants} joined</p>

              <ActivityActions activity={a} className="mt-5 w-full" />
              <p className="mt-2 text-center text-xs text-muted-foreground">
                {a.viewer?.isHost
                  ? "Members see the exact meeting point once they join."
                  : a.viewer?.isMember
                    ? "See the meeting point and members in the group."
                    : a.viewer?.joinRequestStatus === "PENDING"
                      ? "The host will review your request."
                      : full
                        ? "Join the community to hear about the next one."
                        : a.joinMode === "AUTO"
                          ? "You'll join instantly and get access to the group."
                          : "The host reviews requests before you're in."}
              </p>
            </div>

            {a.viewer?.isHost && <HostPanel activity={a} />}

            <div className="rounded-lg border border-border bg-surface p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Hosted by</p>
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={a.host.name} size="lg" />
                <div>
                  <p className="flex items-center gap-1.5 font-semibold">
                    {a.host.name}
                    {a.host.verified && <BadgeCheck className="size-4 text-primary" aria-label="Verified" />}
                  </p>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    {a.host.rating != null ? (
                      <>
                        <Star className="size-3.5 fill-warning text-warning" aria-hidden /> {a.host.rating.toFixed(1)} host rating
                      </>
                    ) : (
                      "New host — no ratings yet"
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">{a.host.verified ? "Phone & email verified" : "Email verified"}</p>
                </div>
              </div>
            </div>

            <SafetyNotice />

            {/* In-app reporting ships with moderation (Phase 5); until then reports go to the safety inbox. */}
            <GatedLink
              href={`/contact?topic=safety`}
              returnTo={`/activities/${a.id}?report=1`}
              className="flex items-center justify-center gap-2 py-2 text-sm font-medium text-muted-foreground hover:text-destructive"
            >
              <Flag className="size-4" aria-hidden /> Report this activity
            </GatedLink>
          </aside>
        </div>
      </Container>

      {/* Mobile sticky join bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-4">
          <div className="min-w-0">
            <p className="font-display text-lg font-extrabold leading-tight">{formatFee(a.feePaise)}</p>
            <p className={cn("text-xs font-semibold", full ? "text-destructive" : "text-secondary")}>{full ? "Full" : `${left} left`}</p>
          </div>
          <ActivityActions activity={a} compact className="flex-1" />
        </div>
      </div>
    </>
  );
}
