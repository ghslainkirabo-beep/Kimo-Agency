"use client";
import { useT } from "@/i18n/client";
import { haptic } from "@/lib/haptics";
import { useEffect, useState } from "react";

/** Back to top: appears after you have scrolled well down a long page; a ring shows how far you've read. */
export function BackToTop() {
  const tx = useT();
  const [on, setOn] = useState(false);
  const [p, setP] = useState(0);
  useEffect(() => {
    const f = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setOn(scrollY > innerHeight * 1.5 && max > innerHeight * 2);
      setP(max > 0 ? scrollY / max : 0);
    };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, []);
  const go = () => { haptic("tick"); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (
    <button type="button" onClick={go} aria-label={tx("Back to top")} tabIndex={on ? 0 : -1} aria-hidden={!on}
      className={`glass spec print:hidden fixed bottom-24 left-4 z-40 hidden size-12 lg:grid place-items-center rounded-full text-ink transition-all duration-500 ease-[cubic-bezier(.2,1.4,.4,1)] active:scale-90 lg:bottom-6 lg:left-6 ${on ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}>
      <svg width="48" height="48" viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r="21" fill="none" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
      </svg>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></svg>
    </button>
  );
}
