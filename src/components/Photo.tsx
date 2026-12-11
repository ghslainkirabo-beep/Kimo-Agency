import { photos, type PhotoName } from "@/content/photos";
import { T } from "@/i18n/client";

// Photo credits are kept in content/photos.ts but not shown on the site (30 Nov 2026, the IT lead's choice; the Unsplash License does not require them).
const SHOW_CREDITS = false;

/** A licensed photo, served as small WebP (800 px) or large (1600 px) depending on the screen. */
export function Photo({ name, className = "", sizes = "(min-width: 1024px) 50vw, 100vw", priority = false, credit = false, creditOnly = false, creditAt = "bottom-2 left-3" }: { name: PhotoName; className?: string; sizes?: string; priority?: boolean; credit?: boolean; creditOnly?: boolean; creditAt?: string }) {
  const p = photos[name];
  return (
    <>
      {!creditOnly && (
        // The boot script adds `loaded` before React hydrates (for cached photos). That class is wanted,
        // so suppressHydrationWarning tells React not to compare this element's attributes and not to warn.
        // eslint-disable-next-line @next/next/no-img-element -- static WebP files; no image service on Workers
        <img src={`/photos/${name}-800.webp`} srcSet={`/photos/${name}-800.webp 800w, /photos/${name}-1600.webp 1600w`} sizes={sizes}
        data-photo alt={p.alt} width={1600} height={1067} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : "auto"}
        suppressHydrationWarning
        className={`object-cover ${className}`} />
      )}
      {SHOW_CREDITS && credit && (
        <a href={`${p.page}?utm_source=kimo_travel_agency&utm_medium=referral`} target="_blank" rel="noopener noreferrer"
          className={`absolute ${creditAt} z-10 rounded-full bg-black/35 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur-sm hover:bg-black/55`}>
          <T>{"Photo:"}</T> {p.by} · Unsplash
        </a>
      )}
    </>
  );
}
