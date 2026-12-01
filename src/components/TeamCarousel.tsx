"use client";
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/i18n/client";
import { Icon } from "./Icon";

/**
 * Team slideshow: equal cards on a snapping track. Swipe or drag on touch,
 * arrows and dots on any screen, and a calm auto-advance that runs only while
 * the section is on screen and nobody is touching, hovering or focusing it.
 */
export function TeamCarousel({ children, interval = 5000 }: { children: ReactNode; interval?: number }) {
  const tx = useT();
  const track = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const [at, setAt] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hold, setHold] = useState(false);

  const cards = () => Array.from(track.current?.children ?? []) as HTMLElement[];
  const go = useCallback((i: number) => {
    const el = track.current, list = Array.from(el?.children ?? []) as HTMLElement[];
    if (!el || !list.length) return;
    const n = (i + list.length) % list.length;
    el.scrollTo({ left: list[n].offsetLeft - list[0].offsetLeft, behavior: "smooth" });
  }, []);

  // Which card is first in view.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const list = cards(), x = el.scrollLeft + list[0].offsetLeft;
        let best = 0;
        list.forEach((c, k) => { if (Math.abs(c.offsetLeft - x) < Math.abs(list[best].offsetLeft - x)) best = k; });
        // At the far end, the last card counts as current.
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) best = list.length - 1;
        setAt(best);
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { el.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    if (!track.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 });
    io.observe(track.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || hold || items.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      const el = track.current;
      const end = !!el && el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      go(end ? 0 : at + 1);
    }, interval);
    return () => window.clearInterval(t);
  }, [visible, hold, at, interval, go, items.length]);

  return (
    <div className="team-carousel" onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)} onPointerLeave={() => setHold(false)}
      onTouchStart={() => setHold(true)} onTouchEnd={() => window.setTimeout(() => setHold(false), 6000)}
      onFocusCapture={() => setHold(true)} onBlurCapture={() => setHold(false)}>
      <div ref={track} className="team-track" role="group" aria-roledescription="carousel" aria-label={tx("Our team")}>
        {items.map((c, k) => (
          <div key={k} className="team-slide" role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${items.length}`}>{c}</div>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="team-dots" role="tablist" aria-label={tx("Choose a team member")}>
          {items.map((_, k) => (
            <button key={k} type="button" role="tab" aria-selected={k === at} aria-label={`${k + 1} / ${items.length}`} className={k === at ? "on" : ""} onClick={() => go(k)} />
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className="team-arrow" aria-label={tx("Previous")} onClick={() => go(at - 1)}><Icon name="arrow" size={18} className="rotate-180" /></button>
          <button type="button" className="team-arrow" aria-label={tx("Next")} onClick={() => go(at + 1)}><Icon name="arrow" size={18} /></button>
        </div>
      </div>
    </div>
  );
}
