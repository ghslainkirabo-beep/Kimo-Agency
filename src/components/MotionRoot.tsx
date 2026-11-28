"use client";
import { useEffect } from "react";

/** O: magnetic main buttons — they lean a few pixels toward the cursor and spring back.
 *  Mouse and pen only; off for reduced motion. One listener for the whole page. */
export function MotionRoot() {
  // Y: photos start soft and sharpen into focus the moment they arrive.
  useEffect(() => {
    const done = (img: HTMLImageElement) => img.classList.add("loaded");
    document.querySelectorAll<HTMLImageElement>("img[data-photo]").forEach((i) => { if (i.complete) done(i); });
    const on = (e: Event) => { const t = e.target as HTMLElement; if (t instanceof HTMLImageElement && t.dataset.photo !== undefined) done(t); };
    document.addEventListener("load", on, true); document.addEventListener("error", on, true);
    const mo = new MutationObserver(() => document.querySelectorAll<HTMLImageElement>("img[data-photo]:not(.loaded)").forEach((i) => { if (i.complete) done(i); }));
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    return () => { document.removeEventListener("load", on, true); document.removeEventListener("error", on, true); mo.disconnect(); };
  }, []);

  // V: a soft light follows the pointer across the page headers.
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: PointerEvent) => {
      const sky = (e.target as HTMLElement)?.closest?.(".sky") as HTMLElement | null;
      if (!sky) return;
      const r = sky.getBoundingClientRect();
      sky.style.setProperty("--sx", `${e.clientX - r.left}px`); sky.style.setProperty("--sy", `${e.clientY - r.top}px`); sky.style.setProperty("--so", "1");
    };
    const out = (e: PointerEvent) => { const sky = (e.target as HTMLElement)?.closest?.(".sky") as HTMLElement | null; if (sky && !sky.contains(e.relatedTarget as Node)) sky.style.setProperty("--so", "0"); };
    document.addEventListener("pointermove", move, { passive: true }); document.addEventListener("pointerout", out, { passive: true });
    return () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerout", out); };
  }, []);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let el: HTMLElement | null = null, raf = 0, x = 0, y = 0;
    const paint = () => {
      raf = 0;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = (x - (r.left + r.width / 2)) / (r.width / 2), dy = (y - (r.top + r.height / 2)) / (r.height / 2);
      el.style.setProperty("--mgx", `${(dx * 5).toFixed(2)}px`);
      el.style.setProperty("--mgy", `${(dy * 4).toFixed(2)}px`);
    };
    const reset = (t: HTMLElement) => { t.style.setProperty("--mgx", "0px"); t.style.setProperty("--mgy", "0px"); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const t = (e.target as HTMLElement)?.closest?.(".btn-primary, .btn-gold") as HTMLElement | null;
      if (t !== el) { if (el) reset(el); el = t; }
      x = e.clientX; y = e.clientY;
      if (el && !raf) raf = requestAnimationFrame(paint);
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => { document.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return null;
}

/** R: ask the glass menu to ripple from a point on screen (theme change, language change). */
export function ripple(x?: number) {
  window.dispatchEvent(new CustomEvent("kimo-ripple", { detail: { x } }));
}
