import { describe, expect, it } from "vitest";
import { pageWindow } from "@/components/ui/pagination";
import { contactSchema } from "@/features/contact/schema";
import { registerSchema } from "@/features/auth/schemas";
import { safeNext } from "@/lib/auth-redirect";
import { dateRangeDays, formatTimeRange } from "@/lib/dates";
import { coarsen, distanceKm } from "@/lib/geo";
import { isProtectedPath } from "@/lib/routes";

describe("geo", () => {
  it("computes great-circle distance", () => {
    const patna = { lat: 25.5941, lng: 85.1376 };
    const delhi = { lat: 28.6139, lng: 77.209 };
    expect(distanceKm(patna, delhi)).toBeGreaterThan(840);
    expect(distanceKm(patna, delhi)).toBeLessThan(870);
    expect(distanceKm(patna, patna)).toBe(0);
  });
  it("coarsens coordinates to ~1 km", () => {
    expect(coarsen({ lat: 25.594123, lng: 85.137689 })).toEqual({ lat: 25.59, lng: 85.14 });
  });
});

describe("dates", () => {
  const wed = new Date("2026-12-02T04:30:00Z");
  it("weekend is the coming Saturday and Sunday", () => expect(dateRangeDays("weekend", wed)).toEqual({ from: "2026-12-05", to: "2026-12-06" }));
  it("on Sunday the weekend is just today", () =>
    expect(dateRangeDays("weekend", new Date("2026-12-06T04:30:00Z"))).toEqual({ from: "2026-12-06", to: "2026-12-06" }));
  it("week covers 7 days", () => expect(dateRangeDays("week", wed)).toEqual({ from: "2026-12-02", to: "2026-12-08" }));
  it("crosses month boundaries", () =>
    expect(dateRangeDays("tomorrow", new Date("2026-12-31T10:00:00Z"))).toEqual({ from: "2027-01-01", to: "2027-01-01" }));
  it("formats time ranges in IST", () => expect(formatTimeRange("2026-12-02T12:30:00Z", "2026-12-02T14:30:00Z")).toBe("6:00 PM – 8:00 PM"));
});

describe("safeNext (open-redirect protection)", () => {
  it("accepts same-site paths", () => expect(safeNext("/activities/x?join=1")).toBe("/activities/x?join=1"));
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", null])("rejects %s", (v) =>
    expect(safeNext(v)).toBe("/dashboard"));
});

describe("protected routes", () => {
  it.each(["/dashboard", "/admin/users", "/groups/1/chat", "/create-activity", "/settings/privacy", "/verify-email"])("%s is protected", (p) =>
    expect(isProtectedPath(p)).toBe(true));
  it.each(["/", "/discover", "/activities/1", "/communities", "/mapping", "/profiles-public"])("%s is public", (p) =>
    expect(isProtectedPath(p)).toBe(false));
});

describe("pagination window", () => {
  it("shows all pages when few", () => expect(pageWindow(2, 3)).toEqual([1, 2, 3]));
  it("adds gaps", () => expect(pageWindow(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]));
});

describe("form schemas", () => {
  const base = { fullName: "Asha K", email: "Asha@Example.com", password: "walks2026", confirmPassword: "walks2026", acceptTerms: true };
  it("accepts a valid registration and normalises email", () => {
    const r = registerSchema.safeParse(base);
    expect(r.success && r.data.email).toBe("asha@example.com");
  });
  it("rejects weak or mismatched passwords and missing consent", () => {
    expect(registerSchema.safeParse({ ...base, password: "short1", confirmPassword: "short1" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "lettersonly", confirmPassword: "lettersonly" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, confirmPassword: "other123" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, acceptTerms: false }).success).toBe(false);
  });
  it("validates contact messages", () => {
    expect(contactSchema.safeParse({ name: "A", email: "x", topic: "general", message: "hi" }).success).toBe(false);
    expect(contactSchema.safeParse({ name: "Asha", email: "a@b.in", topic: "safety", message: "Something happened at an activity yesterday." }).success).toBe(true);
  });
});
