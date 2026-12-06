import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { PROTECTED_PREFIXES } from "@/lib/routes";

export default function robots(): MetadataRoute.Robots {
  if (!config.allowIndexing) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...PROTECTED_PREFIXES, "/login", "/register", "/forgot-password", "/reset-password"] },
    sitemap: `${config.siteUrl}/sitemap.xml`,
  };
}
