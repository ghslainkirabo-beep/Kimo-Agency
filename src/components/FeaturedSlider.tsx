"use client";
import { haptic } from "@/lib/haptics";
import { Link, T, useT } from "@/i18n/client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Photo } from "./Photo";

const slides = [
  { flag: "ca", photo: "toronto" as const, eyebrow: "Study abroad", title: "Your degree in Canada.", text: "School choice, admission, scholarships search and the study permit — one advisor from start to arrival.", cta: "Plan my studies", href: "/plan?for=study&to=ca", more: "/study" },
  { flag: "de", photo: "frankfurt" as const, eyebrow: "Work abroad", title: "A checked job in Europe.", text: "Work visas for Germany, Poland and Malta — the employer and contract confirmed before you go.", cta: "Plan my move", href: "/plan?for=work&to=de", more: "/work" },
  { flag: "fr", photo: "paris" as const, eyebrow: "Visit visa", title: "See Europe, the right way.", text: "Schengen visas with a complete file: the right documents, forms and an embassy appointment.", cta: "Find my visa", href: "/visas?to=fr#finder", more: "/visas" },
  { flag: "rw", photo: "gorillas-volcanoes" as const, eyebrow: "Rwanda", title: "An hour with the gorillas.", text: "Volcanoes National Park, golden monkeys and the Virunga views — three unhurried days.", cta: "See the trip", href: "/tours/gorillas-golden-monkeys-3-days", more: "/tours" },
  { flag: "ke", photo: "masai-mara" as const, eyebrow: "East Africa", title: "The Mara, in migration season.", text: "Lions, cheetahs and the herds crossing the Mara River — four days from Nairobi.", cta: "See the trip", href: "/tours/masai-mara-safari-4-days", more: "/tours" },
];
const DURATION = 6000;

/** Featured journeys: story-style progress, swipe, keyboard, pauses when touched or hidden.
 *  9 Dec 2026 (the boss): this card now wears the same split design as the jobs card — segments,
 *  eyebrow, title, text, two pills, round arrows, photo on the right (on top for phones). */
export function FeaturedSlider() {
  const tx = useT();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const [tick, setTick] = useState(0); // restarts the progress bar
  const touch = useRef<number | null>(null);
  const split = useRef<HTMLDivElement>(null);
  const [dir, setDir] = useState<1 | -1>(1);

  const go = useCallback((n: number, felt = true, d: 1 | -1 = 1) => {
    setDir(d);
    setI((n + slides.length) % slides.length);
    setTick((t) => t + 1);
    if (felt) haptic("tick");
  }, []);

  useEffect(() => setStill(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (paused || still) return;
    const t = setTimeout(() => { if (!document.hidden) go(i + 1, false); else setTick((x) => x + 1); }, DURATION);
    return () => clearTimeout(t);
  }, [i, paused, still, tick, go]);

  const s = slides[i];
  return (
    <section aria-roledescription="carousel" aria-label={tx("Featured journeys")} className="mx-auto max-w-6xl px-5"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1, true, -1); }}>
      {/* The finger writes the card's style directly. With React state the whole card re-rendered on every
          finger move, which made the swipe feel heavy. */}
      <div className="kc-panel kc-panel-feat reveal" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPaused(true); if (split.current) split.current.style.transition = "none"; }}
        onTouchMove={(e) => { if (touch.current !== null && split.current) split.current.style.translate = `${(e.touches[0].clientX - touch.current) * 0.5}px 0`; }}
        onTouchEnd={(e) => {
          const d = (touch.current ?? 0) - e.changedTouches[0].clientX;
          touch.current = null; setPaused(false);
          if (split.current) { split.current.style.transition = "translate .55s cubic-bezier(.2,1.4,.4,1)"; split.current.style.translate = "0px 0px"; }
          if (Math.abs(d) > 40) go(i + (d > 0 ? 1 : -1), true, d > 0 ? 1 : -1);
        }}>
        <div key={i} ref={split} className={`kcf-split ${still ? "" : dir > 0 ? "slide-enter-r" : "slide-enter-l"}`}>
          <div className="kcf-body">
            <div className="kcf-segs" aria-hidden>
              {slides.map((_, k) => (
                <span key={k} className="kcf-seg" aria-current={k === i || undefined}>
                  <i key={k === i ? `a${tick}` : `b${k}`}
                    style={k < i ? { transform: "scaleX(1)" } : k === i && !still ? { animation: `grow ${DURATION}ms linear forwards`, animationPlayState: paused ? "paused" : "running" } : undefined} />
                </span>
              ))}
            </div>
            <p className="kcf-eyebrow"><T>{s.eyebrow}</T></p>
            <h2 className="kcf-title"><T>{s.title}</T></h2>
            <p className="kcf-intro"><T>{s.text}</T></p>
            <div className="kcf-actions">
              <Link href={s.href} className="kcf-btn kcf-btn-main"><T>{s.cta}</T><Icon name="arrow" size={16} /></Link>
              <Link href={s.more} className="kcf-btn kcf-btn-ghost">{tx("More on {topic}", { topic: tx(s.eyebrow) })}</Link>
            </div>
            <div className="kcf-arrows">
              <button type="button" onClick={() => go(i - 1, true, -1)} aria-label={tx("Previous")} className="kcf-arrow"><Icon name="arrow" size={17} className="rotate-180" /></button>
              <button type="button" onClick={() => go(i + 1)} aria-label={tx("Next")} className="kcf-arrow"><Icon name="arrow" size={17} /></button>
            </div>
          </div>
          <div className="kcf-photo">
            <Photo name={s.photo} sizes="(min-width: 900px) 46vw, 100vw" className={still ? "" : "kenburns"} />
            <span className="kcf-flag"><span className={`fi fi-${s.flag}`} /></span>
          </div>
        </div>
      </div>
    </section>
  );
}
