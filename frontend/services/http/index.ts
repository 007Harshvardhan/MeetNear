import type {
  ActivityDetail,
  ActivityFilters,
  ActivityInput,
  GroupDetail,
  JoinRequestItem,
  JoinResult,
  MyActivity,
  Place,
  UploadedMedia,
  ActivitySummary,
  Category,
  City,
  CityWithStats,
  CommunityDetail,
  CommunityInput,
  MyCommunity,
  CommunityFilters,
  CommunitySummary,
  Paginated,
} from "@/types/domain";
import type { InterestRef, UserMe } from "@/types/account";
import type { Services } from "../types";
import { ApiError, apiFetch } from "./client";

const enc = encodeURIComponent;

/** 404 → null; 403 → null too (e.g. a private group the viewer isn't in), so pages can show their not-found state. */
async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) return null;
    throw e;
  }
}

function activityQuery(f: ActivityFilters) {
  const { near, ...rest } = f;
  return { ...rest, lat: near?.lat, lng: near?.lng };
}

export const httpServices: Services = {
  activities: {
    list: (filters = {}) => apiFetch<Paginated<ActivitySummary>>("/activities", { query: activityQuery(filters) }),
    get: (id, opts) => orNull(apiFetch<ActivityDetail>(`/activities/${enc(id)}`, { cookieHeader: opts?.cookieHeader })),
    create: (input, key) =>
      apiFetch<ActivityDetail>("/activities", { method: "POST", body: JSON.stringify(input), headers: { "Idempotency-Key": key } }),
    update: (id, input) => apiFetch<ActivityDetail>(`/activities/${enc(id)}`, { method: "PUT", body: JSON.stringify(input) }),
    cancel: (id) => apiFetch<void>(`/activities/${enc(id)}`, { method: "DELETE" }),
    editable: (id, opts) => orNull(apiFetch<ActivityInput>(`/activities/${enc(id)}/edit`, { cookieHeader: opts?.cookieHeader })),
    join: (id, message) =>
      apiFetch<JoinResult>(`/activities/${enc(id)}/join`, { method: "POST", body: JSON.stringify({ message: message || null }) }),
    leave: (id) => apiFetch<JoinResult>(`/activities/${enc(id)}/leave`, { method: "POST" }),
    joinRequests: (id) => apiFetch<JoinRequestItem[]>(`/activities/${enc(id)}/join-requests`),
    decideRequest: (id, requestId, approve) =>
      apiFetch<JoinResult>(`/activities/${enc(id)}/join-requests/${enc(requestId)}/${approve ? "approve" : "decline"}`, { method: "POST" }),
    mine: (when, opts) => apiFetch<MyActivity[]>("/me/activities", { query: { when }, cookieHeader: opts?.cookieHeader }),
    group: (id, opts) => orNull(apiFetch<GroupDetail>(`/groups/${enc(id)}`, { cookieHeader: opts?.cookieHeader })),
  },
  communities: {
    list: (filters: CommunityFilters = {}) => apiFetch<Paginated<CommunitySummary>>("/communities", { query: { ...filters } }),
    get: (id, opts) => orNull(apiFetch<CommunityDetail>(`/communities/${enc(id)}`, { cookieHeader: opts?.cookieHeader })),
    join: (id) => apiFetch<CommunityDetail>(`/communities/${enc(id)}/join`, { method: "POST" }),
    leave: (id) => apiFetch<CommunityDetail>(`/communities/${enc(id)}/leave`, { method: "POST" }),
    create: (input) => apiFetch<CommunityDetail>("/communities", { method: "POST", body: JSON.stringify(input) }),
    update: (id, input) => apiFetch<CommunityDetail>(`/communities/${enc(id)}`, { method: "PUT", body: JSON.stringify(input) }),
    editable: (id, opts) => orNull(apiFetch<CommunityInput>(`/communities/${enc(id)}/edit`, { cookieHeader: opts?.cookieHeader })),
    mine: (opts) => apiFetch<MyCommunity[]>("/me/communities", { cookieHeader: opts?.cookieHeader }),
  },
  media: {
    upload: (file, purpose = "ACTIVITY_COVER") => {
      const form = new FormData();
      form.append("file", file);
      return apiFetch<UploadedMedia>("/media", { method: "POST", body: form, query: { purpose } });
    },
  },
  geo: {
    search: (q, citySlug) => apiFetch<Place[]>("/geo/search", { query: { q, citySlug } }),
  },
  catalog: {
    categories: () => apiFetch<Category[]>("/categories"),
    cities: () => apiFetch<City[]>("/cities"),
    citiesWithStats: () => apiFetch<CityWithStats[]>("/cities", { query: { withStats: true } }),
  },
  contact: {
    send: (message) => apiFetch<void>("/contact", { method: "POST", body: JSON.stringify(message) }),
  },
  auth: {
    login: (req) => apiFetch<UserMe>("/auth/login", { method: "POST", body: JSON.stringify(req), noRefresh: true }),
    register: (req) => apiFetch<UserMe>("/auth/register", { method: "POST", body: JSON.stringify(req), noRefresh: true }),
    logout: () => apiFetch<void>("/auth/logout", { method: "POST", noRefresh: true }),
    forgotPassword: (email) => apiFetch<void>("/auth/password/forgot", { method: "POST", body: JSON.stringify({ email }), noRefresh: true }),
    resetPassword: (token, newPassword) =>
      apiFetch<void>("/auth/password/reset", { method: "POST", body: JSON.stringify({ token, newPassword }), noRefresh: true }),
    verifyEmail: (code) => apiFetch<UserMe>("/auth/verify-email", { method: "POST", body: JSON.stringify({ code }) }),
    resendEmailCode: () => apiFetch<void>("/auth/verify-email/resend", { method: "POST" }),
    sendPhoneOtp: (phone) => apiFetch<void>("/auth/phone/send-otp", { method: "POST", body: JSON.stringify({ phone }) }),
    verifyPhone: (phone, code) => apiFetch<UserMe>("/auth/phone/verify", { method: "POST", body: JSON.stringify({ phone, code }) }),
  },
  account: {
    me: async (opts) => {
      try {
        return await apiFetch<UserMe>("/users/me", { cookieHeader: opts?.cookieHeader, noRefresh: !!opts?.cookieHeader });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    update: (req) => apiFetch<UserMe>("/users/me", { method: "PUT", body: JSON.stringify(req) }),
    interests: () => apiFetch<InterestRef[]>("/interests"),
    cities: () => apiFetch<City[]>("/cities"),
  },
};
