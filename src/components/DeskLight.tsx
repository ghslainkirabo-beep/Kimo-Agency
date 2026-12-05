"use client";
import { useEffect } from "react";

// Computers only: a soft Stone Blue light follows the pointer across cards — the rim catches it like glass.
// Nothing moves or floats; only light changes. Off for touch, small screens and reduced motion.
const SEL = ".card, .fcard, .glass-card";

export function DeskLight() {
  useEffect(() => {
    const mq = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    if (!mq.matches) return;
    let lit: HTMLElement | null = null, raf = 0, ev: PointerEvent | null = null;
    const paint = () => {
      raf = 0;
      if (!ev) return;
      const el = (ev.target as Element | null)?.closest?.(SEL) as HTMLElement | null;
      if (lit && lit !== el) lit.removeAttribute("data-lit");
      lit = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${ev.clientX - r.left}px`);
      el.style.setProperty("--my", `${ev.clientY - r.top}px`);
      el.setAttribute("data-lit", "");
    };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; ev = e; if (!raf) raf = requestAnimationFrame(paint); };
    const leave = () => { lit?.removeAttribute("data-lit"); lit = null; };
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    addEventListener("blur", leave);
    return () => { removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); removeEventListener("blur", leave); cancelAnimationFrame(raf); leave(); };
  }, []);
  return null;
}
