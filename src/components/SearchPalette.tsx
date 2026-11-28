"use client";
import { lazy, Suspense, useEffect, useState } from "react";

// The search window (and the index of every tour, visa and country) is only downloaded
// the first time someone opens it — not on every page view.
const SearchPanel = lazy(() => import("./SearchPanel").then((m) => ({ default: m.SearchPanel })));

/** Open search; when called from a click, the window grows out of the button that was tapped. */
export const openSearch = (e?: { currentTarget?: EventTarget | null }) => {
  const el = e?.currentTarget as HTMLElement | undefined;
  if (el?.getBoundingClientRect) { const r = el.getBoundingClientRect(); (window as unknown as { kimoOrigin?: [number, number] }).kimoOrigin = [r.left + r.width / 2, r.top + r.height / 2]; }
  window.dispatchEvent(new Event("kimo-search"));
};

/** ⌘K / Ctrl+K, "/" or the magnifier opens search everywhere. */
export function SearchPalette() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (loaded) return;
    const load = () => setLoaded(true);
    const key = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); load(); }
    };
    window.addEventListener("kimo-search", load);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("kimo-search", load); window.removeEventListener("keydown", key); };
  }, [loaded]);
  return loaded ? <Suspense fallback={null}><SearchPanel startOpen /></Suspense> : null;
}
