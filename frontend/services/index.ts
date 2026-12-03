import { config } from "@/lib/config";
import { httpServices } from "./http";
import { mockServices } from "./mock";
import type { Services } from "./types";

/**
 * Single entry point for data access. Switch with NEXT_PUBLIC_API_MODE=mock|http.
 * Components and features must import from here — never from ./mock or ./http directly.
 */
const content = config.apiMode === "http" ? httpServices : mockServices;
const accounts = config.authMode === "http" ? httpServices : mockServices;

/** Content and accounts can be switched independently while the backend is built out module by module. */
export const services: Services = {
  activities: content.activities,
  communities: content.communities,
  catalog: content.catalog,
  contact: content.contact,
  auth: accounts.auth,
  account: accounts.account,
  media: content.media,
  geo: content.geo,
};
export const isDemoMode = config.apiMode === "mock";
export const accountsEnabled = config.authMode === "http";

export type { Services } from "./types";
