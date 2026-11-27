// Languages. English is the source; French and Kinyarwanda are phrasebooks keyed by the English text.
// Anything not yet translated falls back to English, so a missing line never breaks a page.
import fr from "./fr";
import rw from "./rw";

export const locales = ["en", "fr", "rw"] as const;
export type Locale = (typeof locales)[number];
export const otherLocales = ["fr", "rw"] as const;
export const localeNames: Record<Locale, string> = { en: "English", fr: "Français", rw: "Kinyarwanda" };
export const htmlLang: Record<Locale, string> = { en: "en", fr: "fr", rw: "rw" };

const books: Record<Locale, Record<string, string>> = { en: {}, fr, rw };

/** Translate one English sentence. `{n}`-style holes are filled from `vars`. */
export function tr(lang: Locale, s: string, vars?: Record<string, string | number>) {
  const clean = s.replace(/\s+/g, " ").trim();
  let out = books[lang][clean] ?? clean;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
  // Keep the original surrounding spaces of JSX text.
  const lead = /^\s/.test(s) ? " " : "", trail = /\s$/.test(s) ? " " : "";
  return lead + out + trail;
}

/** "/study" → "/fr/study" for French; English keeps clean URLs. */
export function localePath(lang: Locale, href: string) {
  if (lang === "en" || !href.startsWith("/") || href.startsWith("/api/") || /^\/(fr|rw)(\/|$|\?|#)/.test(href)) return href;
  if (href === "/") return `/${lang}`;
  if (/^\/[?#]/.test(href)) return `/${lang}${href.slice(1)}`;
  return `/${lang}${href}`;
}

/** Strip a language prefix: "/fr/study" → "/study". */
export function basePath(path: string) {
  return path.replace(/^\/(fr|rw)(?=\/|$)/, "") || "/";
}

export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);
