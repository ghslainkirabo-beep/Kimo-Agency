"use client";
import { useEffect, useRef, useState } from "react";
import type { PhotoName } from "@/content/photos";
import { Photo } from "./Photo";

/**
 * A small cross-fading photo slideshow for cards.
 * Plays only while on screen (never in the background), speeds up on hover,
 * and stays on the first photo for people who prefer reduced motion.
 * Indicators are decorative so it can sit inside a link card.
 */
export function PhotoSlides({ names, sizes, className = "", interval = 4200, offset = 0 }: {
  names: PhotoName[]; sizes: string; className?: string; interval?: number; offset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const many = names.length > 1;

  useEffect(() => {
    if (!many || !ref.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [many]);

  useEffect(() => {
    if (!many || !visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = hover ? 1700 : interval;
    let t = window.setTimeout(function tick() {
      if (!document.hidden) setI((n) => (n + 1) % names.length);
      t = window.setTimeout(tick, wait);
    }, hover ? 600 : wait + offset);
    return () => window.clearTimeout(t);
  }, [many, visible, hover, interval, offset, names.length]);

  return (
    <div ref={ref} className={`ps ${className}`} onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)} onPointerLeave={() => setHover(false)}>
      {names.map((n, k) => (
        <div key={n} className={`ps-slide${k === i ? " is-on" : ""}`} aria-hidden={k !== i}>
          <Photo name={n} sizes={sizes} className="size-full" />
        </div>
      ))}
      {many && (
        <span className="ps-dots" aria-hidden>
          {names.map((n, k) => <span key={n} className={k === i ? "on" : ""} />)}
        </span>
      )}
    </div>
  );
}
