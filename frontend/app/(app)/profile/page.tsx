import { BadgeCheck, CalendarDays, Lock, Mail, MapPin, Pencil, Phone, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { Avatar } from "@/components/shared/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { config } from "@/lib/config";
import { getSession } from "@/lib/session";
import type { Visibility } from "@/types/account";

export const metadata: Metadata = { title: "Your profile" };

const visibilityLabel: Record<Visibility, string> = {
  PUBLIC: "Everyone",
  MEMBERS: "Signed-in members",
  PRIVATE: "Only you",
};

export default async function ProfilePage() {
  const user = (await getSession())!;
  const since = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(user.memberSince));

  return (
    <Container className="max-w-4xl py-10 md:py-14">
      <section className="rounded-xl border border-border bg-surface p-6 shadow-card md:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <Avatar name={user.fullName} size="lg" className="size-20 text-2xl" />
          <div className="flex-1">
            <h1 className="flex flex-wrap items-center gap-2 text-3xl font-extrabold">
              {user.fullName}
              {(user.phoneVerified || user.emailVerified) && <BadgeCheck className="size-6 text-primary" aria-label="Verified" />}
            </h1>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              {user.city && <li className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden /> {user.city.name}, {user.city.state}</li>}
              <li className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden /> Member since {since}</li>
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              {(config.emailVerification || user.emailVerified) && (
                <Badge variant={user.emailVerified ? "success" : "outline"}><Mail aria-hidden /> Email {user.emailVerified ? "verified" : "not verified"}</Badge>
              )}
              {(config.phoneVerification || user.phoneVerified) && (
                <Badge variant={user.phoneVerified ? "success" : "outline"}><Phone aria-hidden /> Phone {user.phoneVerified ? "verified" : "not verified"}</Badge>
              )}
            </div>
          </div>
          <Button asChild variant="outline">
            <Link href="/profile/edit"><Pencil aria-hidden /> Edit profile</Link>
          </Button>
        </div>

        <div className="mt-6 border-t border-border pt-6">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">About</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed">
            {user.bio ?? <span className="text-muted-foreground">No bio yet. <Link href="/profile/edit#basics" className="text-primary hover:underline">Add one</Link> so people know who they&apos;re meeting.</span>}
          </p>
        </div>

        <div className="mt-6">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted-foreground">Interests</h2>
          {user.interests.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {user.interests.map((i) => (
                <li key={i.id}><Badge variant="default" className="px-3 py-1 text-sm">{i.name}</Badge></li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              None yet. <Link href="/profile/edit#interests" className="text-primary hover:underline">Pick a few</Link>.
            </p>
          )}
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3" aria-label="Activity stats">
        {[
          { label: "Activities hosted", value: user.stats.hosted },
          { label: "Activities attended", value: user.stats.attended },
          { label: "Host rating", value: user.stats.rating != null ? user.stats.rating.toFixed(1) : "—", icon: true },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-surface p-5">
            <p className="flex items-center gap-1.5 font-display text-3xl font-extrabold">
              {s.icon && s.value !== "—" && <Star className="size-6 fill-warning text-warning" aria-hidden />}
              {s.value}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 rounded-lg border border-border bg-surface p-6">
        <h2 className="text-lg font-bold">Reviews</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {user.stats.ratingCount === 0 ? "No reviews yet. People you meet can review you after an activity." : `${user.stats.ratingCount} reviews`}
        </p>
      </section>

      <section className="mt-6 rounded-lg border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Lock className="size-5 text-primary" aria-hidden /> Privacy</h2>
          <Link href="/profile/edit#privacy" className="text-sm font-medium text-primary hover:underline">Change</Link>
        </div>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Who can see your profile</dt><dd className="mt-0.5 font-medium">{visibilityLabel[user.privacy.profileVisibility]}</dd></div>
          <div><dt className="text-muted-foreground">Who can see your activity history</dt><dd className="mt-0.5 font-medium">{visibilityLabel[user.privacy.activityHistoryVisibility]}</dd></div>
          <div><dt className="text-muted-foreground">Location</dt><dd className="mt-0.5 font-medium">{user.privacy.locationSharing === "CITY" ? "City only" : "Not shared"}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">Your email address is never shown to other members.</p>
      </section>
    </Container>
  );
}
