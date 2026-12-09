import { config } from "@/lib/config";
import type { UserMe } from "@/types/account";

export interface SetupStep {
  id: "email" | "phone" | "city" | "interests" | "bio";
  label: string;
  description: string;
  done: boolean;
  href: string;
}

/** Steps that make a profile trustworthy to hosts. Order = suggested order. */
export function setupSteps(user: UserMe): SetupStep[] {
  const steps: SetupStep[] = [
    { id: "email", label: "Verify your email", description: "Required before you can host.", done: user.emailVerified, href: "/verify-email" },
    { id: "phone", label: "Verify your phone", description: "Earns the verified badge hosts look for. Never shown to others.", done: user.phoneVerified, href: "/profile/edit#phone" },
    { id: "city", label: "Add your city", description: "So we can show what's happening near you.", done: user.city != null, href: "/profile/edit#basics" },
    { id: "interests", label: "Pick your interests", description: "At least three helps us recommend activities.", done: user.interests.length >= 3, href: "/profile/edit#interests" },
    { id: "bio", label: "Write a short bio", description: "A line or two helps people feel comfortable meeting you.", done: !!user.bio, href: "/profile/edit#basics" },
  ];
  return steps.filter((s) => (s.id !== "phone" || config.phoneVerification) && (s.id !== "email" || config.emailVerification));
}

export function completionPercent(user: UserMe): number {
  const steps = setupSteps(user);
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
}
