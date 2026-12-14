"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { loadGsap } from "@/lib/gsap";

/**
 * GSAP everywhere it is good: one soft page entry per route change, and every
 * `.reveal` title/card rises in with GSAP as it scrolls into view.
 * Small taps (buttons, chips) stay on CSS — it is lighter and answers at once.
 * The `.in` class still drives the word-by-word titles and the journey line,
 * and reduced-motion / lite mode get everything at once, with no animation.
 *
 * 14 Dec 2026: no ScrollTrigger and no GSAP in the first bundle. One IntersectionObserver
 * watches the cards (it reads no positions), and GSAP arrives in its own file.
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
    let tween: { kill: () => void } | undefined;
    let dead = false;
    loadGsap().then(({ gsap }) => {
      if (dead) return;
      const main = document.getElementById("main");
      if (!main) return;
      tween = gsap.fromTo(main, { opacity: 0.82, y: 6 }, { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "opacity,transform" });
    });
    return () => { dead = true; tween?.kill(); };
  }, [path]);

  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.in):not([data-gsap-seen])"));
    if (els.length === 0) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.lite === "1";
    if (still || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }

    const tweens: { kill: () => void }[] = [];
    let dead = false;
    const show = (el: HTMLElement) => {
      el.classList.add("in");
      if (el.classList.contains("line")) return;
      loadGsap().then(({ gsap }) => {
        if (dead) return;
        tweens.push(gsap.fromTo(el,
          { opacity: 0, y: 18, transition: "none" },
          { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", clearProps: "opacity,transform,transition" }));
      });
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        show(e.target as HTMLElement);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => { el.dataset.gsapSeen = "1"; io.observe(el); });
    return () => {
      dead = true;
      io.disconnect();
      tweens.forEach((t) => t.kill());
    };
  }, [path]);
  return null;
}
