import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site";
import { tours } from "@/content/tours";
import { destinations, destSlug } from "@/content/site";
import { languages } from "@/i18n/meta";
import { locales, localePath } from "@/i18n/config";

// Every page in all three languages, each listing its two siblings (hreflang).
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/study", "/work", "/visas", "/travel", "/tours", ...tours.map((t) => `/tours/${t.slug}`), "/destinations", "/destinations/compare", "/compass", "/opportunities", "/join", "/portal/employer", "/portal/partner", ...destinations.map((d) => `/destinations/${destSlug(d.country)}`), "/safety", "/plan", "/contact", "/privacy"];
  return paths.flatMap((p) =>
    locales.map((l) => ({
      url: `${SITE_URL}${l === "en" && p === "/" ? "" : localePath(l, p)}`,
      changeFrequency: "weekly" as const,
      priority: p === "/" ? 1 : 0.7,
      alternates: { languages: languages(p) },
    })),
  );
}
