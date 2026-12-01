"use client";
import { haptic } from "@/lib/haptics";
import { Link, T, useT } from "@/i18n/client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Photo } from "./Photo";

const slides = [
  { flag: "ca", photo: "toronto" as const, eyebrow: "Study abroad", title: "Your degree in Canada.", text: "School choice, admission, scholarships search and the study permit — one advisor from start to arrival.", cta: "Plan my studies", href: "/plan?for=study&to=ca", more: "/study", art: ["#D9C9B2", "#639CC5"] as [string, string] },
  { flag: "de", photo: "frankfurt" as const, eyebrow: "Work abroad", title: "A checked job in Europe.", text: "Work visas for Germany, Poland and Malta — the employer and contract confirmed before you go.", cta: "Plan my move", href: "/plan?for=work&to=de", more: "/work", art: ["#639CC5", "#03203D"] as [string, string] },
  { flag: "fr", photo: "paris" as const, eyebrow: "Visit visa", title: "See Europe, the right way.", text: "Schengen visas with a complete file: the right documents, forms and an embassy appointment.", cta: "Find my visa", href: "/visas?to=fr#finder", more: "/visas", art: ["#D9C9B2", "#C96F4F"] as [string, string] },
  { flag: "rw", photo: "gorillas-volcanoes" as const, eyebrow: "Rwanda", title: "An hour with the gorillas.", text: "Volcanoes National Park, golden monkeys and the Virunga views — three unhurried days.", cta: "See the trip", href: "/tours/gorillas-golden-monkeys-3-days", more: "/tours", art: ["#2F6A96", "#1E241F"] as [string, string] },
  { flag: "ke", photo: "masai-mara" as const, eyebrow: "East Africa", title: "The Mara, in migration season.", text: "Lions, cheetahs and the herds crossing the Mara River — four days from Nairobi.", cta: "See the trip", href: "/tours/masai-mara-safari-4-days", more: "/tours", art: ["#C96F4F", "#2E3A2F"] as [string, string] },
];
const DURATION = 6000;

/** Featured journeys: story-style progress, swipe, keyboard, pauses when touched or hidden. */
export function FeaturedSlider() {
  const tx = useT();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const [tick, setTick] = useState(0); // restarts the progress bar
  const touch = useRef<number | null>(null);
  const [dx, setDx] = useState(0);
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
    <section aria-roledescription="carousel" aria-label={tx("Featured journeys")} className="mx-auto max-w-6xl px-5 pt-16"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1, true, -1); }}>
      <div className="reveal relative overflow-hidden rounded-[36px] bg-night text-white shadow-[var(--shadow)] transition-[background-color] duration-700 dark:border dark:border-line"
        style={{ backgroundColor: ["rw", "ke"].includes(s.flag) ? "var(--night)" : "#03203D" }} /* abroad in Egyptian Blue, Rwanda & East Africa in earth */
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; setPaused(true); }}
        onTouchMove={(e) => { if (touch.current !== null) setDx(e.touches[0].clientX - touch.current); }}
        onTouchEnd={(e) => { const d = (touch.current ?? 0) - e.changedTouches[0].clientX; if (Math.abs(d) > 40) go(i + (d > 0 ? 1 : -1), true, d > 0 ? 1 : -1); touch.current = null; setDx(0); setPaused(false); }}>
        {/* progress, like stories */}
        <div className="absolute left-7 right-7 top-[15.25rem] z-20 flex gap-1.5 sm:left-12 sm:right-12 md:right-[calc(48.8%+3rem)] md:top-8" aria-hidden>
          {slides.map((_, k) => (
            <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
              <span key={k === i ? `a${tick}` : `b${k}`} className="block h-full origin-left rounded-full bg-white"
                style={{ transform: k < i ? "scaleX(1)" : "scaleX(0)", animation: k === i && !still ? `grow ${DURATION}ms linear forwards` : undefined, animationPlayState: paused ? "paused" : "running" }} />
            </span>
          ))}
        </div>
        <div key={i} className={`grid md:grid-cols-[1.05fr_1fr] ${still ? "" : dir > 0 ? "slide-enter-r" : "slide-enter-l"}`} style={{ translate: `${dx * 0.55}px 0`, transition: dx ? "none" : "translate .55s cubic-bezier(.2,1.4,.4,1)" }} aria-live="polite" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
          <div className="relative h-56 overflow-hidden md:order-2 md:h-auto md:min-h-[380px]">
            <Photo name={s.photo} credit sizes="(min-width: 768px) 50vw, 100vw" className={`absolute inset-0 size-full ${still ? "" : "kenburns"}`} />
            <span className="absolute bottom-5 right-5 overflow-hidden rounded-lg shadow-[0_4px_14px_rgba(0,0,0,.25)] ring-2 ring-white/70"><span className={`fi fi-${s.flag} block !h-9 !w-12`} /></span>
          </div>
          <div className="relative flex flex-col justify-center gap-4 p-7 pt-12 sm:p-12 md:pb-24" style={{ animation: still ? undefined : "rise .6s cubic-bezier(.2,.8,.2,1) both" }}>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--sand)]"><T>{s.eyebrow}</T></p>
            <h2 className="text-balance text-3xl font-semibold tracking-[-0.03em] sm:text-5xl"><T>{s.title}</T></h2>
            <p className="max-w-md text-white/75"><T>{s.text}</T></p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href={s.href} className="btn btn-gold"><T>{s.cta}</T> <Icon name="arrow" size={18} /></Link>
              <Link href={s.more} className="btn bg-white/12 text-white hover:bg-white/20">{tx("More on {topic}", { topic: tx(s.eyebrow) })}</Link>
            </div>
          </div>
        </div>
        <div className="absolute bottom-8 left-12 z-20 hidden gap-2 md:flex">
          <button onClick={() => go(i - 1)} aria-label={tx("Previous")} className="grid size-10 place-items-center rounded-full bg-white/12 transition hover:bg-white/20 active:scale-90"><Icon name="arrow" size={18} className="rotate-180" /></button>
          <button onClick={() => go(i + 1)} aria-label={tx("Next")} className="grid size-10 place-items-center rounded-full bg-white/12 transition hover:bg-white/20 active:scale-90"><Icon name="arrow" size={18} /></button>
        </div>
      </div>
    </section>
  );
}
