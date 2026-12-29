"use client";
import { useEffect, useState } from "react";

export type SlideSet = "home" | "jobs" | "abroad" | "visa" | "travel";

/** Hero background: four photos, each new one arriving in six stripes. "Reduce motion" keeps the first. */
export function HeroSlides({ set }: { set: SlideSet }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setN((v) => v + 1), 5000);
    return () => clearInterval(t);
  }, []);
  const src = (k: number) => `/photos/hx-${set}-${(k % 4) + 1}.webp`;
  return (
    <div aria-hidden className="hx-slides">
      {/* eslint-disable-next-line @next/next/no-img-element -- static WebP, decorative */}
      <img src={src(n === 0 ? 0 : n - 1)} alt="" />
      {n > 0 && (
        <div key={n} className="hx-stripes">
          {[0, 1, 2, 3, 4, 5].map((c) => <span key={c} style={{ animationDelay: `${c * 55}ms` }}><img src={src(n)} alt="" style={{ left: `${-c * 100}%` }} /></span>)}
        </div>
      )}
    </div>
  );
}
