/** Account types mirrored from the backend (in.meetnear.users.UserDtos). */
import type { CityRef } from "./domain";

export type Role = "USER" | "MODERATOR" | "ADMIN";
export type Visibility = "PUBLIC" | "MEMBERS" | "PRIVATE";
export type LocationSharing = "OFF" | "CITY";
export type Language = "en" | "hi";

export interface InterestRef {
  id: string;
  slug: string;
  name: string;
  categorySlug: string | null;
}

export interface Privacy {
  profileVisibility: Visibility;
  activityHistoryVisibility: Visibility;
  locationSharing: LocationSharing;
}

export interface UserStats {
  hosted: number;
  attended: number;
  rating: number | null;
  ratingCount: number;
}

/** The signed-in user's own view, including private fields. */
export interface UserMe {
  id: string;
  email: string;
  emailVerified: boolean;
  phoneMasked: string | null;
  phoneVerified: boolean;
  role: Role;
  fullName: string;
  bio: string | null;
  city: CityRef | null;
  interests: InterestRef[];
  preferredLanguage: Language;
  avatarUrl: string | null;
  privacy: Privacy;
  stats: UserStats;
  memberSince: string;
}

export interface UpdateProfileRequest extends Privacy {
  fullName: string;
  bio: string | null;
  cityId: string | null;
  preferredLanguage: Language;
  interestIds: string[];
}
