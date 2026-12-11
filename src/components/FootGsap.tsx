"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Footer entrance: each block rises in turn when the footer scrolls into view.
 *  One small GSAP move, no loop. Reduced motion keeps the plain footer. */
export function FootGsap() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const footer = document.querySelector("footer.imigongo-light");
    if (!footer) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        footer.querySelectorAll(":scope > div > div > *"),
        { opacity: 0, y: 26 },
        {
          opacity: 1, y: 0, duration: 0.7, stagger: 0.09, ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: footer, start: "top 88%", once: true },
        }
      );
      gsap.fromTo(
        footer.querySelectorAll(":scope > div > div:last-child > *"),
        { opacity: 0, y: 14 },
        {
          opacity: 1, y: 0, duration: 0.55, stagger: 0.07, ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: footer, start: "top 92%", once: true },
        }
      );
    });
    return () => ctx.revert();
  }, []);
  return null;
}
