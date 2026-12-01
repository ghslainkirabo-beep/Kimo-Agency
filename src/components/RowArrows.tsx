"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/client";
import { Icon } from "./Icon";

/**
 * Previous / Next buttons sitting on a sideways swipe row (left and right edges, centred), shown only
 * when the row overflows; each fades away at its end. Moves one card at a time. Put it right after the row.
 */
export function RowArrows({ className = "" }: { className?: string }) {
  const tx = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [st, setSt] = useState({ show: false, start: true, end: false, top: 0, left: 0, width: 0 });
  const row = () => ref.current?.previousElementSibling as HTMLElement | null;

  useEffect(() => {
    const el = row();
    if (!el) return;
    const f = () => {
      const max = el.scrollWidth - el.clientWidth;
      // Sit on the row itself, over the photos (upper third), inside the row's own left/right edges.
      setSt({ show: max > 8 && getComputedStyle(el).overflowX !== "visible", start: el.scrollLeft < 6, end: el.scrollLeft > max - 6,
        top: el.offsetTop + Math.min(el.offsetHeight * 0.3, 130), left: el.offsetLeft, width: el.offsetWidth });
    };
    f();
    el.addEventListener("scroll", f, { passive: true });
    const ro = new ResizeObserver(f); ro.observe(el);
    return () => { el.removeEventListener("scroll", f); ro.disconnect(); };
  }, []);

  const go = (dir: 1 | -1) => {
    const el = row();
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const step = card ? card.getBoundingClientRect().width + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div ref={ref} className={`row-arrows ${st.show ? "" : "hidden"} ${className}`} style={{ top: st.top, left: st.left, width: st.width }}>
      <button type="button" className={`row-arrow ${st.start ? "is-off" : ""}`} data-haptic="tick" aria-label={tx("Previous")} disabled={st.start} onClick={() => go(-1)}><Icon name="arrow" size={18} className="rotate-180" /></button>
      <button type="button" className={`row-arrow ${st.end ? "is-off" : ""}`} data-haptic="tick" aria-label={tx("Next")} disabled={st.end} onClick={() => go(1)}><Icon name="arrow" size={18} /></button>
    </div>
  );
}
