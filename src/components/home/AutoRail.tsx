"use client";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/i18n/client";
import { haptic } from "@/lib/haptics";

/** A row of slides that moves by itself (hice.ai style: a thin line fills while each slide shows).
 *  Stops while a finger or the mouse is on it, when it is off screen, and for reduced motion. Swipe works anytime. */
export function AutoRail({ children, every = 5200, label }: { children: ReactNode; every?: number; label: string }) {
  const tx = useT();
  const track = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(false);
  const calm = useRef(false);

  const go = (n: number, tap = true) => {
    const el = track.current; if (!el) return;
    const kid = el.children[n] as HTMLElement | undefined; if (!kid) return;
    el.scrollTo({ left: kid.offsetLeft, behavior: calm.current ? "auto" : "smooth" });
    setI(n); if (tap) haptic("tick");
  };
  useEffect(() => { calm.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);
  useEffect(() => {
    const el = track.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el); return () => io.disconnect();
  }, []);
  // follow the slide the visitor scrolled to
  useEffect(() => {
    const el = track.current; if (!el) return;
    let t = 0;
    const on = () => { clearTimeout(t); t = window.setTimeout(() => {
      const kids = Array.from(el.children) as HTMLElement[];
      const x = el.scrollLeft + 8;
      let n = 0; kids.forEach((k, idx) => { if (k.offsetLeft <= x) n = idx; });
      setI(n);
    }, 90); };
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, []);
  // move on by itself
  useEffect(() => {
    if (hold || !seen || calm.current || items.length < 2) return;
    const id = setTimeout(() => go((i + 1) % items.length, false), every);
    return () => clearTimeout(id);
  });


  return (
    <div className="ar" onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)} onPointerLeave={() => setHold(false)}
      onTouchStart={() => setHold(true)} onTouchEnd={() => setTimeout(() => setHold(false), 2500)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div ref={track} className="ar-track" role="region" aria-roledescription="carousel" aria-label={tx(label)} tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(Math.min(i + 1, items.length - 1)); if (e.key === "ArrowLeft") go(Math.max(i - 1, 0)); }}>
        {items.map((c, n) => <div key={n} className="ar-item" aria-roledescription="slide" aria-label={`${n + 1} / ${items.length}`}>{c}</div>)}
      </div>
      {items.length > 1 && (
        <div className="ar-bars" role="tablist" aria-label={tx(label)}>
          {items.map((_, n) => (
            <button key={n} type="button" role="tab" aria-selected={n === i} aria-label={`${n + 1}`} onClick={() => go(n)} className="ar-bar">
              <i style={{ ["--d" as string]: `${every}ms` }} data-run={(n === i && !hold && seen) || undefined} data-done={n < i || undefined} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
