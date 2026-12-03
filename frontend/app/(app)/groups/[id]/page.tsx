import { BadgeCheck, CalendarDays, ChevronLeft, Clock, MapPin, MessagesSquare, Navigation } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { Avatar } from "@/components/shared/avatar";
import { DemoBadge } from "@/components/shared/demo-badge";
import { SafetyNotice } from "@/components/shared/safety-notice";
import { Badge } from "@/components/ui/badge";
import { ActivityActions } from "@/features/activities/activity-actions";
import { formatLongDate, formatTimeRange } from "@/lib/dates";
import { osmEmbedUrl, osmLinkUrl } from "@/lib/geo";
import { requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "Group" };

type Props = { params: Promise<{ id: string }> };

export default async function GroupPage({ params }: Props) {
  const { id } = await params;
  const group = await services.activities.group(id, { cookieHeader: await requestCookieHeader() });
  if (!group) notFound(); // not a member (or doesn't exist): don't reveal which
  const { activity: a, members } = group;

  return (
    <Container className="max-w-5xl py-10 md:py-14">
      <Link href="/my-groups" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> My groups
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge>{a.category.name}</Badge>
        {a.status === "CANCELLED" && <Badge variant="destructive">Cancelled</Badge>}
        {a.isDemo && <DemoBadge />}
      </div>
      <h1 className="mt-2 text-3xl font-extrabold">{a.title}</h1>
      <Link href={`/activities/${a.id}`} className="mt-1 inline-block text-sm font-medium text-primary hover:underline">View activity page</Link>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section aria-labelledby="plan" className="rounded-lg border border-border bg-surface p-6">
            <h2 id="plan" className="text-lg font-bold">The plan</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex gap-3"><CalendarDays className="size-5 text-primary" aria-hidden /><div><dt className="text-muted-foreground">Date</dt><dd className="font-medium">{formatLongDate(a.startsAt, a.timezone)}</dd></div></div>
              <div className="flex gap-3"><Clock className="size-5 text-primary" aria-hidden /><div><dt className="text-muted-foreground">Time</dt><dd className="font-medium">{formatTimeRange(a.startsAt, a.endsAt, a.timezone)} IST</dd></div></div>
              <div className="flex gap-3"><MapPin className="size-5 text-primary" aria-hidden /><div><dt className="text-muted-foreground">Venue</dt><dd className="font-medium">{a.venueName}, {a.venueAddress}</dd></div></div>
              <div className="flex gap-3"><Navigation className="size-5 text-primary" aria-hidden /><div><dt className="text-muted-foreground">Meeting point</dt><dd className="font-medium">{a.meetingPoint}</dd></div></div>
            </dl>
            <div className="mt-5 overflow-hidden rounded-md border border-border">
              <iframe title={`Map of ${a.venueName}`} src={osmEmbedUrl(a.venueLocation)} loading="lazy" className="h-56 w-full border-0" referrerPolicy="no-referrer" />
            </div>
            <a href={osmLinkUrl(a.venueLocation)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">Open in map</a>
          </section>

          <section aria-labelledby="chat" className="rounded-lg border border-dashed border-border bg-surface p-6">
            <h2 id="chat" className="flex items-center gap-2 text-lg font-bold"><MessagesSquare className="size-5 text-primary" aria-hidden /> Group chat</h2>
            <p className="mt-2 text-sm text-muted-foreground">Real-time group chat is coming next. Until then, coordinate at the meeting point above — please don&apos;t share personal phone numbers.</p>
          </section>

          {a.rules.length > 0 && (
            <section aria-labelledby="rules" className="rounded-lg border border-border bg-surface p-6">
              <h2 id="rules" className="text-lg font-bold">Group rules</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">{a.rules.map((r) => <li key={r}>{r}</li>)}</ul>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <section aria-labelledby="members" className="rounded-lg border border-border bg-surface p-5">
            <h2 id="members" className="text-lg font-bold">Who&apos;s going ({members.length}/{a.maxParticipants})</h2>
            <ul className="mt-4 space-y-3">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3">
                  <Avatar name={m.name} size="sm" />
                  <span className="flex-1 text-sm font-medium">
                    {m.name}
                    {m.verified && <BadgeCheck className="ml-1 inline size-3.5 text-primary" aria-label="Verified" />}
                  </span>
                  {m.role === "HOST" && <Badge>Host</Badge>}
                </li>
              ))}
            </ul>
          </section>
          <ActivityActions activity={a} inGroup className="w-full" />
          <SafetyNotice />
        </aside>
      </div>
    </Container>
  );
}
