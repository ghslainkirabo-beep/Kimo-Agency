"use client";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { haptic } from "@/lib/haptics";
import { ripple } from "./MotionRoot";

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  const flip = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next = !dark;
    const apply = () => {
      setDark(next);
      document.documentElement.dataset.theme = next ? "dark" : "light";
      try { localStorage.setItem("kimo-theme", next ? "dark" : "light"); } catch {}
    };
    haptic("tick");
    const at = e.currentTarget.getBoundingClientRect();
    setTimeout(() => ripple(at.left + at.width / 2), 120);
    const root = document.documentElement;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    // The new theme spreads as a circle from the switch that was tapped.
    const r = e.currentTarget.getBoundingClientRect();
    root.style.setProperty("--vx", `${r.left + r.width / 2}px`);
    root.style.setProperty("--vy", `${r.top + r.height / 2}px`);
    root.dataset.vt = "theme";
    doc.startViewTransition(() => flushSync(apply)).finished.finally(() => delete root.dataset.vt);
  };
  return (
    <button onClick={flip} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-[color-mix(in_oklch,var(--ink)_8%,transparent)]">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        {dark ? (
          <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        )}
      </svg>
    </button>
  );
}
