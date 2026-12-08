import { z } from "zod";
import type { CommunityInput } from "@/types/domain";

/** Mirrors backend CommunityInput validation. */
export const communitySchema = z.object({
  name: z.string().trim().min(3, "Use at least 3 characters").max(80, "Keep it under 80 characters"),
  tagline: z.string().trim().min(10, "Use at least 10 characters").max(160, "Keep it under 160 characters"),
  description: z.string().trim().min(30, "Tell people a bit more (at least 30 characters)").max(3000, "Keep it under 3,000 characters"),
  cityId: z.string().min(1, "Choose a city"),
  categoryId: z.string().min(1, "Choose what you'll do together"),
  coverMediaId: z.string().nullable(),
  coverPreviewUrl: z.string().nullable(),
  interests: z.array(z.string().trim().min(1).max(40, "Keep interests short")).max(8, "Up to 8 interests"),
  guidelinesText: z.string().max(2200),
  recurring: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Name the meetup").max(80, "Keep it under 80 characters"),
        schedule: z.string().trim().min(1, "Say when it happens").max(80, "Keep it under 80 characters"),
      }),
    )
    .max(5, "Up to 5 regular meetups"),
}).superRefine((v, ctx) => {
  const lines = splitLines(v.guidelinesText);
  if (lines.length > 10) ctx.addIssue({ code: "custom", path: ["guidelinesText"], message: "Up to 10 guidelines" });
  if (lines.some((l) => l.length > 200)) ctx.addIssue({ code: "custom", path: ["guidelinesText"], message: "Keep each guideline under 200 characters" });
});

export type CommunityFormValues = z.infer<typeof communitySchema>;

export function splitLines(text: string): string[] {
  return text.split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
}

export const DEFAULT_GUIDELINES = "Be kind and respectful to everyone.\nMeet only at public places.\nIf you can't make it, leave the activity early so someone else can join.";

export function toCommunityInput(v: CommunityFormValues): CommunityInput {
  return {
    name: v.name.trim(),
    tagline: v.tagline.trim(),
    description: v.description.trim(),
    cityId: v.cityId,
    categoryId: v.categoryId,
    coverMediaId: v.coverMediaId,
    interests: v.interests.map((i) => i.trim()).filter(Boolean),
    guidelines: splitLines(v.guidelinesText),
    recurring: v.recurring.map((r) => ({ title: r.title.trim(), schedule: r.schedule.trim() })),
  };
}

export function fromCommunityInput(i: CommunityInput): CommunityFormValues {
  return {
    name: i.name,
    tagline: i.tagline,
    description: i.description,
    cityId: i.cityId,
    categoryId: i.categoryId,
    coverMediaId: i.coverMediaId,
    coverPreviewUrl: i.coverMediaId ? `/api/v1/media/${i.coverMediaId}` : null,
    interests: i.interests,
    guidelinesText: i.guidelines.join("\n"),
    recurring: i.recurring,
  };
}

/** Server field names → form field names. */
export function formFieldForCommunity(field: string): keyof CommunityFormValues {
  if (field === "guidelines") return "guidelinesText";
  return field as keyof CommunityFormValues;
}
