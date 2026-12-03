import type { DateRange } from "@/types/domain";
import { DEFAULT_TIMEZONE } from "./utils";

/** Calendar date (YYYY-MM-DD) of an instant in the given timezone. */
export function dayKey(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function weekday(key: string): number {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
}

/**
 * Inclusive range of calendar days for a date filter, in the given timezone.
 * "weekend" = the coming Saturday and Sunday (today included if it is one).
 */
export function dateRangeDays(range: DateRange, now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE) {
  const today = dayKey(now, timeZone);
  switch (range) {
    case "today":
      return { from: today, to: today };
    case "tomorrow": {
      const t = addDays(today, 1);
      return { from: t, to: t };
    }
    case "weekend": {
      const wd = weekday(today);
      if (wd === 0) return { from: today, to: today };
      const sat = addDays(today, 6 - wd);
      return { from: sat, to: addDays(sat, 1) };
    }
    case "week":
      return { from: today, to: addDays(today, 6) };
  }
}

export function isInDateRange(iso: string, range: DateRange, now: Date = new Date(), timeZone: string = DEFAULT_TIMEZONE) {
  const { from, to } = dateRangeDays(range, now, timeZone);
  const key = dayKey(new Date(iso), timeZone);
  return key >= from && key <= to;
}

export function formatTimeRange(startIso: string, endIso: string, timeZone: string = DEFAULT_TIMEZONE): string {
  const fmt = new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit", hour12: true });
  return `${fmt.format(new Date(startIso))} – ${fmt.format(new Date(endIso))}`.toUpperCase();
}

export function formatLongDate(iso: string, timeZone: string = DEFAULT_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(iso),
  );
}
