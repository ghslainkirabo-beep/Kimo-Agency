"use client";
import { useEffect, useState } from "react";
import { T, useT } from "@/i18n/client";
import type { PhotoName } from "@/content/photos";

/** Home hero playlist: Rwanda and the journey, one photo after another with a slow cross-fade.
 *  Pauses while the pointer is over it; "reduce motion" keeps the first photo. */
const slides: { photo: PhotoName; caption: string }[] = [
  { photo: "paris-aerial-sunset", caption: "Paris at sunset, your next stop" },
  { photo: "jet-sky", caption: "Your flight, planned with you" },
  { photo: "rwanda-hills", caption: "Sunrise over the hills near Kigali" },
];

export function HeroPlaylist({ className = "" }: { className?: string }) {
  const tx = useT();
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % slides.length), 5200);
    return () => clearTimeout(t);
  }, [i, hold]);
  return (
    <div className={`hero-playlist ${className}`} onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)} onPointerLeave={() => setHold(false)} role="group" aria-roledescription="slideshow" aria-label={tx("Rwanda and your journey")}>
      {slides.map((s, k) => (
        // eslint-disable-next-line @next/next/no-img-element -- static WebP
        <img key={s.photo} src={`/photos/${s.photo}-800.webp`} srcSet={`/photos/${s.photo}-800.webp 800w, /photos/${s.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 70vw, 100vw"
          alt={k === i ? tx(s.caption) : ""} aria-hidden={k !== i} width={1600} height={1067} decoding="async" fetchPriority={k === 0 ? "high" : "low"} loading={k === 0 ? "eager" : "lazy"}
          className={`hp-slide ${k === i ? "is-on" : ""}`} />
      ))}
      <div className="hp-bar">
        <span className="hp-caption" key={i}><T>{slides[i].caption}</T></span>
        <span className="hp-dots">
          {slides.map((s, k) => (
            <button key={s.photo} type="button" aria-label={`${k + 1} / ${slides.length}`} aria-current={k === i} onClick={() => setI(k)} className={k === i ? "on" : ""} />
          ))}
        </span>
      </div>
    </div>
  );
}
