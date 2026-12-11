"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLang, useT } from "@/i18n/client";
import { basePath, localeNames, localePath, locales } from "@/i18n/config";
import { Icon } from "./Icon";
import { haptic } from "@/lib/haptics";

/** Languages EN · FR · RW.
 *  Desktop: one slim pill, "EN". Put the mouse on it and EN · FR · RW fan out in this same pill.
 *  Leave and it folds back to the one word.
 *  Phone: the same pill shows EN + a small down arrow; tap it to see the three full names,
 *  tap the arrow again (it points up now) and it folds back.
 *  A full page load on purpose: each language has its own root layout and <html lang>. */
export function LangSwitch({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const tx = useT();
  const path = basePath(usePathname() || "/");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on tap outside / Escape (phone sheet).
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const out = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", k);
    window.addEventListener("pointerdown", out, true);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("pointerdown", out, true); };
  }, [open]);

  const pick = () => { try { sessionStorage.setItem("kimo-ripple", "1"); } catch {} };

  return (
    <div ref={ref} className="langwrap" data-open={open || undefined}>
      <nav aria-label={tx("Language")} className="langpill">
        {locales.map((l) => (
          <a key={l} href={localePath(l, path)} hrefLang={l} lang={l} aria-current={l === lang ? "true" : undefined}
            onClick={() => { try { localStorage.setItem("kimo-lang", l); } catch {} pick(); }}
            data-cur={l === lang || undefined}
            className="langopt"
            title={localeNames[l]}>
            <span className="lang-code">{l.toUpperCase()}</span>
            <span className="lang-full">{localeNames[l]}</span>
          </a>
        ))}
      </nav>
      {/* phone only: EN + arrow pill that folds the list. Desktop hover opens the list instead, so this stays hidden there. */}
      <button type="button" className="langphone" aria-expanded={open} aria-label={tx("Language")}
        onClick={() => { setOpen(!open); haptic("tick"); }}>
        <span>{lang.toUpperCase()}</span>
        <span className="langphone-arrow"><Icon name="chevron" size={14} strokeWidth={2.4} /></span>
      </button>
      {compact && <span className="sr-only">{tx("Language")}</span>}
    </div>
  );
}
