import { z } from "zod";
import type { ActivityInput } from "@/types/domain";

/**
 * Form model for the create/edit wizard. Dates are entered as Indian wall-clock time (IST, UTC+05:30)
 * and converted to UTC ISO strings for the API. Rules mirror backend ActivityService validation.
 */
export const TIMEZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

export const wizardSchema = z
  .object({
    // Step 1 — what
    title: z.string().trim().min(5, "Use at least 5 characters").max(120, "Keep it under 120 characters"),
    categoryId: z.string().min(1, "Choose a category"),
    description: z.string().trim().min(20, "Tell people a bit more (at least 20 characters)").max(5000, "Keep it under 5,000 characters"),
    coverMediaId: z.string().nullable(),
    coverPreviewUrl: z.string().nullable(),
    // Step 2 — where
    cityId: z.string().min(1, "Choose a city"),
    venueName: z.string().trim().min(2, "Enter the venue name").max(160),
    venueAddress: z.string().trim().min(5, "Enter the venue address").max(300),
    meetingPoint: z.string().trim().min(3, "Describe where to meet").max(300),
    lat: z.number().nullable(),
    lng: z.number().nullable(),
    // Step 3 — when
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time"),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose an end date"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose an end time"),
    // Step 4 — who
    maxParticipants: z.number({ message: "Enter a number" }).int().min(2, "At least 2, including you").max(500, "At most 500"),
    minParticipants: z.number({ message: "Enter a number" }).int().min(1, "At least 1").max(500),
    isPaid: z.boolean(),
    feeRupees: z.number({ message: "Enter an amount" }).int("Whole rupees only").min(0).max(100000, "At most ₹1,00,000"),
    // Step 5 — settings
    visibility: z.enum(["PUBLIC", "PRIVATE"]),
    joinMode: z.enum(["AUTO", "APPROVAL"]),
    rulesText: z.string().max(2200),
    cancellationPolicy: z.string().trim().min(10, "Add a short cancellation policy").max(1000),
    communityId: z.string().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.lat == null || v.lng == null) ctx.addIssue({ code: "custom", path: ["lat"], message: "Drop a pin on the map or search for the venue" });
    const start = toUtc(v.startDate, v.startTime);
    const end = toUtc(v.endDate, v.endTime);
    if (start && start.getTime() < Date.now() + 15 * 60_000) ctx.addIssue({ code: "custom", path: ["startTime"], message: "Start at least 15 minutes from now" });
    if (start && start.getTime() > Date.now() + 365 * 86_400_000) ctx.addIssue({ code: "custom", path: ["startDate"], message: "Plan up to a year ahead" });
    if (start && end && end <= start) ctx.addIssue({ code: "custom", path: ["endTime"], message: "End must be after the start" });
    if (start && end && end.getTime() - start.getTime() > 14 * 86_400_000) ctx.addIssue({ code: "custom", path: ["endDate"], message: "Activities can last up to 14 days" });
    if (v.minParticipants > v.maxParticipants) ctx.addIssue({ code: "custom", path: ["minParticipants"], message: "Can't be more than the maximum" });
    if (v.isPaid && v.feeRupees < 1) ctx.addIssue({ code: "custom", path: ["feeRupees"], message: "Enter the fee per person" });
    const rules = splitRules(v.rulesText);
    if (rules.length > 10) ctx.addIssue({ code: "custom", path: ["rulesText"], message: "Up to 10 rules" });
    if (rules.some((r) => r.length > 200)) ctx.addIssue({ code: "custom", path: ["rulesText"], message: "Keep each rule under 200 characters" });
  });

export type WizardValues = z.infer<typeof wizardSchema>;

export const STEPS = [
  { id: "details", title: "Activity", fields: ["title", "categoryId", "description", "coverMediaId"] },
  { id: "location", title: "Location", fields: ["cityId", "venueName", "venueAddress", "meetingPoint", "lat"] },
  { id: "schedule", title: "Schedule", fields: ["startDate", "startTime", "endDate", "endTime"] },
  { id: "people", title: "Participants", fields: ["maxParticipants", "minParticipants", "isPaid", "feeRupees"] },
  { id: "settings", title: "Group settings", fields: ["visibility", "joinMode", "rulesText", "cancellationPolicy"] },
  { id: "preview", title: "Preview", fields: [] },
] as const satisfies readonly { id: string; title: string; fields: readonly (keyof WizardValues)[] }[];

