import { describe, expect, it } from "vitest";
import { formatActivityTime, formatDistance, formatFee, spotsLeft } from "@/lib/utils";

describe("formatFee", () => {
  it("shows Free for zero", () => expect(formatFee(0)).toBe("Free"));
  it("formats paise as rupees", () => expect(formatFee(10000)).toBe("₹100"));
  it("uses Indian digit grouping", () => expect(formatFee(12345600)).toBe("₹1,23,456"));
});

describe("formatDistance", () => {
  it("returns null when unknown", () => expect(formatDistance(null)).toBeNull());
  it("never claims more precision than 0.1 km", () => expect(formatDistance(0.04)).toBe("< 0.1 km away"));
  it("one decimal under 10 km", () => expect(formatDistance(2.46)).toBe("2.5 km away"));
  it("rounds over 10 km", () => expect(formatDistance(62.4)).toBe("62 km away"));
});

describe("formatActivityTime (Asia/Kolkata)", () => {
  // 2026-12-02 10:00 IST
  const now = new Date("2026-12-02T04:30:00Z");
  it("labels today", () => expect(formatActivityTime("2026-12-02T12:30:00Z", "Asia/Kolkata", now)).toBe("Today, 6:00 PM"));
  it("labels tomorrow", () => expect(formatActivityTime("2026-12-03T02:00:00Z", "Asia/Kolkata", now)).toBe("Tomorrow, 7:30 AM"));
  it("uses IST day boundary, not UTC", () =>
    // 2026-12-02 20:00 UTC is 2026-12-03 01:30 IST → tomorrow
    expect(formatActivityTime("2026-12-02T20:00:00Z", "Asia/Kolkata", now)).toBe("Tomorrow, 1:30 AM"));
});

describe("spotsLeft", () => {
  it("never negative", () => expect(spotsLeft(7, 6)).toBe(0));
  it("computes remaining", () => expect(spotsLeft(3, 6)).toBe(3));
});
