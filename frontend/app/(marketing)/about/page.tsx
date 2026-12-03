import { ArrowRight, HeartHandshake, MapPinned, Sparkles, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, Section } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "MeetNear helps people across India find others who share their interests and meet in real life.",
  alternates: { canonical: "/about" },
};

const values = [
  { Icon: Users, title: "People first", text: "We measure success in games played, trails walked and friendships made — not time spent scrolling." },
  { Icon: HeartHandshake, title: "Safe by default", text: "Public venues, verified profiles and clear rules are built in, not bolted on." },
  { Icon: MapPinned, title: "All of India", text: "Built for Patna as much as Bengaluru — fast on low-end phones and slow networks." },
  { Icon: Sparkles, title: "Honest", text: "No fake numbers, no fake users. If something is a demo, we label it." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About MeetNear"
        title="Nobody should miss out just because their friends are busy."
        description="MeetNear connects people through shared interests and real-world experiences. Find people nearby, join what they're doing, or start something and let them come to you."
      />

      <Section>
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted shadow-card">
            <Image
              src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1000&q=70"
              alt="A group of friends sitting together with arms around each other"
              fill
              sizes="(min-width: 1024px) 600px, 100vw"
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="text-3xl font-bold">Why we&apos;re building this</h2>
            <div className="mt-5 space-y-4 leading-relaxed text-muted-foreground">
              <p>
                Think of someone who wants to play cricket but only has three players. Or someone who has just moved to a new city
                and would love a weekend trek but doesn&apos;t know anyone who hikes. The interest is there. The people are nearby.
                They just can&apos;t find each other.
              </p>
              <p>
                WhatsApp groups are closed and noisy. Event platforms are built for ticketed shows. Social networks keep you on your
                phone. MeetNear is built for one thing: getting people who share an interest into the same place at the same time.
              </p>
              <p>We&apos;re starting with sports, outdoors, food and everyday hangouts — the things people most often do together.</p>
            </div>
          </div>
        </Container>
      </Section>

      <Section className="border-t border-border bg-surface">
        <Container>
          <h2 className="text-3xl font-bold">What we believe</h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ Icon, title, text }) => (
              <li key={title} className="rounded-lg border border-border bg-background p-6">
                <Icon className="size-6 text-primary" aria-hidden />
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section>
        <Container className="text-center">
          <h2 className="text-3xl font-bold">Find your people. Make memories. Live more.</h2>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/discover">Explore activities <ArrowRight aria-hidden /></Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/contact">Get in touch</Link>
            </Button>
          </div>
        </Container>
      </Section>
    </>
  );
}
