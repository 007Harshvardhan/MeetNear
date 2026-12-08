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
  ContactMessage,
  LoginRequest,
  Paginated,
  RegisterRequest,
} from "@/types/domain";
import type { InterestRef, UpdateProfileRequest, UserMe } from "@/types/account";

/**
 * Service contracts. UI code depends only on these interfaces;
 * `services/index.ts` decides whether the mock or HTTP implementation is used.
 */
/** Server components pass the incoming request's cookies so the API knows who is asking. */
export interface RequestOpts {
  cookieHeader?: string;
}

export interface ActivityService {
  list(filters?: ActivityFilters): Promise<Paginated<ActivitySummary>>;
  get(id: string, opts?: RequestOpts): Promise<ActivityDetail | null>;
  create(input: ActivityInput, idempotencyKey: string): Promise<ActivityDetail>;
  update(id: string, input: ActivityInput): Promise<ActivityDetail>;
  cancel(id: string): Promise<void>;
  editable(id: string, opts?: RequestOpts): Promise<ActivityInput | null>;
  join(id: string, message?: string): Promise<JoinResult>;
  leave(id: string): Promise<JoinResult>;
  joinRequests(id: string): Promise<JoinRequestItem[]>;
  decideRequest(id: string, requestId: string, approve: boolean): Promise<JoinResult>;
  mine(when: "upcoming" | "past", opts?: RequestOpts): Promise<MyActivity[]>;
  group(id: string, opts?: RequestOpts): Promise<GroupDetail | null>;
}

export interface CommunityService {
  list(filters?: CommunityFilters): Promise<Paginated<CommunitySummary>>;
  get(idOrSlug: string, opts?: RequestOpts): Promise<CommunityDetail | null>;
  join(idOrSlug: string): Promise<CommunityDetail>;
  leave(idOrSlug: string): Promise<CommunityDetail>;
  create(input: CommunityInput): Promise<CommunityDetail>;
  update(idOrSlug: string, input: CommunityInput): Promise<CommunityDetail>;
  editable(idOrSlug: string, opts?: RequestOpts): Promise<CommunityInput | null>;
  mine(opts?: RequestOpts): Promise<MyCommunity[]>;
}

export interface MediaService {
  upload(file: File | Blob, purpose?: MediaPurpose): Promise<UploadedMedia>;
}

export type MediaPurpose = "ACTIVITY_COVER" | "COMMUNITY_COVER";

export interface GeoService {
  search(q: string, citySlug?: string): Promise<Place[]>;
}

export interface CatalogService {
  categories(): Promise<Category[]>;
  cities(): Promise<City[]>;
  citiesWithStats(): Promise<CityWithStats[]>;
}

export interface ContactService {
  send(message: ContactMessage): Promise<void>;
}

export interface AuthService {
  login(req: LoginRequest): Promise<UserMe>;
  register(req: RegisterRequest): Promise<UserMe>;
  logout(): Promise<void>;
  forgotPassword(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  verifyEmail(code: string): Promise<UserMe>;
  resendEmailCode(): Promise<void>;
  sendPhoneOtp(phone: string): Promise<void>;
  verifyPhone(phone: string, code: string): Promise<UserMe>;
}

/** The signed-in user's account and the reference data the profile form needs. */
export interface AccountService {
  /** Returns null when not signed in. */
  me(opts?: { cookieHeader?: string }): Promise<UserMe | null>;
  update(req: UpdateProfileRequest): Promise<UserMe>;
  interests(): Promise<InterestRef[]>;
  /** Cities with backend ids (used by the profile form). */
  cities(): Promise<City[]>;
}

export interface Services {
  activities: ActivityService;
  communities: CommunityService;
  catalog: CatalogService;
  contact: ContactService;
  auth: AuthService;
  account: AccountService;
  media: MediaService;
  geo: GeoService;
}
