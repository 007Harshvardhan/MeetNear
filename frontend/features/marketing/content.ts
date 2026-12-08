import { BadgeCheck, Compass, Flag, Handshake, MapPin, PartyPopper, ScrollText, ShieldCheck, UserCheck, Users } from "lucide-react";

export const howItWorksSteps = [
  {
    Icon: Compass,
    title: "Discover what interests you",
    text: "Browse cricket, treks, food walks, games and more — by city, date and distance.",
  },
  {
    Icon: Users,
    title: "Find people nearby",
    text: "See who's hosting, how many have joined and how many spots are left.",
  },
  {
    Icon: Handshake,
    title: "Join or create an activity",
    text: "Join in one tap, request to join, or post your own plan and let people come to you.",
  },
  {
    Icon: PartyPopper,
    title: "Meet in real life",
    text: "Chat with your group, meet at a public spot and make memories together.",
  },
] as const;

export const safetyFeatures = [
  {
    Icon: BadgeCheck,
    title: "Verified profiles",
    text: "Every account verifies its email, and hosts show a visible verified badge.",
  },
  {
    Icon: ScrollText,
    title: "Community guidelines",
    text: "Clear rules on respect, consent and conduct — applied to every activity and chat.",
  },
  {
    Icon: Flag,
    title: "Report and block",
    text: "Report any profile, activity or message. Blocking hides you from each other everywhere.",
  },
  {
    Icon: MapPin,
    title: "Public meeting points",
    text: "Activities meet at public venues. Home addresses and phone numbers are never shown.",
  },
  {
    Icon: UserCheck,
    title: "Host moderation",
    text: "Hosts can approve who joins and remove anyone who breaks the rules.",
  },
  {
    Icon: ShieldCheck,
    title: "Human review",
    text: "Our trust & safety team reviews reports and can suspend accounts.",
  },
] as const;
