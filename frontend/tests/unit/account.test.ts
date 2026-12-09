import { describe, expect, it, vi } from "vitest";
import { completionPercent, setupSteps } from "@/features/account/profile-completion";
import { profileSchema } from "@/features/account/profile-schema";
import { codeSchema, phoneSchema, resetSchema } from "@/features/auth/schemas";
import type { UserMe } from "@/types/account";

const base: UserMe = {
  id: "u1", email: "a@b.in", emailVerified: false, phoneMasked: null, phoneVerified: false, role: "USER",
  fullName: "Asha K", bio: null, city: null, interests: [], preferredLanguage: "en", avatarUrl: null,
  privacy: { profileVisibility: "PUBLIC", activityHistoryVisibility: "MEMBERS", locationSharing: "CITY" },
  stats: { hosted: 0, attended: 0, rating: null, ratingCount: 0 }, memberSince: "2026-12-01T00:00:00Z",
};

describe("profile completion", () => {
  it("starts at 0% and reaches 100% when everything is done", () => {
    expect(completionPercent(base)).toBe(0);
    const done: UserMe = {
      ...base, emailVerified: true, phoneVerified: true, bio: "Hi",
      city: { id: "c", slug: "patna", name: "Patna", state: "Bihar" },
      interests: [1, 2, 3].map((n) => ({ id: `${n}`, slug: `${n}`, name: `${n}`, categorySlug: null })),
    };
    expect(completionPercent(done)).toBe(100);
  });
  it("needs at least three interests", () => {
    const two = { ...base, interests: [1, 2].map((n) => ({ id: `${n}`, slug: `${n}`, name: `${n}`, categorySlug: null })) };
    expect(setupSteps(two).find((s) => s.id === "interests")?.done).toBe(false);
  });
  it("drops the email step when email verification is switched off", async () => {
    expect(setupSteps(base).map((s) => s.id)).toContain("email");
    vi.stubEnv("NEXT_PUBLIC_EMAIL_VERIFICATION", "false");
    vi.resetModules();
    try {
      const off = await import("@/features/account/profile-completion");
      expect(off.setupSteps(base).map((s) => s.id)).toEqual(["city", "interests", "bio"]);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});

describe("phone schema (India)", () => {
  it.each([["98765 43210"], ["+91 98765-43210"], ["09876543210"], ["919876543210"]])("normalises %s to E.164", (input) => {
    expect(phoneSchema.parse({ phone: input }).phone).toBe("+919876543210");
  });
  it.each([["12345 67890"], ["98765"], ["+1 415 555 0100"], ["abcdefghij"]])("rejects %s", (input) => {
    expect(phoneSchema.safeParse({ phone: input }).success).toBe(false);
  });
});

describe("codes and passwords", () => {
  it("accepts only 6 digits", () => {
    expect(codeSchema.safeParse({ code: " 123456 " }).success).toBe(true);
    expect(codeSchema.safeParse({ code: "12345a" }).success).toBe(false);
  });
  it("reset requires matching strong passwords", () => {
    expect(resetSchema.safeParse({ password: "walks2026", confirmPassword: "walks2026" }).success).toBe(true);
    expect(resetSchema.safeParse({ password: "walks2026", confirmPassword: "walks2027" }).success).toBe(false);
    expect(resetSchema.safeParse({ password: "short", confirmPassword: "short" }).success).toBe(false);
  });
});

describe("profile schema", () => {
  const ok = { fullName: "Asha K", bio: "", cityId: "", preferredLanguage: "hi", interestIds: [], profileVisibility: "MEMBERS", activityHistoryVisibility: "PRIVATE", locationSharing: "OFF" };
  it("accepts a valid profile", () => expect(profileSchema.safeParse(ok).success).toBe(true));
  it("limits bio and interests", () => {
    expect(profileSchema.safeParse({ ...ok, bio: "x".repeat(501) }).success).toBe(false);
    expect(profileSchema.safeParse({ ...ok, interestIds: Array.from({ length: 21 }, (_, i) => `${i}`) }).success).toBe(false);
    expect(profileSchema.safeParse({ ...ok, preferredLanguage: "fr" }).success).toBe(false);
  });
});
