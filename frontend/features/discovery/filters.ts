import { z } from "zod";
import type { ActivityFilters, ActivitySort, City, DateRange } from "@/types/domain";

/**
 * Discover filters live in the URL so results are shareable and the back button works.
 * URL pages are 1-based for humans; the API is 0-based.
 */
export const PRICE_OPTIONS = [
  { value: "", label: "Any price" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Paid" },
  { value: "u200", label: "Up to ₹200" },
  { value: "u500", label: "Up to ₹500" },
] as const;

export const DATE_OPTIONS: { value: DateRange | ""; label: string }[] = [
  { value: "", label: "Any day" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "weekend", label: "This weekend" },
  { value: "week", label: "Next 7 days" },
];

export const RADIUS_OPTIONS = [2, 5, 10, 25, 50] as const;

export const SORT_OPTIONS: { value: ActivitySort; label: string }[] = [
  { value: "date", label: "Soonest first" },
  { value: "distance", label: "Nearest first" },
  { value: "price", label: "Lowest price" },
  { value: "popular", label: "Filling up fast" },
];

export const PAGE_SIZE = 9;

const optional = <T extends z.ZodTypeAny>(schema: T) => schema.optional().catch(undefined);

const urlSchema = z.object({
  q: optional(z.string().trim().max(100)),
  city: optional(z.string().trim().max(60)),
  cat: optional(z.string().trim().regex(/^[a-z0-9-]+$/)),
  date: optional(z.enum(["today", "tomorrow", "weekend", "week"])),
  price: optional(z.enum(["free", "paid", "u200", "u500"])),
  radius: optional(z.coerce.number().int().refine((n) => (RADIUS_OPTIONS as readonly number[]).includes(n))),
  slots: optional(z.literal("1")),
  sort: optional(z.enum(["date", "distance", "price", "popular"])),
  page: optional(z.coerce.number().int().min(1).max(1000)),
  near: optional(z.string().regex(/^-?\d{1,2}(\.\d+)?,-?\d{1,3}(\.\d+)?$/)),
});

export type DiscoverParams = z.infer<typeof urlSchema>;

export function parseDiscoverParams(sp: URLSearchParams): DiscoverParams {
  const raw: Record<string, string> = {};
  sp.forEach((v, k) => {
    if (v !== "") raw[k] = v;
  });
  return urlSchema.parse(raw);
}

export function serializeDiscoverParams(p: DiscoverParams): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === "" || v === null) continue;
    if (k === "page" && v === 1) continue;
    sp.set(k, String(v));
  }
  return sp.toString();
}

/** Accepts a slug ("patna") or a typed name ("Patna") from the hero search. */
export function resolveCity(value: string | undefined, cities: City[]): City | undefined {
  if (!value) return undefined;
  const v = value.trim().toLowerCase();
  return cities.find((c) => c.slug === v || c.name.toLowerCase() === v);
}

export function toActivityFilters(p: DiscoverParams, city: City | undefined): ActivityFilters {
  const near = p.near
    ? (() => {
        const [lat, lng] = p.near!.split(",").map(Number) as [number, number];
        return { lat, lng };
      })()
    : undefined;

  return {
    q: p.q,
    categorySlug: p.cat,
    // An unrecognised city name still narrows results (to none) rather than silently showing everything.
    citySlug: city?.slug ?? p.city?.toLowerCase(),
    near,
    radiusKm: near || city ? p.radius : undefined,
    date: p.date,
    priceType: p.price === "free" ? "FREE" : p.price === "paid" ? "PAID" : undefined,
    maxFeePaise: p.price === "u200" ? 20000 : p.price === "u500" ? 50000 : undefined,
    hasSlots: p.slots === "1" || undefined,
    sort: p.sort ?? "date",
    page: (p.page ?? 1) - 1,
    size: PAGE_SIZE,
  };
}

/** Number of narrowing filters applied (location and sort excluded). */
export function countActiveFilters(p: DiscoverParams): number {
  return [p.cat, p.date, p.price, p.radius, p.slots].filter(Boolean).length;
}
