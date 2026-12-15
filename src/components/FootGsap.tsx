"use client";
import { useEffect } from "react";

/** Footer entrance: each block rises in turn when the footer scrolls into view.
 *  CSS only (no animation library). Reduced motion keeps the plain footer. */
export function FootGsap() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (document.documentElement.dataset.lite === "1") return;
    if (!("IntersectionObserver" in window)) return;
    const footer = document.querySelector<HTMLElement>("footer.imigongo-light");
    if (!footer) return;
    footer.classList.add("foot-armed");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      footer.classList.add("foot-in");
    }, { rootMargin: "0px 0px -12% 0px" });
    io.observe(footer);
    return () => {
      io.disconnect();
      footer.classList.remove("foot-armed", "foot-in");
    };
  }, []);
  return null;
}
