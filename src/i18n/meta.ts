import type { Metadata } from "next";
import { SITE_URL } from "@/content/site";
import { localePath, type Locale } from "./config";
import { tr } from "./books";

/** Same page metadata, in another language, with hreflang links between the three versions. */
export function localizeMeta(m: Metadata, lang: Locale, path: string): Metadata {
  const t = (v: unknown) => (typeof v === "string" ? tr(lang, v) : v);
  const out: Metadata = { ...m, alternates: { canonical: localePath(lang, path), languages: languages(path) } };
  // Only override what the page sets; otherwise the language layout's title and description stay.
  if (m.title) out.title = t(m.title) as Metadata["title"];
  else delete out.title;
  if (m.description) out.description = t(m.description) as string;
  else delete out.description;
  return out;
}

export function languages(path: string) {
  return { en: `${SITE_URL}${path === "/" ? "" : path}`, fr: `${SITE_URL}${localePath("fr", path)}`, rw: `${SITE_URL}${localePath("rw", path)}`, "x-default": `${SITE_URL}${path === "/" ? "" : path}` };
}
