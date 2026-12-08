import { isInDateRange } from "@/lib/dates";
import { distanceKm } from "@/lib/geo";
import type {
  ActivityDetail,
  ActivityFilters,
  ActivitySummary,
  CommunityDetail,
  CommunityFilters,
  CommunitySummary,
  GeoPoint,
  Paginated,
} from "@/types/domain";
import { BackendUnavailableError } from "../errors";
import type { Services } from "../types";
import { buildDemoActivities, buildDemoCommunities, DEMO_CATEGORIES, DEMO_CITIES } from "./data";

function paginate<T>(items: T[], page = 0, size = 12): Paginated<T> {
  const safeSize = Math.min(Math.max(Math.trunc(size) || 12, 1), 50);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(Math.max(Math.trunc(page) || 0, 0), totalPages - 1);
  return {
    items: items.slice(safePage * safeSize, safePage * safeSize + safeSize),
    page: safePage,
    size: safeSize,
    totalItems,
    totalPages,
  };
}

function toSummary(a: ActivityDetail, distance: number | null): ActivitySummary {
  // Strip detail-only fields so list responses match the real API shape.
  const {
    description: _d, venueAddress: _va, meetingPoint: _mp, minParticipants: _min, visibility: _v,
    rules: _r, cancellationPolicy: _cp, members: _m, community: _c, ...summary
  } = a;
  return { ...summary, distanceKm: distance == null ? null : Math.round(distance * 10) / 10 };
}

const matchesText = (hay: string, needle?: string) =>
  !needle || needle.trim().toLowerCase().split(/\s+/).every((t) => hay.toLowerCase().includes(t));

/**
 * In-memory implementation of the activity query semantics the backend provides
 * (GET /activities — see docs/05-api-specification.md).
 */
export function queryActivities(
  all: ActivityDetail[],
  filters: ActivityFilters = {},
  now: Date = new Date(),
): Paginated<ActivitySummary> {
  const { q, categorySlug, citySlug, near, radiusKm, date, priceType, maxFeePaise, hasSlots, communityId, sort = "date" } = filters;

  const city = citySlug ? DEMO_CITIES.find((x) => x.slug === citySlug) : undefined;
  // Origin for distance: explicit location wins; otherwise the selected city's centre.
  const origin: GeoPoint | undefined = near ?? city?.centroid;

  const rows = all
    .filter((a) => new Date(a.endsAt) > now)
    .map((a) => ({ a, d: origin ? distanceKm(origin, a.venueLocation) : null }))
    .filter(({ a, d }) => {
      if (!matchesText(`${a.title} ${a.category.name} ${a.city.name} ${a.city.state} ${a.venueName}`, q)) return false;
      if (categorySlug && a.category.slug !== categorySlug) return false;
      if (citySlug && !near && a.city.slug !== citySlug) return false;
      if (radiusKm && d != null && d > radiusKm) return false;
      if (date && !isInDateRange(a.startsAt, date, now, a.timezone)) return false;
      if (priceType === "FREE" && a.feePaise > 0) return false;
      if (priceType === "PAID" && a.feePaise === 0) return false;
      if (maxFeePaise != null && a.feePaise > maxFeePaise) return false;
      if (hasSlots && a.participantCount >= a.maxParticipants) return false;
      if (communityId && a.communityId !== communityId) return false;
      return true;
    });

  const byDate = (x: ActivityDetail, y: ActivityDetail) => x.startsAt.localeCompare(y.startsAt);
  rows.sort((x, y) => {
    switch (sort) {
      case "distance":
        if (x.d != null && y.d != null) return x.d - y.d || byDate(x.a, y.a);
        return byDate(x.a, y.a);
      case "price":
        return x.a.feePaise - y.a.feePaise || byDate(x.a, y.a);
      case "popular":
        return y.a.participantCount / y.a.maxParticipants - x.a.participantCount / x.a.maxParticipants || byDate(x.a, y.a);
      default:
        return byDate(x.a, y.a);
    }
  });

  const page = paginate(rows, filters.page, filters.size);
  return { ...page, items: page.items.map(({ a, d }) => toSummary(a, d)) };
}

