import { describe, expect, it } from "vitest";
import {
  emptyValues,
  formFieldFor,
  fromInput,
  fromUtc,
  PAID_POLICY,
  splitRules,
  stepForField,
  toInput,
  toUtc,
  wizardSchema,
  type WizardValues,
} from "@/features/create-activity/schema";

const ist = (days: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + days * 86_400_000));

function valid(over: Partial<WizardValues> = {}): WizardValues {
  const d = ist(5);
  return {
    ...emptyValues(null),
    title: "Saturday football",
    categoryId: "cat",
    description: "Casual 7-a-side football, all levels welcome.",
    cityId: "city",
    venueName: "Gandhi Maidan",
    venueAddress: "Patna, Bihar",
    meetingPoint: "North gate",
    lat: 25.617,
    lng: 85.145,
    startDate: d,
    startTime: "07:00",
    endDate: d,
    endTime: "09:00",
    ...over,
  };
}

describe("IST conversion", () => {
  it("treats entered times as India time", () => {
    expect(toUtc("2026-12-12", "07:00")!.toISOString()).toBe("2026-12-12T01:30:00.000Z");
    expect(fromUtc("2026-12-12T01:30:00.000Z")).toEqual({ date: "2026-12-12", time: "07:00" });
    expect(fromUtc("2026-12-31T20:00:00Z")).toEqual({ date: "2027-01-01", time: "01:30" });
  });
  it("rejects malformed input", () => {
    expect(toUtc("12/12/2026", "07:00")).toBeNull();
    expect(toUtc("2026-12-12", "7pm")).toBeNull();
  });
});

describe("wizard schema", () => {
  const issues = (v: WizardValues) => {
    const r = wizardSchema.safeParse(v);
    return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
  };
  it("accepts a complete activity", () => expect(issues(valid())).toEqual([]));
  it("needs a pin", () => expect(issues(valid({ lat: null, lng: null }))).toContain("lat"));
  it("rejects start times in the past or too soon", () => {
    expect(issues(valid({ startDate: ist(0), startTime: "00:00", endDate: ist(0), endTime: "00:30" }))).toContain("startTime");
  });
  it("requires end after start and at most 14 days", () => {
    expect(issues(valid({ endTime: "06:00" }))).toContain("endTime");
    expect(issues(valid({ endDate: ist(25) }))).toContain("endDate");
  });
  it("checks people and fee", () => {
    expect(issues(valid({ minParticipants: 9, maxParticipants: 6 }))).toContain("minParticipants");
    expect(issues(valid({ maxParticipants: 1 }))).toContain("maxParticipants");
    expect(issues(valid({ isPaid: true, feeRupees: 0 }))).toContain("feeRupees");
  });
  it("limits rules", () => {
    expect(issues(valid({ rulesText: Array.from({ length: 11 }, (_, i) => `Rule ${i}`).join("\n") }))).toContain("rulesText");
  });
});

describe("API mapping", () => {
  it("builds the API payload in paise and UTC", () => {
    const input = toInput(valid({ isPaid: true, feeRupees: 120, rulesText: "- Bring water\n\n• Turf shoes ", cancellationPolicy: PAID_POLICY }));
    expect(input.feePaise).toBe(12000);
    expect(input.rules).toEqual(["Bring water", "Turf shoes"]);
    expect(input.location).toEqual({ lat: 25.617, lng: 85.145 });
    expect(input.startsAt.endsWith("T01:30:00.000Z")).toBe(true);
    expect(input.timezone).toBe("Asia/Kolkata");
  });
  it("free activities send zero fee whatever was typed", () => {
    expect(toInput(valid({ isPaid: false, feeRupees: 500 })).feePaise).toBe(0);
  });
  it("round-trips through the edit form", () => {
    const v = valid({ isPaid: true, feeRupees: 80, rulesText: "One\nTwo" });
    const back = fromInput(toInput(v), null);
    expect({ ...back, coverPreviewUrl: null }).toEqual({ ...v, coverPreviewUrl: null });
  });
  it("routes server field errors to the right step", () => {
    expect(stepForField("location")).toBe(1);
    expect(stepForField("startsAt")).toBe(2);
    expect(stepForField("feePaise")).toBe(3);
    expect(stepForField("cancellationPolicy")).toBe(4);
    expect(formFieldFor("endsAt")).toBe("endTime");
    expect(splitRules("a\n\n b ")).toEqual(["a", "b"]);
  });
});
