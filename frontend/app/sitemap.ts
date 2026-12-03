import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { services } from "@/services";

export const dynamic = "force-dynamic";

const STATIC_PATHS = ["/", "/discover", "/activities", "/communities", "/cities", "/how-it-works", "/about", "/safety", "/contact", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = config.siteUrl.replace(/\/$/, "");
  const [activities, communities] = await Promise.all([
    services.activities.list({ size: 50 }),
    services.communities.list({ size: 50 }),
  ]);

  return [
    ...STATIC_PATHS.map((path) => ({ url: `${base}${path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.7 })),
    // Demo content is never listed; private activities aren't returned by the public list endpoint.
    ...activities.items.filter((a) => !a.isDemo).map((a) => ({ url: `${base}/activities/${a.id}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...communities.items.filter((c) => !c.isDemo).map((c) => ({ url: `${base}/communities/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
}