export function queryCommunities(all: CommunityDetail[], filters: CommunityFilters = {}): Paginated<CommunitySummary> {
  const { q, citySlug, categorySlug } = filters;
  const items = all
    .filter((x) => matchesText(`${x.name} ${x.tagline} ${x.city.name} ${x.category.name} ${x.interests.join(" ")}`, q))
    .filter((x) => !citySlug || x.city.slug === citySlug)
    .filter((x) => !categorySlug || x.category.slug === categorySlug)
    .sort((a, b) => b.memberCount - a.memberCount)
    .map(({ description: _d, guidelines: _g, createdAt: _c, organiser: _o, recurring: _r, viewer: _v, ...summary }) => summary);
  return paginate(items, filters.page, filters.size);
}

const unavailable = (what: string) =>
  new BackendUnavailableError(
    `${what} isn't available in this preview yet — the MeetNear backend hasn't been connected. Nothing was sent.`,
  );

export const mockServices: Services = {
  activities: {
    list: async (filters) => queryActivities(buildDemoActivities(), filters),
    get: async (id) => buildDemoActivities().find((a) => a.id === id) ?? null,
    create: async () => {
      throw unavailable("Hosting activities");
    },
    update: async () => {
      throw unavailable("Editing activities");
    },
    cancel: async () => {
      throw unavailable("Cancelling activities");
    },
    editable: async () => null,
    join: async () => {
      throw unavailable("Joining");
    },
    leave: async () => {
      throw unavailable("Leaving");
    },
    joinRequests: async () => [],
    decideRequest: async () => {
      throw unavailable("Join requests");
    },
    mine: async () => [],
    group: async () => null,
  },
  communities: {
    list: async (filters) => queryCommunities(buildDemoCommunities(), filters),
    get: async (id) => buildDemoCommunities().find((x) => x.id === id || x.slug === id) ?? null,
    join: async () => {
      throw unavailable("Joining communities");
    },
    leave: async () => {
      throw unavailable("Leaving communities");
    },
    create: async () => {
      throw unavailable("Starting a community");
    },
    update: async () => {
      throw unavailable("Editing communities");
    },
    editable: async () => null,
    mine: async () => [],
  },
  media: {
    upload: async () => {
      throw unavailable("Image upload");
    },
  },
  geo: {
    search: async () => [],
  },
  catalog: {
    categories: async () => DEMO_CATEGORIES,
    cities: async () => DEMO_CITIES,
    citiesWithStats: async () => {
      const now = new Date();
      const activities = buildDemoActivities(now).filter((a) => new Date(a.endsAt) > now);
      const communities = buildDemoCommunities();
      return DEMO_CITIES.map((city) => ({
        ...city,
        upcomingActivities: activities.filter((a) => a.city.slug === city.slug).length,
        communities: communities.filter((x) => x.city.slug === city.slug).length,
      }));
    },
  },
  contact: {
    send: async () => {
      throw unavailable("Sending messages");
    },
  },
  auth: {
    login: async () => {
      throw unavailable("Signing in");
    },
    register: async () => {
      throw unavailable("Creating an account");
    },
    logout: async () => {},
    forgotPassword: async () => {
      throw unavailable("Password reset");
    },
    resetPassword: async () => {
      throw unavailable("Password reset");
    },
    verifyEmail: async () => {
      throw unavailable("Email verification");
    },
    resendEmailCode: async () => {
      throw unavailable("Email verification");
    },
    sendPhoneOtp: async () => {
      throw unavailable("Phone verification");
    },
    verifyPhone: async () => {
      throw unavailable("Phone verification");
    },
  },
  account: {
    me: async () => null,
    update: async () => {
      throw unavailable("Editing your profile");
    },
    interests: async () => [],
    cities: async () => DEMO_CITIES,
  },
};
