"use client";
import { useEffect, useRef } from "react";
import { haptic } from "./haptics";

/** P: drag a sheet down with a finger to close it (phones). The sheet follows the finger,
 *  springs back if let go early, and slides away once pulled far or flicked fast.
 *  Only starts when the sheet's list is already scrolled to the top. */
export function useSwipeClose<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  // Keep the newest close handler in the ref, but only outside of render.
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let y0 = 0, t0 = 0, dy = 0, on = false, dragging = false;
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const s = (e.target as HTMLElement).closest<HTMLElement>("[data-scroll]");
      if (s && s.scrollTop > 0) return;
      on = true; dragging = false; dy = 0; y0 = e.touches[0].clientY; t0 = performance.now();
    };
    const move = (e: TouchEvent) => {
      if (!on) return;
      dy = e.touches[0].clientY - y0;
      if (dy <= 0) { if (dragging) { el.style.translate = "0 0"; } return; }
      if (dy > 6) dragging = true;
      if (!dragging) return;
      e.preventDefault();
      el.style.transition = "none";
      el.style.translate = `0 ${dy}px`;
      el.style.scale = String(1 - Math.min(dy / 3000, 0.04));
      el.style.opacity = String(1 - Math.min(dy / 600, 0.35));
    };
    const end = () => {
      if (!on) return;
      on = false;
      if (!dragging) return;
      const v = dy / Math.max(1, performance.now() - t0);
      if (dy > 120 || (v > 0.5 && dy > 40)) {
        haptic("tap");
        el.style.transition = "translate .26s cubic-bezier(.4,0,1,1), opacity .26s";
        el.style.translate = `0 ${innerHeight}px`;
        el.style.opacity = "0";
        setTimeout(() => close.current(), 230);
      } else {
        el.style.transition = "translate .5s cubic-bezier(.2,1.5,.4,1), scale .5s cubic-bezier(.2,1.5,.4,1), opacity .3s";
        el.style.translate = "0 0"; el.style.scale = "1"; el.style.opacity = "1";
      }
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", end); };
  }, []);
  return ref;
}
