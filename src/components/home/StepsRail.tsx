"use client";
import { useEffect, useRef } from "react";
import { T } from "@/i18n/client";
import { Icon } from "@/components/Icon";

/** "How it works" — one card slides sideways into the next as you scroll down the page.
 *  Mobile: the card pins and moves left; the page scrolls, the steps slide.
 *  Desktop: the four step cards sit in a row and slide in turn, with a counting line.
 *  It never eats the whole page: the pin is only as long as the slide.
 *  Reduced motion: a plain four-column grid, no script.
 *
 *  15 Dec 2026: no GSAP and no ScrollTrigger here. The pin is CSS `position: sticky`, and one
 *  coalesced scroll handler moves the track. The sizes are read only when the layout changes,
 *  never while scrolling, so a scroll never forces a reflow and no animation library loads. */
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
    if (!el) return;
    const pin = el.querySelector<HTMLElement>("[data-steps-pin]");
    const track = el.querySelector<HTMLElement>("[data-steps-track]");
    const line = el.querySelector<HTMLElement>("[data-steps-line] i");
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-step]"));
    if (!pin || !track || cards.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let travel = 0; // pixels the track can move sideways
    let start = 0; // scroll position where the pin starts
    let target = 0;
    let current = 0;
    let shown = -1;
    let near = true;
    let frame = 0;
    let queued = 0;

    const paint = (p: number) => {
      track.style.transform = p > 0.0005 ? `translate3d(${(-p * travel).toFixed(2)}px,0,0)` : "";
      const idx = Math.min(cards.length - 1, Math.floor(p * cards.length + 0.0001));
      if (idx !== shown) {
        shown = idx;
        cards.forEach((c, i) => c.toggleAttribute("data-on", i === idx));
      }
      if (line) line.style.transform = `scaleX(${p.toFixed(4)})`;
    };

    const tick = () => {
      frame = 0;
      const diff = target - current;
      if (Math.abs(diff) < 0.0015) { current = target; paint(current); return; }
      current += diff * 0.16;
      paint(current);
      frame = requestAnimationFrame(tick);
    };

    const read = (jump: boolean) => {
      if (travel <= 0) { target = current = 0; return; }
      target = Math.min(1, Math.max(0, (window.scrollY - start) / travel));
      if (jump) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        current = target;
        paint(current);
      } else if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => { if (near) read(false); };

    // Sizes are read here only: once, then when the layout really changes.
    const measure = () => {
      travel = Math.max(0, Math.round(track.scrollWidth - track.clientWidth));
      if (travel < 2) {
        travel = 0;
        el.style.height = "";
        track.style.transform = "";
        if (line) line.style.transform = "";
        shown = 0;
        cards.forEach((c, i) => c.toggleAttribute("data-on", i === 0));
        target = current = 0;
        return;
      }
      // Root is as tall as the pinned block plus the slide distance.
      el.style.height = `${pin.offsetHeight + travel}px`;
      start = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.18;
      read(true);
    };

    const queue = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; measure(); }); };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    const ro = new ResizeObserver(queue);
    ro.observe(track);
    ro.observe(pin);
    const io = new IntersectionObserver((entries) => {
      near = entries[0]?.isIntersecting ?? true;
      if (near) read(true);
    }, { rootMargin: "40% 0px" });
    io.observe(el);
    // Web fonts can change the track width after the first measure.
    document.fonts?.ready.then(queue).catch(() => {});

    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (queued) cancelAnimationFrame(queued);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", queue);
      ro.disconnect();
      io.disconnect();
      el.style.height = "";
      track.style.transform = "";
      if (line) line.style.transform = "";
      cards.forEach((c, i) => c.toggleAttribute("data-on", i === 0));
    };
  }, []);

  return (
    <div ref={root} className="steps">
      <div data-steps-pin className="steps-pin">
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
    </div>
  );
}
