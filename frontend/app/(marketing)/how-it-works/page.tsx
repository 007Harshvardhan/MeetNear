import { ArrowRight, CalendarPlus, CheckCircle2, ChevronDown, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Button } from "@/components/ui/button";
import { howItWorksSteps } from "@/features/marketing/content";

export const metadata: Metadata = {
  title: "How it works",
  description: "Discover activities, find people nearby, join or host, and meet in real life — here's how MeetNear works.",
  alternates: { canonical: "/how-it-works" },
};

const joinerSteps = [
  "Search by interest, city, date, distance or price — no account needed to browse.",
  "Open an activity to see the host, the venue, who's going, the rules and the cost.",
  "Tap Join Now, or Request to Join if the host approves members.",
  "Chat with the group, then meet at the public venue.",
  "Afterwards, leave a review to help others find great hosts.",
];

const hostSteps = [
  "Create an activity: what, where (a public venue), when, how many people and any fee.",
  "Choose whether people join instantly or you approve each request.",
  "Share the link or let people nearby discover it.",
  "Use the group chat for updates; changes to time or place notify everyone.",
  "Mark it complete — regulars can follow your community for next time.",
];

const faqs = [
  { q: "Is MeetNear free?", a: "Joining and hosting are free. Some hosts charge a small participation fee to cover costs like turf booking — it's always shown upfront in rupees." },
  { q: "Do I need to share my location?", a: "No. You can browse by city. If you choose “Near me”, your approximate location is used for that search only and is never stored or shown to anyone." },
  { q: "Do I need to share my phone number?", a: "No. You sign up with your email, and other members never see your contact details. Coordination happens in your MeetNear group." },
  { q: "What if the host cancels?", a: "Everyone in the group is notified immediately. For paid activities, cancellation by the host means an automatic full refund." },
  { q: "Can I host if I'm new to a city?", a: "Absolutely — that's one of the best ways to meet people. Pick a well-known public venue and keep the first activity small." },
  { q: "Which cities does MeetNear support?", a: "Anywhere in India. We're focusing on 15 cities to start, but you can host or search in any city or town." },
];

function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-6 space-y-4">
      {steps.map((s, i) => (
        <li key={s} className="flex gap-4">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">{i + 1}</span>
          <span className="pt-0.5 text-muted-foreground">{s}</span>
        </li>
      ))}
    </ol>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="Four steps from “anyone up for this?” to a great day out"
        description="Whether you want to join something or start something, MeetNear takes care of finding the people."
      />

      <Section>
        <Container>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorksSteps.map(({ Icon, title, text }, i) => (
              <li key={title} className="rounded-lg border border-border bg-surface p-6 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="flex size-11 items-center justify-center rounded-md bg-primary-soft text-primary">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <span className="font-display text-sm font-bold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h2 className="mt-5 text-lg font-bold">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section className="border-y border-border bg-surface">
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <Search className="size-7 text-primary" aria-hidden />
            <h2 className="mt-4 text-2xl font-bold">If you want to join</h2>
            <StepList steps={joinerSteps} />
            <Button asChild className="mt-8"><Link href="/discover">Find an activity <ArrowRight aria-hidden /></Link></Button>
          </div>
          <div>
            <CalendarPlus className="size-7 text-secondary" aria-hidden />
            <h2 className="mt-4 text-2xl font-bold">If you want to host</h2>
            <StepList steps={hostSteps} />
            <Button asChild variant="outline" className="mt-8"><Link href="/create-activity">Host an activity <ArrowRight aria-hidden /></Link></Button>
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl">
          <h2 className="text-3xl font-bold">Frequently asked questions</h2>
          <div className="mt-8 divide-y divide-border rounded-lg border border-border bg-surface">
            {faqs.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-success" aria-hidden />
            Still have questions? <Link href="/contact" className="font-medium text-primary hover:underline">Contact us</Link>
          </p>
        </Container>
      </Section>
    </>
  );
}
