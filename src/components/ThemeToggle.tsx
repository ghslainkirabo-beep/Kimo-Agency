"use client";
import { useEffect, useId, useState } from "react";
import { flushSync } from "react-dom";
import { haptic } from "@/lib/haptics";
import { ripple } from "./MotionRoot";

// Light / dark (2 Dec 2026). Light = the cream page with the blue lens sky; dark = the night look.
// The icon morphs: the sun's rays fold in while a shadow slides across to make the moon, and back.
// The new look spreads from the switch as a soft-edged circle.
export function ThemeToggle() {
  // each toggle needs its own mask id (the phone menu has a second toggle)
  const cut = `moon-cut-${useId().replace(/:/g, "")}`;
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  const flip = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !dark;
    const root = document.documentElement;
    const apply = () => {
      setDark(next);
      root.setAttribute("data-theme", next ? "dark" : "light");
      root.removeAttribute("data-look");
      try { localStorage.setItem("kimo-theme", next ? "dark" : "light"); localStorage.removeItem("kimo-look"); } catch {}
    };
    haptic("tick");
    const at = e.currentTarget.getBoundingClientRect();
    setTimeout(() => ripple(at.left + at.width / 2), 120);
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    root.style.setProperty("--vx", `${at.left + at.width / 2}px`);
    root.style.setProperty("--vy", `${at.top + at.height / 2}px`);
    root.setAttribute("data-vt", "theme");
    doc.startViewTransition(() => flushSync(apply)).finished.finally(() => root.removeAttribute("data-vt"));
  };
  return (
    <button onClick={flip} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={!!dark} data-dark={dark || undefined}
      className="theme-sw grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-[color-mix(in_oklch,var(--ink)_8%,transparent)]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        <mask id={cut}><rect width="24" height="24" fill="#fff" /><circle className="ts-cut" cx="24" cy="2" r="7" fill="#000" /></mask>
        <circle className="ts-core" cx="12" cy="12" r="4.4" fill="currentColor" stroke="none" mask={`url(#${cut})`} />
        <g className="ts-rays"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></g>
      </svg>
    </button>
  );
}
