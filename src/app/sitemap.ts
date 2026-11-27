import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site";
import { tours } from "@/content/tours";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/study", "/work", "/visas", "/travel", "/tours", ...tours.map((t) => `/tours/${t.slug}`), "/safety", "/plan", "/contact", "/privacy"].map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: "weekly",
    priority: p === "" ? 1 : 0.7,
  }));
}
