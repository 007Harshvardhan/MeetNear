import { describe, expect, it } from "vitest";
import {
  countActiveFilters,
  parseDiscoverParams,
  resolveCity,
  serializeDiscoverParams,
  toActivityFilters,
} from "@/features/discovery/filters";
import { DEMO_CITIES } from "@/services/mock/data";

const parse = (qs: string) => parseDiscoverParams(new URLSearchParams(qs));

describe("discover URL params", () => {
  it("parses valid params", () => {
    expect(parse("q=cricket&city=patna&cat=cricket&date=today&price=u200&radius=10&slots=1&sort=distance&page=2")).toEqual({
      q: "cricket", city: "patna", cat: "cricket", date: "today", price: "u200", radius: 10, slots: "1", sort: "distance", page: 2,
    });
  });

  it("drops invalid values instead of failing", () => {
    const p = parse("date=someday&radius=7&page=-3&sort=random&cat=<script>&near=abc");
    expect(p).toEqual({ q: undefined, city: undefined, cat: undefined, date: undefined, price: undefined, radius: undefined, slots: undefined, sort: undefined, page: undefined, near: undefined });
  });

  it("round-trips and omits page 1", () => {
    const p = parse("q=trek&page=1&sort=price");
    expect(serializeDiscoverParams(p)).toBe("q=trek&sort=price");
  });

  it("resolves a city by slug or typed name", () => {
    expect(resolveCity("patna", DEMO_CITIES)?.slug).toBe("patna");
    expect(resolveCity("  Patna ", DEMO_CITIES)?.slug).toBe("patna");
    expect(resolveCity("Gotham", DEMO_CITIES)).toBeUndefined();
  });

  it("maps URL params to API filters", () => {
    const p = parse("city=patna&price=u500&page=3&radius=5");
    const f = toActivityFilters(p, resolveCity(p.city, DEMO_CITIES));
    expect(f).toMatchObject({ citySlug: "patna", maxFeePaise: 50000, page: 2, radiusKm: 5, sort: "date" });
  });

  it("ignores radius without a location", () => {
    const p = parse("radius=5");
    expect(toActivityFilters(p, undefined).radiusKm).toBeUndefined();
  });

  it("passes coarse coordinates through as the search origin", () => {
    const f = toActivityFilters(parse("near=25.59,85.14&radius=10"), undefined);
    expect(f.near).toEqual({ lat: 25.59, lng: 85.14 });
    expect(f.radiusKm).toBe(10);
  });

  it("counts narrowing filters only", () => {
    expect(countActiveFilters(parse("q=x&city=patna&sort=price&cat=cricket&slots=1"))).toBe(2);
  });
});
