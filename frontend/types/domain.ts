/**
 * Domain types mirrored from the backend contract (docs/05-api-specification.md).
 * Will be generated from OpenAPI once the backend exists.
 */

export type ID = string;

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Category {
  id: ID;
  slug: string;
  name: string;
  imageUrl: string;
}

export interface CityRef {
  id: ID;
  slug: string;
  name: string;
  state: string;
}

export interface City extends CityRef {
  centroid: GeoPoint;
  featured: boolean;
}

export interface CityWithStats extends City {
  upcomingActivities: number;
  communities: number;
}

export interface HostSummary {
  id: ID;
  name: string;
  avatarUrl: string | null;
  verified: boolean;
  rating: number | null;
}

export interface MemberPreview {
  id: ID;
  name: string;
  avatarUrl: string | null;
}

export type JoinMode = "AUTO" | "APPROVAL";
export type ActivityStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED" | "REMOVED";
export type Visibility = "PUBLIC" | "PRIVATE";

export interface ActivitySummary {
  id: ID;
  title: string;
  category: Category;
  coverImageUrl: string;
  city: CityRef;
  venueName: string;
  /** Coordinates of the PUBLIC venue — never a person's location. */
  venueLocation: GeoPoint;
  startsAt: string; // ISO-8601 UTC
  endsAt: string;
  timezone: string;
  /** Approximate distance from the search origin; null when no origin was given. */
  distanceKm: number | null;
  participantCount: number;
  maxParticipants: number;
  feePaise: number;
  joinMode: JoinMode;
  host: HostSummary;
  communityId: ID | null;
  /** Demo content (mock service or seeded demo data) — the UI must label it. */
  isDemo?: boolean;
  status?: ActivityStatus;
}

/** Why the viewer can or can't join. Null when they can. */
export type ViewerReason = "HOST" | "MEMBER" | "PENDING" | "CANCELLED" | "CLOSED" | "DEMO" | "FULL" | null;

export interface ActivityViewer {
  signedIn: boolean;
  isHost: boolean;
  isMember: boolean;
  joinRequestStatus: "PENDING" | null;
  canJoin: boolean;
  reason: ViewerReason;
}

export interface ActivityDetail extends ActivitySummary {
  description: string;
  venueAddress: string;
  /** Only sent to the host and members. */
  meetingPoint: string | null;
  minParticipants: number;
  visibility: Visibility;
  rules: string[];
  cancellationPolicy: string;
  members: MemberPreview[];
  community: { id: ID; slug?: string; name: string } | null;
  /** Present when the API knows who is asking. */
  viewer?: ActivityViewer;
}

/** What the create/edit form sends (backend ActivityInput). */
export interface ActivityInput {
  title: string;
  description: string;
  categoryId: ID;
  cityId: ID;
  communityId: ID | null;
  coverMediaId: ID | null;
  venueName: string;
  venueAddress: string;
  meetingPoint: string;
  location: GeoPoint;
  startsAt: string;
  endsAt: string;
  timezone: string;
  minParticipants: number;
  maxParticipants: number;
  feePaise: number;
  visibility: Visibility;
  joinMode: JoinMode;
  rules: string[];
  cancellationPolicy: string;
}

export interface JoinResult {
  status: "JOINED" | "PENDING" | "LEFT" | "WITHDRAWN" | "APPROVED" | "DECLINED";
}

export interface JoinRequestItem {
  id: ID;
  user: MemberPreview;
  userVerified: boolean;
  message: string | null;
  createdAt: string;
  status: "PENDING";
}

export interface MyActivity extends ActivitySummary {
  myRole: "HOST" | "MEMBER" | "PENDING";
}

export interface GroupMember {
  id: ID;
  name: string;
  avatarUrl: string | null;
  role: "HOST" | "MEMBER";
  verified: boolean;
  joinedAt: string;
}

export interface GroupDetail {
  activity: ActivityDetail;
  members: GroupMember[];
}

export interface UploadedMedia {
  id: ID;
  url: string;
  contentType: string;
  width: number | null;
  height: number | null;
}

export interface Place {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export type ActivitySort = "date" | "distance" | "price" | "popular";
export type DateRange = "today" | "tomorrow" | "weekend" | "week";

export interface ActivityFilters {
  q?: string;
  categorySlug?: string;
  citySlug?: string;
  /** Search origin (e.g. one-shot browser geolocation). Never persisted. */
  near?: GeoPoint;
  radiusKm?: number;
  date?: DateRange;
  priceType?: "FREE" | "PAID";
  maxFeePaise?: number;
  hasSlots?: boolean;
  communityId?: ID;
  sort?: ActivitySort;
  page?: number;
  size?: number;
}

export interface CommunitySummary {
  id: ID;
  /** URL segment. */
  slug: string;
  name: string;
  tagline: string;
  coverImageUrl: string;
  city: CityRef;
  category: Category;
  memberCount: number;
  interests: string[];
  isDemo?: boolean;
}

export interface CommunityDetail extends CommunitySummary {
  description: string;
  guidelines: string[];
  createdAt: string;
  organiser: HostSummary;
  recurring: { title: string; schedule: string }[];
  viewer?: { signedIn: boolean; isMember: boolean; isOwner: boolean };
}

/** What the start/edit community form sends (backend CommunityInput). */
export interface CommunityInput {
  name: string;
  tagline: string;
  description: string;
  cityId: ID;
  categoryId: ID;
  coverMediaId: ID | null;
  interests: string[];
  guidelines: string[];
  recurring: { title: string; schedule: string }[];
}

export interface MyCommunity extends CommunitySummary {
  myRole: "OWNER" | "ADMIN" | "MEMBER";
}

export interface CommunityFilters {
  q?: string;
  citySlug?: string;
  categorySlug?: string;
  page?: number;
  size?: number;
}

export interface ContactMessage {
  name: string;
  email: string;
  topic: "general" | "help" | "safety" | "partnership" | "press";
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}
