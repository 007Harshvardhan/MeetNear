import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Money is carried as integer paise end-to-end (₹1 = 100 paise). */
export function formatFee(feePaise: number): string {
  if (feePaise <= 0) return "Free";
  return inrFormatter.format(feePaise / 100);
}

/** Distances are approximate by design — never show more precision than 0.1 km. */
export function formatDistance(km: number | null | undefined): string | null {
  if (km == null || Number.isNaN(km)) return null;
  if (km < 0.1) return "< 0.1 km away";
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km)} km away`;
}

function dayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** "Today, 6:00 PM" · "Tomorrow, 7:30 AM" · "Sat, 14 Dec, 6:00 AM" — in the activity's timezone. */
export function formatActivityTime(
  iso: string,
  timeZone: string = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): string {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit", hour12: true })
    .format(date)
    .toUpperCase();

  const target = dayKey(date, timeZone);
  if (target === dayKey(now, timeZone)) return `Today, ${time}`;
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  if (target === dayKey(tomorrow, timeZone)) return `Tomorrow, ${time}`;

  const day = new Intl.DateTimeFormat("en-IN", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(date);
  return `${day}, ${time}`;
}

export function spotsLeft(participantCount: number, maxParticipants: number): number {
  return Math.max(0, maxParticipants - participantCount);
}
