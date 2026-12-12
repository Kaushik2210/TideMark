import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getLakes, getSeries } from "@/lib/server-data";

export const dynamic = "force-static";

const PAGES = ["/", "/lakes/", "/moment/", "/story/", "/data/", "/methodology/", "/glossary/", "/contribute/", "/updates/"];

/** Every public page. lastModified is the newest data month (never the build date), so it only changes when the data does. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lakes = getLakes();
  const newest = lakes
    .flatMap((l) => getSeries(l.id).map((r) => r.month))
    .reduce<string | null>((m, x) => (m === null || x > m ? x : m), null);
  const lastModified = newest ? new Date(`${newest}-28T00:00:00Z`) : undefined;
  return [...PAGES, ...lakes.map((l) => `/lakes/${l.id}/`)].map((p) => ({ url: `${SITE_URL}${p}`, lastModified }));
}
