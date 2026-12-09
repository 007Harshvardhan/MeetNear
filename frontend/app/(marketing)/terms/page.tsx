import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/features/legal/legal-page";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using MeetNear.",
  alternates: { canonical: "/terms" },
};

const sections: LegalSection[] = [
  {
    id: "eligibility",
    title: "Who can use MeetNear",
    body: ["You must be at least 18 years old and able to enter a binding contract. One person, one account."],
  },
  {
    id: "your-account",
    title: "Your account",
    body: [
      "Give accurate information and keep your login details private. You are responsible for activity on your account.",
      config.emailVerification
        ? "You must verify your email before you can host activities or start a community."
        : "Use an email address you can access — we use it for password resets and important notices about your account.",
    ],
  },
  {
    id: "hosting",
    title: "Hosting activities",
    body: [
      "Hosts must describe activities accurately, use public venues, and state any participation fee upfront. Fees may only cover genuine costs unless you are an approved professional host.",
      "If you cancel, cancel promptly so members are notified. Paid activities cancelled by the host are refunded in full.",
    ],
  },
  {
    id: "joining",
    title: "Joining activities",
    body: [
      "Joining is an agreement to show up and follow the group rules. Leave in good time if your plans change.",
      "You take part in activities at your own risk and are responsible for your own wellbeing, belongings and transport. Physical activities can carry risk of injury — know your limits.",
    ],
  },
  {
    id: "conduct",
    title: "Conduct",
    body: [
      "Follow the Community Guidelines. We may remove content, cancel activities, or suspend or ban accounts that break them, and may share information with authorities where the law requires.",
    ],
  },
  {
    id: "payments",
    title: "Payments",
    body: [
      "Where payments are enabled, they are processed by our payment partner in Indian Rupees. Refunds follow the activity's stated cancellation policy.",
    ],
  },
  {
    id: "liability",
    title: "Our role and liability",
    body: [
      "MeetNear is a platform that helps people find each other. We don't organise or supervise activities and aren't a party to arrangements between members. To the extent permitted by law, our liability is limited to the amount you paid us in the 12 months before a claim.",
    ],
  },
  {
    id: "changes",
    title: "Changes",
    body: ["We'll notify you of material changes to these terms before they take effect."],
  },
  {
    id: "law",
    title: "Governing law",
    body: ["These terms are governed by the laws of India."],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="2 December 2026"
      intro="These terms explain the rules for using MeetNear — for everyone who joins, hosts or runs a community."
      sections={sections}
    />
  );
}
