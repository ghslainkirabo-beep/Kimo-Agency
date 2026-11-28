"use client";
import { usePathname } from "next/navigation";
import { useLang, useT } from "@/i18n/client";
import { basePath, localeNames, localePath, locales } from "@/i18n/config";

/** EN · FR · RW. A full page load on purpose: each language has its own root layout and <html lang>. */
export function LangSwitch({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const tx = useT();
  const path = basePath(usePathname() || "/");
  return (
    <nav aria-label={tx("Language")} className="inline-flex rounded-full bg-bg-2 p-1">
      {locales.map((l) => (
        <a key={l} href={localePath(l, path)} hrefLang={l} lang={l} aria-current={l === lang ? "true" : undefined}
          onClick={() => { try { localStorage.setItem("kimo-lang", l); sessionStorage.setItem("kimo-ripple", "1"); } catch {} }}
          className={`grid h-9 min-w-12 place-items-center rounded-full px-3 text-sm font-semibold transition ${l === lang ? "bg-card text-ink shadow-[0_2px_8px_-2px_rgba(0,0,0,.2)]" : "text-ink-3 hover:text-ink"}`}
          title={localeNames[l]}>
          {compact ? l.toUpperCase() : localeNames[l]}
        </a>
      ))}
    </nav>
  );
}
