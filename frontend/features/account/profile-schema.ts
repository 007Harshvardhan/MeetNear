import { z } from "zod";

const visibility = z.enum(["PUBLIC", "MEMBERS", "PRIVATE"]);

/** Mirrors backend UpdateProfileRequest validation. */
export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80, "Name must be 80 characters or fewer"),
  bio: z.string().trim().max(500, "Keep your bio under 500 characters"),
  cityId: z.string(),
  preferredLanguage: z.enum(["en", "hi"]),
  interestIds: z.array(z.string()).max(20, "Pick up to 20 interests"),
  profileVisibility: visibility,
  activityHistoryVisibility: visibility,
  locationSharing: z.enum(["OFF", "CITY"]),
});

export type ProfileInput = z.infer<typeof profileSchema>;
