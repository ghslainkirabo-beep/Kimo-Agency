"use client";
import { useEffect } from "react";

/** One pointer listener for every [data-tilt] card: tilt toward the pointer with a soft moving light.
 *  Mouse and pen only (phones get the press-sink from CSS). Off for reduced motion. */
export function TiltRoot() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let el: HTMLElement | null = null, raf = 0, x = 0, y = 0;
    const paint = () => {
      raf = 0;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (x - r.left) / r.width, py = (y - r.top) / r.height;
      el.style.setProperty("--ry", `${(px - 0.5) * 7}deg`);
      el.style.setProperty("--rx", `${(0.5 - py) * 6}deg`);
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      el.style.setProperty("--glow", "1");
    };
    const reset = (t: HTMLElement) => { ["--rx", "--ry"].forEach((v) => t.style.setProperty(v, "0deg")); t.style.setProperty("--glow", "0"); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const t = (e.target as HTMLElement)?.closest?.("[data-tilt]") as HTMLElement | null;
      if (t !== el) { if (el) reset(el); el = t; }
      x = e.clientX; y = e.clientY;
      if (el && !raf) raf = requestAnimationFrame(paint);
    };
    const leave = () => { if (el) reset(el); el = null; };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); };
  }, []);
  return null;
}
