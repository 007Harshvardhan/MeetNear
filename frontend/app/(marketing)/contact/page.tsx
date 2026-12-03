import { LifeBuoy, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { ContactForm } from "@/features/contact/contact-form";
import { contactSchema } from "@/features/contact/schema";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, feedback, partnerships or safety concerns — get in touch with the MeetNear team.",
  alternates: { canonical: "/contact" },
};

type Props = { searchParams: Promise<{ topic?: string }> };

export default async function ContactPage({ searchParams }: Props) {
  const { topic } = await searchParams;
  const parsed = contactSchema.shape.topic.safeParse(topic);

  return (
    <>
      <PageHero eyebrow="Contact" title="We'd love to hear from you" description="Questions, ideas, partnerships or something that didn't feel right — send us a message." />
      <Container className="grid gap-10 py-14 lg:grid-cols-[1fr_340px]">
        <ContactForm defaultTopic={parsed.success ? parsed.data : undefined} />
        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-surface p-5">
            <LifeBuoy className="size-5 text-primary" aria-hidden />
            <h2 className="mt-3 font-sans text-base font-semibold tracking-normal">Looking for answers?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Most questions are covered in <Link href="/how-it-works" className="font-medium text-primary hover:underline">How it works</Link>.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-5">
            <ShieldAlert className="size-5 text-destructive" aria-hidden />
            <h2 className="mt-3 font-sans text-base font-semibold tracking-normal">Safety concern?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose &ldquo;Safety concern&rdquo; as the topic — these are reviewed first. In an emergency, call 112.
            </p>
          </div>
        </aside>
      </Container>
    </>
  );
}
