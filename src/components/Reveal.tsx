"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * GSAP everywhere it is good: one soft page entry per route change, and every
 * `.reveal` title/card rises in with GSAP + ScrollTrigger as it scrolls into view.
 * Small taps (buttons, chips) stay on CSS — it is lighter and answers at once.
 * The `.in` class still drives the word-by-word titles and the journey line,
 * and reduced-motion / lite mode get everything at once, with no animation.
 */
export function Reveal() {
  const path = usePathname();
  const firstPath = useRef(true);

  // Soft entry when the page changes (not on first load, not inside the portals,
  // which already move their own rooms).
  useEffect(() => {
    if (firstPath.current) { firstPath.current = false; return; }
    if (!path || path.includes("/portal")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (document.documentElement.dataset.lite === "1") return;
    const main = document.getElementById("main");
    if (!main) return;
    const tween = gsap.fromTo(main, { opacity: 0.82, y: 6 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "opacity,transform" });
    return () => { tween.kill(); gsap.set(main, { clearProps: "opacity,transform" }); };
  }, [path]);

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.in):not([data-gsap-seen])"));
    if (els.length === 0) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.lite === "1";
    if (still || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }

    gsap.registerPlugin(ScrollTrigger);
    const triggers: ScrollTrigger[] = [];
    // Read every position first. Reading and writing in turn makes the browser redo the
    // layout again for each element, which was one of the slow parts of the first view.
    const limit = window.innerHeight * 0.92;
    const near = els.map((el) => el.getBoundingClientRect().top < limit);
    els.forEach((el, i) => {
      el.dataset.gsapSeen = "1";
      const isLine = el.classList.contains("line");
      // Already on screen (top of a fresh page): play at once instead of waiting.
      if (near[i]) {
        el.classList.add("in");
        if (!isLine) {
          gsap.fromTo(el,
            { opacity: 0, y: 18, transition: "none" },
            { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", clearProps: "opacity,transform,transition" });
        }
        return;
      }
      triggers.push(ScrollTrigger.create({
        trigger: el,
        start: "top 92%",
        once: true,
        onEnter: () => {
          el.classList.add("in");
          if (isLine) return;
          gsap.fromTo(el,
            { opacity: 0, y: 18, transition: "none" },
            { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", clearProps: "opacity,transform,transition" });
        },
      }));
    });
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    const t = window.setTimeout(refresh, 1200);
    return () => {
      window.removeEventListener("load", refresh);
      window.clearTimeout(t);
      triggers.forEach((st) => st.kill());
    };
  }, [path]);
  return null;
}
