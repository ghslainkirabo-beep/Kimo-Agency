"use client";
import { useEffect } from "react";

/** O: magnetic main buttons — they lean a few pixels toward the cursor and spring back.
 *  Mouse and pen only; off for reduced motion. One listener for the whole page. */
export function MotionRoot() {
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
