import { Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Button } from "@/components/ui/button";
import { safetyFeatures } from "@/features/marketing/content";

export const metadata: Metadata = {
  title: "Safety",
  description: "How MeetNear keeps meeting new people safe — verified profiles, public venues, reporting and our community guidelines.",
  alternates: { canonical: "/safety" },
};

const tips = {
  "Before you go": [
    "Check the host's verification badge, rating and the activity details.",
    "Read the group rules and cancellation policy.",
    "Tell a friend or family member where you're going and when you'll be back.",
    "Plan your own transport there and back.",
  ],
  "At the activity": [
    "Meet only at the listed public venue. Don't agree to move to a private place.",
    "Keep your belongings with you and stay in public areas.",
    "Trust your instincts — it's always okay to leave.",
    "Don't share your home address, phone number or financial details.",
  ],
  "Afterwards": [
    "Leave an honest review to help others.",
    "Report anything that made you uncomfortable, even if it seems small.",
    "Block anyone you don't want to hear from — they won't be notified.",
  ],
};

const guidelines = [
  { title: "Be respectful", text: "No harassment, hate speech, discrimination, threats or bullying — online or in person." },
  { title: "Respect consent and boundaries", text: "MeetNear is not a dating app. Unwanted advances or contact after someone says no are not tolerated." },
  { title: "Be real", text: "Use your real name and photo. No fake profiles, impersonation or misleading activities." },
  { title: "Keep it public", text: "Activities must take place at public, accessible venues. Never ask people to meet at a home." },
  { title: "Be honest about money", text: "Fees must be clearly stated and only cover genuine costs. No selling, recruiting or MLM pitches." },
  { title: "No dangerous or illegal activity", text: "Nothing illegal, and no activities that put participants at unreasonable risk." },
  { title: "Show up, or say so", text: "Leave the group in good time if you can't make it so someone else can join." },
];

export default function SafetyPage() {
  return (
    <>
      <PageHero
        eyebrow="Trust & safety"
        title="Meeting new people should feel exciting, not risky"
        description="Safety is built into how MeetNear works — from verified profiles to public meeting points. Here's what we do, and what you can do."
      />

      <Section>
        <Container>
          <h2 className="text-3xl font-bold">What MeetNear does</h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {safetyFeatures.map(({ Icon, title, text }) => (
              <li key={title} className="rounded-lg border border-border bg-surface p-6">
                <div className="flex size-11 items-center justify-center rounded-md bg-secondary-soft text-secondary">
                  <Icon className="size-5" aria-hidden />
                </div>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section className="border-y border-border bg-surface">
        <Container>
          <h2 className="text-3xl font-bold">Safety tips</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {Object.entries(tips).map(([heading, items]) => (
              <div key={heading}>
                <h3 className="text-lg font-bold">{heading}</h3>
                <ul className="mt-4 space-y-3">
                  {items.map((t) => (
                    <li key={t} className="flex gap-3 text-sm text-muted-foreground">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-secondary" aria-hidden />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section id="guidelines" className="scroll-mt-20">
        <Container className="max-w-3xl">
          <h2 className="text-3xl font-bold">Community guidelines</h2>
          <p className="mt-3 text-muted-foreground">
            Everyone on MeetNear agrees to these. Breaking them can lead to removal from activities, suspension or a permanent ban.
          </p>
          <ol className="mt-8 space-y-5">
            {guidelines.map((g, i) => (
              <li key={g.title} className="flex gap-4">
                <span className="font-display text-lg font-extrabold text-primary">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-sans text-base font-semibold tracking-normal">{g.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{g.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section className="pt-0 md:pt-0">
        <Container className="max-w-3xl">
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 md:p-8">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Phone className="size-5 text-destructive" aria-hidden /> In an emergency
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              If you are in immediate danger, call <strong className="text-foreground">112</strong> (national emergency number). For
              women&apos;s safety, the helpline is <strong className="text-foreground">181</strong>. Then report the activity or user on
              MeetNear so our team can act.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link href="/contact?topic=safety">Report a safety concern</Link>
            </Button>
          </div>
        </Container>
      </Section>
    </>
  );
}