/** Which step owns a server-side field error. */
export function stepForField(field: string): number {
  const map: Record<string, keyof WizardValues> = {
    location: "lat", startsAt: "startTime", endsAt: "endTime", feePaise: "feeRupees", rules: "rulesText", timezone: "startTime",
  };
  const f = (map[field] ?? field) as keyof WizardValues;
  const i = STEPS.findIndex((s) => (s.fields as readonly string[]).includes(f));
  return i === -1 ? 0 : i;
}

export function formFieldFor(apiField: string): keyof WizardValues {
  const map: Record<string, keyof WizardValues> = {
    location: "lat", startsAt: "startTime", endsAt: "endTime", feePaise: "feeRupees", rules: "rulesText", timezone: "startTime",
  };
  return (map[apiField] ?? apiField) as keyof WizardValues;
}

export function splitRules(text: string): string[] {
  return text
    .split("\n")
    .map((r) => r.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

/** "2026-12-05" + "18:30" in IST → Date (UTC instant). */
export function toUtc(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const d = new Date(`${date}T${time}:00${IST_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** UTC ISO → { date, time } as IST wall-clock. */
export function fromUtc(iso: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

export function toInput(v: WizardValues): ActivityInput {
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    categoryId: v.categoryId,
    cityId: v.cityId,
    communityId: v.communityId,
    coverMediaId: v.coverMediaId,
    venueName: v.venueName.trim(),
    venueAddress: v.venueAddress.trim(),
    meetingPoint: v.meetingPoint.trim(),
    location: { lat: v.lat!, lng: v.lng! },
    startsAt: toUtc(v.startDate, v.startTime)!.toISOString(),
    endsAt: toUtc(v.endDate, v.endTime)!.toISOString(),
    timezone: TIMEZONE,
    minParticipants: v.minParticipants,
    maxParticipants: v.maxParticipants,
    feePaise: v.isPaid ? v.feeRupees * 100 : 0,
    visibility: v.visibility,
    joinMode: v.joinMode,
    rules: splitRules(v.rulesText),
    cancellationPolicy: v.cancellationPolicy.trim(),
  };
}

export function fromInput(i: ActivityInput, coverPreviewUrl: string | null): WizardValues {
  const s = fromUtc(i.startsAt);
  const e = fromUtc(i.endsAt);
  return {
    title: i.title,
    categoryId: i.categoryId,
    description: i.description,
    coverMediaId: i.coverMediaId,
    coverPreviewUrl: coverPreviewUrl ?? (i.coverMediaId ? `/api/v1/media/${i.coverMediaId}` : null),
    cityId: i.cityId,
    venueName: i.venueName,
    venueAddress: i.venueAddress,
    meetingPoint: i.meetingPoint,
    lat: i.location.lat,
    lng: i.location.lng,
    startDate: s.date,
    startTime: s.time,
    endDate: e.date,
    endTime: e.time,
    maxParticipants: i.maxParticipants,
    minParticipants: i.minParticipants,
    isPaid: i.feePaise > 0,
    feeRupees: Math.round(i.feePaise / 100),
    visibility: i.visibility,
    joinMode: i.joinMode,
    rulesText: i.rules.join("\n"),
    cancellationPolicy: i.cancellationPolicy,
    communityId: i.communityId,
  };
}

export const FREE_POLICY = "If you can't make it, please leave the group at least 2 hours before so someone else can join.";
export const PAID_POLICY = "Full refund if you leave at least 24 hours before the start. If the host cancels, everyone is refunded. No refund for no-shows.";

export function emptyValues(communityId: string | null): WizardValues {
  return {
    title: "", categoryId: "", description: "", coverMediaId: null, coverPreviewUrl: null,
    cityId: "", venueName: "", venueAddress: "", meetingPoint: "", lat: null, lng: null,
    startDate: "", startTime: "18:00", endDate: "", endTime: "20:00",
    maxParticipants: 6, minParticipants: 2, isPaid: false, feeRupees: 0,
    visibility: "PUBLIC", joinMode: "AUTO", rulesText: "", cancellationPolicy: FREE_POLICY,
    communityId,
  };
}
