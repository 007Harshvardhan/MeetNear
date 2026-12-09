export type ApiMode = "mock" | "http";

const mode = (raw: string | undefined): ApiMode => (raw === "http" ? "http" : "mock");

/** Where the Spring Boot backend lives. Server-side only; browsers go through the /api/v1 proxy. */
export const BACKEND_URL = (process.env.BACKEND_URL ?? "http://localhost:8080").replace(/\/$/, "");

export const config = {
  /** Activities, communities, discovery reference data. Moves to "http" in Phase 4. */
  apiMode: mode(process.env.NEXT_PUBLIC_API_MODE),
  /** Accounts: sign-up, sign-in, profiles. "http" talks to the real backend. */
  authMode: mode(process.env.NEXT_PUBLIC_AUTH_MODE),
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  /** Phone (SMS) verification needs a paid SMS provider + Indian DLT registration; hidden until one is set up. */
  phoneVerification: process.env.NEXT_PUBLIC_PHONE_VERIFICATION === "true",
  /**
   * Email codes at sign-up. Off ("false") on previews without an email provider; must match the API's
   * EMAIL_VERIFICATION so hosting isn't gated on a step nobody can complete.
   */
  emailVerification: process.env.NEXT_PUBLIC_EMAIL_VERIFICATION !== "false",
  /** Search engines may index the site only when explicitly enabled (previews and demo deployments stay out). */
  allowIndexing: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true",
} as const;

/**
 * API base URL. In the browser it's same-origin (/api/v1, proxied by next.config rewrites) so the
 * httpOnly session cookies are first-party. On the server it's the backend directly.
 */
export function apiBaseUrl(): string {
  return typeof window === "undefined" ? `${BACKEND_URL}/api/v1` : "/api/v1";
}

export const site = {
  name: "MeetNear",
  tagline: "Find your people. Make memories. Live more.",
  description:
    "MeetNear helps you find people nearby who love doing what you love — cricket, treks, badminton, food walks and more — and meet up in real life.",
} as const;
