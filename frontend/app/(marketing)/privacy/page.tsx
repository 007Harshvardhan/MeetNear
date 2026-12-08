import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/features/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What data MeetNear collects, why, and the controls you have.",
  alternates: { canonical: "/privacy" },
};

const sections: LegalSection[] = [
  {
    id: "what-we-collect",
    title: "What we collect",
    body: [
      "Account details you give us: name, email, city, profile photo, bio, interests and preferred language (and a phone number, only if you choose to verify one).",
      "Activity data: activities you host or join, join requests, community memberships, messages in group chats, reviews and reports.",
      "Technical data: device and browser type, approximate location derived from IP for security, and logs needed to keep the service running.",
    ],
  },
  {
    id: "location",
    title: "Location",
    body: [
      "You can use MeetNear without sharing your device location — browsing by city works everywhere.",
      "If you choose “Near me”, your approximate position (rounded to about 1 km) is used for that search only. We do not track your location in the background and we never show your location to other users.",
      "Activity venues are public places chosen by hosts. Home addresses are never published.",
    ],
  },
  {
    id: "how-we-use",
    title: "How we use your data",
    body: [
      "To run the service: showing relevant activities, managing groups and chats, and sending notifications you've enabled.",
      "To keep people safe: verifying accounts, investigating reports, and detecting fake or abusive accounts.",
      "To improve MeetNear using aggregated, de-identified statistics. We do not sell your personal data.",
    ],
  },
  {
    id: "who-sees-what",
    title: "Who can see what",
    body: [
      "Other users can see your public profile (name, photo, city, bio, interests, verification badges) subject to your privacy settings.",
      "Your email address and phone number are never shown to other users.",
      "Group chats are visible only to approved members of that group.",
    ],
  },
  {
    id: "sharing",
    title: "Service providers",
    body: [
      "We use trusted providers for hosting, file storage, maps, SMS verification, push notifications and payments. They process data only on our instructions.",
      "We may disclose information where required by Indian law or to protect someone's safety.",
    ],
  },
  {
    id: "retention",
    title: "Retention and deletion",
    body: [
      "You can delete your account at any time from Settings. We delete or anonymise your personal data within 30 days, except where we must keep it longer for legal, safety or fraud-prevention reasons (for example, records of moderation actions).",
    ],
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: [
      "Under India's Digital Personal Data Protection Act, 2023, you can access, correct and erase your personal data, withdraw consent, and nominate someone to exercise your rights. Contact us through the Contact page to make a request.",
    ],
  },
  {
    id: "contact",
    title: "Contact",
    body: ["Questions about privacy? Reach us via the Contact page and choose “Help with my account”."],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="2 December 2026"
      intro="MeetNear is built around meeting people in person, which means handling some personal information. This policy explains what we collect, why, and how you stay in control."
      sections={sections}
    />
  );
}
