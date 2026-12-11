"use client";
import { useEffect, useRef } from "react";
import { T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** "How it works" — one card slides sideways into the next as you scroll down the page.
 *  Mobile: the card pins and moves left; the page scrolls, the steps slide.
 *  Desktop: the four step cards sit in a row and slide in turn, with a counting line.
 *  It never eats the whole page: the pin is only as long as the slide.
 *  Reduced motion: a plain four-column grid, no script. */
const steps = [
  { icon: "chat", t: "Tell us your plan", d: "Four short questions, or a WhatsApp message. Takes two minutes." },
  { icon: "doc", t: "Get a written price", d: "An advisor checks your case and sends the steps, the documents and the full price." },
  { icon: "shield", t: "We do the paperwork", d: "Forms, appointments and checks with the employer or school, together with you." },
  { icon: "plane", t: "You travel", d: "Ticket, arrival and the first days, with your advisor still a message away." },
];

export function StepsRail() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      const track = gsap.utils.toArray<HTMLElement>("[data-steps-track]", el)[0];
      const cards = gsap.utils.toArray<HTMLElement>("[data-step]", el);
      const line = gsap.utils.toArray<HTMLElement>("[data-steps-line] i", el)[0];
      const setActive = (idx: number) => cards.forEach((c, i) => c.toggleAttribute("data-on", i === idx));

      const slide = () => {
        const w = track.scrollWidth - track.clientWidth;
        if (w <= 0) return null;
        return gsap.to(track, {
          x: -w, ease: "none",
          scrollTrigger: { trigger: el, start: "top 18%", end: "+=" + w, scrub: .6, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
            onUpdate: (self) => {
              const idx = Math.min(3, Math.floor(self.progress * 4));
              setActive(idx);
              if (line) line.style.transform = `scaleX(${self.progress})`;
            } },
        });
      };
      slide();
      // Desktop wide screens: keep the same slide; the track is wide enough to move.
      return () => {};
    }, el);
    return () => { ctx.revert(); mm.revert(); };
  }, []);

  return (
    <div ref={root} className="steps">
      <div data-steps-track className="steps-track">
        {steps.map((s, i) => (
          <article key={s.t} data-step data-on={i === 0 || undefined} className="step-card">
            <div className="step-top">
              <span className="step-icon"><Icon name={s.icon} size={22} /></span>
              <span className="step-num tnum">0{i + 1}</span>
            </div>
            <h3 className="step-t"><T>{s.t}</T></h3>
            <p className="step-d"><T>{s.d}</T></p>
          </article>
        ))}
      </div>
      <div className="steps-line" aria-hidden="true" data-steps-line><i /></div>
    </div>
  );
}
