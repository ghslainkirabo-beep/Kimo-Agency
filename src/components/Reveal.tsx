"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Reveal on scroll: one IntersectionObserver adds `.in` to every `.reveal` block.
 * CSS does the rise (see globals.css). No animation library is loaded.
 * On a route change the main block does one soft native fade (Web Animations API).
 * Reduced motion and lite mode get everything at once, with no animation.
 */
export function Reveal() {
  const path = usePathname();
  const firstPath = useRef(true);

  // Soft entry when the page changes (not on first load, not inside the portals).
  useEffect(() => {
    if (firstPath.current) { firstPath.current = false; return; }
    if (!path || path.includes("/portal")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (document.documentElement.dataset.lite === "1") return;
    const main = document.getElementById("main");
    if (!main || typeof main.animate !== "function") return;
    const anim = main.animate(
      [{ opacity: 0.82, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
      { duration: 220, easing: "cubic-bezier(.2,.7,.2,1)" },
    );
    return () => { anim.cancel(); };
  }, [path]);

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.in):not([data-reveal-seen])"));
    if (els.length === 0) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.lite === "1";
    if (still || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        e.target.classList.add("in");
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { el.dataset.revealSeen = "1"; io.observe(el); });
    return () => { io.disconnect(); };
  }, [path]);
  return null;
}
