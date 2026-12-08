import { ArrowRight, CalendarPlus, CalendarSearch, CheckCircle2, Circle, Compass, UserRound, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { completionPercent, setupSteps } from "@/features/account/profile-completion";
import { MyActivityRow } from "@/features/activities/my-activity-row";
import { getSession, requestCookieHeader } from "@/lib/session";
import { services } from "@/services";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = (await getSession())!;
  const upcoming = (await services.activities.mine("upcoming", { cookieHeader: await requestCookieHeader() })).slice(0, 5);
  const steps = setupSteps(user);
  const pct = completionPercent(user);
  const firstName = user.fullName.split(/\s+/)[0];

  return (
    <Container className="py-10 md:py-14">
      <h1 className="text-3xl font-extrabold md:text-4xl">Hi {firstName} 👋</h1>
      <p className="mt-2 text-muted-foreground">
        {user.city ? `Here's what's going on around ${user.city.name}.` : "Welcome to MeetNear. Let's get you set up."}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {pct < 100 && (
            <section aria-labelledby="setup" className="rounded-lg border border-border bg-surface p-6 shadow-card">
              <div className="flex items-center justify-between gap-4">
                <h2 id="setup" className="text-lg font-bold">Finish setting up</h2>
                <span className="text-sm font-semibold text-primary">{pct}% complete</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Profile completion" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
              <ul className="mt-5 divide-y divide-border">
                {steps.map((s) => (
                  <li key={s.id}>
                    <Link href={s.href} className={cn("flex items-center gap-3 py-3", s.done && "pointer-events-none")} aria-disabled={s.done}>
                      {s.done ? (
                        <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Done" />
                      ) : (
                        <Circle className="size-5 shrink-0 text-muted-foreground" aria-label="To do" />
                      )}
                      <span className="flex-1">
                        <span className={cn("block text-sm font-semibold", s.done && "text-muted-foreground line-through")}>{s.label}</span>
                        {!s.done && <span className="block text-xs text-muted-foreground">{s.description}</span>}
                      </span>
                      {!s.done && <ArrowRight className="size-4 text-muted-foreground" aria-hidden />}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="yours" className="rounded-lg border border-border bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 id="yours" className="text-lg font-bold">Coming up</h2>
              {upcoming.length > 0 && <Link href="/my-activities" className="text-sm font-medium text-primary hover:underline">See all</Link>}
            </div>
            {upcoming.length > 0 ? (
              <ul className="space-y-3 p-4">{upcoming.map((a) => <li key={a.id}><MyActivityRow activity={a} /></li>)}</ul>
            ) : (
            <EmptyState
              icon={CalendarSearch}
              title="Nothing planned yet"
              description="Activities you join or host will show up here, with reminders and group chat."
              action={
                <Button asChild>
                  <Link href={user.city ? `/discover?city=${user.city.slug}` : "/discover"}>Find something to do</Link>
                </Button>
              }
            />
            )}
          </section>
        </div>

        <aside className="space-y-4">
          {[
            { href: user.city ? `/discover?city=${user.city.slug}` : "/discover", Icon: Compass, title: "Discover activities", text: "Search by interest, date and distance." },
            { href: "/communities", Icon: Compass, title: "Browse communities", text: "Groups that meet regularly." },
            { href: "/create-activity", Icon: CalendarPlus, title: "Host an activity", text: "Post a plan and let people join." },
            { href: "/communities/new", Icon: UsersRound, title: "Start a community", text: "A home for your regular crew." },
            { href: "/my-communities", Icon: UsersRound, title: "My communities", text: "Groups you run or joined." },
            { href: "/profile", Icon: UserRound, title: "Your profile", text: "See what others see." },
          ].map(({ href, Icon, title, text }) => (
            <Link key={title} href={href} className="flex items-center gap-4 rounded-lg border border-border bg-surface p-4 transition-shadow hover:shadow-card-hover">
              <span className="flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-xs text-muted-foreground">{text}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          ))}
        </aside>
      </div>
    </Container>
  );
}
