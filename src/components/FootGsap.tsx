"use client";
import { useEffect } from "react";
import { loadGsap } from "@/lib/gsap";

/** Footer entrance: each block rises in turn when the footer scrolls into view.
 *  One small GSAP move, no loop. Reduced motion keeps the plain footer. */
export function FootGsap() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const footer = document.querySelector("footer.imigongo-light");
    if (!footer) return;
    let ctx: { revert: () => void } | undefined;
    let dead = false;
    // A plain observer instead of ScrollTrigger: no position reads, no global refresh.
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      loadGsap().then(({ gsap }) => {
        if (dead) return;
        ctx = gsap.context(() => {
          gsap.fromTo(
            footer.querySelectorAll(":scope > div > div > *"),
            { opacity: 0, y: 26 },
            { opacity: 1, y: 0, duration: 0.7, stagger: 0.09, ease: "power3.out", clearProps: "transform,opacity" }
          );
          gsap.fromTo(
            footer.querySelectorAll(":scope > div > div:last-child > *"),
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.55, stagger: 0.07, ease: "power3.out", clearProps: "transform,opacity" }
          );
        });
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    io.observe(footer);
    return () => { dead = true; io.disconnect(); ctx?.revert(); };
  }, []);
  return null;
}
