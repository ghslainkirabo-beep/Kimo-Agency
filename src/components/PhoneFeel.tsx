"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { haptic } from "@/lib/haptics";

// Phones only (2 Dec 2026): a light tick each time a swipe row settles on a new card,
// like the wheel of an iPhone picker. Android/Huawei feel it; iPhone Safari ignores vibration
// outside taps, so there it stays silent. Nothing runs on computers or with reduced motion.
export function PhoneFeel() {
  const path = usePathname();
  useEffect(() => {
    if (!matchMedia("(max-width: 1023px) and (pointer: coarse)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const last = new WeakMap<Element, number>();
    const onEnd = (e: Event) => {
      const el = e.target as HTMLElement;
      if (!(el instanceof HTMLElement) || el.scrollWidth <= el.clientWidth + 4) return;
      const kid = el.firstElementChild as HTMLElement | null;
      const step = kid ? kid.offsetWidth + 12 : el.clientWidth;
      const i = Math.round(el.scrollLeft / step);
      if (last.get(el) !== i) { last.set(el, i); haptic("tick"); }
    };
    document.addEventListener("scrollend", onEnd, true);
    return () => document.removeEventListener("scrollend", onEnd, true);
  }, [path]);
  return null;
}
