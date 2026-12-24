import type { Metadata } from "next";
import { SITE_URL } from "@/content/site";
import { localePath, type Locale } from "./config";
import { tr } from "./books";

const BRAND_SUFFIX = " · KIMO"; // the title template in the layouts (7 characters)

/** Keep a meta description under 160 characters, cut at a word, add "…". */
export function clampDesc(s: string, max = 158) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return `${cut.slice(0, sp > 60 ? sp : max - 1).replace(/[\s,;:.—–-]+$/, "")}…`;
}

/** Add the brand suffix only when the result fits in 60 characters. Else use the title alone. */
export function fitTitle(title: string): Metadata["title"] {
  return title.length + BRAND_SUFFIX.length > 60 ? { absolute: title } : title;
}

/** Same page metadata, in another language, with hreflang links between the three versions. */
export function localizeMeta(m: Metadata, lang: Locale, path: string): Metadata {
  const t = (v: unknown) => (typeof v === "string" ? tr(lang, v) : v);
  const canonical = localePath(lang, path);
  const out: Metadata = { ...m, alternates: { canonical, languages: languages(path) } };
  // Only override what the page sets; otherwise the language layout's title and description stay.
  if (typeof m.title === "string") out.title = fitTitle(tr(lang, m.title));
  else if (m.title && typeof m.title === "object" && "absolute" in m.title && typeof m.title.absolute === "string") out.title = { absolute: tr(lang, m.title.absolute) };
  else delete out.title;
  if (m.description) out.description = clampDesc(t(m.description) as string);
  else delete out.description;
  // The social link points to this page in this language, with the page title and description.
  out.openGraph = { images: ["/opengraph-image"], ...(m.openGraph ?? {}), url: canonical };
  return out;
}

export function languages(path: string) {
  return { en: `${SITE_URL}${path === "/" ? "" : path}`, fr: `${SITE_URL}${localePath("fr", path)}`, rw: `${SITE_URL}${localePath("rw", path)}`, "x-default": `${SITE_URL}${path === "/" ? "" : path}` };
}
