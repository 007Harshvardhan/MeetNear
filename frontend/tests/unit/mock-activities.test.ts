import { describe, expect, it } from "vitest";
import { buildDemoActivities, buildDemoCommunities } from "@/services/mock/data";
import { queryActivities, queryCommunities } from "@/services/mock";

// Wednesday 2 Dec 2026, 10:00 IST
const now = new Date("2026-12-02T04:30:00Z");
const all = buildDemoActivities(now);
const q = (f: Parameters<typeof queryActivities>[1]) => queryActivities(all, { size: 50, ...f }, now);

describe("mock activity service", () => {
  it("flags every item as demo content", () => {
    expect(all.length).toBeGreaterThan(20);
    expect(all.every((a) => a.isDemo === true)).toBe(true);
  });

  it("matches every search term across title, category and city", () => {
    const ids = q({ q: "cricket patna" }).items.map((a) => a.id);
    expect(ids).toContain("demo-cricket-patna");
    expect(q({ q: "cricket patna" }).items.every((a) => a.city.name === "Patna" && a.category.slug === "cricket")).toBe(true);
  });

  it("filters by category, price type and max fee", () => {
    expect(q({ categorySlug: "trekking" }).items.every((a) => a.category.slug === "trekking")).toBe(true);
    expect(q({ priceType: "FREE" }).items.every((a) => a.feePaise === 0)).toBe(true);
    expect(q({ priceType: "PAID" }).items.every((a) => a.feePaise > 0)).toBe(true);
    const u200 = q({ maxFeePaise: 20000 }).items;
    expect(u200.length).toBeGreaterThan(0);
    expect(u200.every((a) => a.feePaise <= 20000)).toBe(true);
  });

  it("filters by city and computes distance from the city centre", () => {
    const res = q({ citySlug: "patna" }).items;
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((a) => a.city.slug === "patna" && a.distanceKm != null)).toBe(true);
  });

  it("returns nothing for an unknown city instead of everything", () => {
    expect(q({ citySlug: "atlantis" }).totalItems).toBe(0);
  });

  it("applies radius around an explicit location, across cities", () => {
    const patnaCentre = { lat: 25.5941, lng: 85.1376 };
    const res = q({ near: patnaCentre, radiusKm: 10, sort: "distance" }).items;
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((a) => (a.distanceKm ?? Infinity) <= 10)).toBe(true);
    const d = res.map((a) => a.distanceKm!);
    expect(d).toEqual([...d].sort((x, y) => x - y));
  });

  it("returns no distance when there is no origin", () => {
    expect(q({}).items.every((a) => a.distanceKm === null)).toBe(true);
  });

  it("filters by date in IST", () => {
    const today = q({ date: "today" }).items;
    expect(today.length).toBeGreaterThan(0);
    expect(today.every((a) => a.startsAt.startsWith("2026-12-02"))).toBe(true);
    // Weekend = Sat 5 Dec & Sun 6 Dec IST
    const weekend = q({ date: "weekend" }).items;
    expect(weekend.length).toBeGreaterThan(0);
    for (const a of weekend) {
      const ist = new Date(new Date(a.startsAt).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
      expect(["2026-12-05", "2026-12-06"]).toContain(ist);
    }
  });

  it("hasSlots excludes full activities", () => {
    expect(all.some((a) => a.participantCount >= a.maxParticipants)).toBe(true);
    expect(q({ hasSlots: true }).items.every((a) => a.participantCount < a.maxParticipants)).toBe(true);
  });

  it("filters by community", () => {
    const res = q({ communityId: "cricket-lovers-patna" }).items;
    expect(res.length).toBe(2);
  });

  it("excludes activities that already ended", () => {
    const later = new Date(now.getTime() + 2 * 86_400_000);
    expect(queryActivities(all, { size: 50 }, later).items.some((a) => a.id === "demo-cricket-patna")).toBe(false);
  });

  it("list items omit detail-only fields", () => {
    const item = q({}).items[0] as unknown as Record<string, unknown>;
    expect(item.description).toBeUndefined();
    expect(item.members).toBeUndefined();
  });

  it("paginates and clamps out-of-range pages", () => {
    const p = queryActivities(all, { size: 5, page: 99 }, now);
    expect(p.size).toBe(5);
    expect(p.page).toBe(p.totalPages - 1);
    expect(p.items.length).toBeGreaterThan(0);
  });

  it("schedules times in IST", () => {
    const cricket = all.find((a) => a.id === "demo-cricket-patna")!;
    expect(cricket.startsAt).toBe("2026-12-02T12:30:00.000Z"); // 6:00 PM IST
  });
});

describe("mock community service", () => {
  const communities = buildDemoCommunities();
  it("filters by city, category and text", () => {
    expect(queryCommunities(communities, { citySlug: "delhi" }).items.every((c) => c.city.slug === "delhi")).toBe(true);
    expect(queryCommunities(communities, { categorySlug: "trekking" }).items.map((c) => c.id)).toEqual(["weekend-trekkers-bengaluru"]);
    expect(queryCommunities(communities, { q: "street food" }).items.map((c) => c.id)).toContain("food-explorers-delhi");
  });
  it("sorts by member count", () => {
    const counts = queryCommunities(communities, { size: 50 }).items.map((c) => c.memberCount);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });
});
