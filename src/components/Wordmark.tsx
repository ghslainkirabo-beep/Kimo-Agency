"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { company } from "@/content/site";

type Pos = "in" | "out" | "below";
const SPRING = "cubic-bezier(.32,1.28,.48,1)"; // a little overshoot, then settle

/**
 * "TRAVEL AGENCY" ⇄ "SAFARIS" every 3 s: the old word lifts away and blurs,
 * the new one rises in sharp, and the width glides to fit. Calm and static for
 * people who ask their device for less motion; paused when the tab is hidden.
 * No vibration — haptics only answer something the person did.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  const words = company.wordmark;
  const [pos, setPos] = useState<Pos[]>(words.map((_, i) => (i === 0 ? "in" : "below")));
  const [active, setActive] = useState(0);
  const [widths, setWidths] = useState<number[]>([]);
  const measure = useRef<(HTMLSpanElement | null)[]>([]);

  useLayoutEffect(() => {
    const read = () => setWidths(measure.current.map((el) => el?.offsetWidth ?? 0));
    read();
    document.fonts?.ready.then(read).catch(() => {});
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let parkTimer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (document.hidden) return;
      setActive((a) => {
        const n = (a + 1) % words.length;
        setPos((p) => p.map((_, i) => (i === n ? "in" : i === a ? "out" : "below")));
        // once the old word has left, park it below (no animation) for its next entrance
        parkTimer = setTimeout(() => setPos((p) => p.map((v, i) => (i === a && v === "out" ? "below" : v))), 700);
        return n;
      });
    };
    const t = setInterval(tick, 3000);
    return () => { clearInterval(t); clearTimeout(parkTimer); };
  }, [words.length]);

  const w = widths[active];
  return (
    <span className={`relative inline-block ${className}`}>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden className="relative block overflow-hidden"
        style={{ width: w || "auto", height: "1.35em", transition: `width .6s ${SPRING}` }}>
        {words.map((word, i) => {
          const p = pos[i];
          return (
            <span key={word} className="absolute left-0 top-0 whitespace-nowrap leading-[1.35em]"
              style={{
                transform: p === "in" ? "translateY(0) scale(1)" : p === "out" ? "translateY(-110%) scale(.96)" : "translateY(110%) scale(.96)",
                opacity: p === "in" ? 1 : 0,
                filter: p === "in" ? "blur(0)" : "blur(5px)",
                transition: p === "below" ? "none" : `transform .62s ${SPRING}, opacity .42s ease, filter .42s ease`,
              }}>
              {word}
            </span>
          );
        })}
      </span>
      {/* hidden copies, only to measure each word's width */}
      <span aria-hidden className="pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap">
        {words.map((word, i) => <span key={word} ref={(el) => { measure.current[i] = el; }} className="absolute left-0 top-0">{word}</span>)}
      </span>
    </span>
  );
}
