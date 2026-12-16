"use client";
import { useEffect, useRef } from "react";
import { loadGsap } from "@/lib/gsap";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";

/** The note a person sees when they press Apply: soft glass, gold seal, GSAP motion. */
export function ApplyNotice({ job, onClose, onApply, signedIn = false }: { job: { title: string }; onClose: () => void; onApply?: () => void; signedIn?: boolean }) {
  const tx = useT();
  const cardRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  // Keep the newest close handler in the ref, but only outside of render.
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const card = cardRef.current, scrim = scrimRef.current;
    if (!card) return;
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ctx: { revert: () => void } | undefined;
    let dead = false;
    // GSAP comes in its own file: the page never waits for it.
    loadGsap().then(({ gsap }) => {
      if (dead || calm) return;
      ctx = gsap.context(() => {
        gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: "power2.out" });
        gsap.fromTo(card, { opacity: 0, y: 34, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.62, ease: "power3.out", clearProps: "opacity,transform" });
        gsap.fromTo(card.querySelectorAll("[data-step]"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, delay: 0.18, ease: "power2.out", clearProps: "opacity,transform" });
        gsap.to(card.querySelector("[data-seal]"), { rotate: 360, duration: 26, ease: "none", repeat: -1 });
        gsap.fromTo(card.querySelector("[data-glow]"), { scale: 0.6, opacity: 0.85 }, { scale: 1.9, opacity: 0, duration: 2.4, ease: "power1.out", repeat: -1, repeatDelay: 0.5 });
      }, card);
    });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => {
      dead = true;
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = before;
      ctx?.revert();
    };
  }, []);

  const exit = (after: () => void) => {
    const card = cardRef.current;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { after(); return; }
    loadGsap().then(({ gsap }) => {
      gsap.to(card, { opacity: 0, y: 18, scale: 0.97, duration: 0.24, ease: "power2.in" });
      if (scrimRef.current) gsap.to(scrimRef.current, { opacity: 0, duration: 0.24, onComplete: after });
      else after();
    });
  };

  return (
    <div className="an-wrap" role="dialog" aria-modal="true" aria-label={tx("Application message from KIMO")}>
      <button ref={scrimRef} type="button" className="an-scrim" aria-label={tx("Close")} onClick={() => exit(onClose)} />
      <div ref={cardRef} className="an-card">
        <div className="an-seal" aria-hidden>
          <span className="an-glow" data-glow />
          <svg viewBox="0 0 100 100" data-seal>
            <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 7" strokeLinecap="round" />
          </svg>
          <Icon name="clock" size={26} />
        </div>

        <p className="an-eyebrow" data-step><T>{"KIMO · Client applications"}</T></p>
        <h2 className="an-h" data-step><T>{"Dear KIMO customer,"}</T></h2>
        <p className="an-for" data-step><T vars={{ j: job.title }}>{"You asked about: {j}"}</T></p>

        <p className="an-p" data-step>
          <T>{"Thank you for your patience. We are sorry to keep you waiting."}</T>
        </p>
        <p className="an-p" data-step>
          <T>{"This December is the time we receive and review KIMO client applications for every client. Our staff are building the system that reads each application and each website enquiry, for every client, one by one."}</T>
        </p>

        <ol className="an-steps">
          <li className="an-step" data-step><span className="an-dot">1</span><span><T>{"Now — you press Send my application."}</T></span></li>
          <li className="an-step" data-step><span className="an-dot">2</span><span><T>{"December — our staff read it and check the job."}</T></span></li>
          <li className="an-step" data-step><span className="an-dot">3</span><span><T>{"After the review — we answer you in your account Messages."}</T></span></li>
        </ol>

        <p className="an-note" data-step>
          <Icon name="shield" size={15} />
          <T>{"Your application is safe and nothing is lost. You pay nothing to wait."}</T>
        </p>

        <div className="an-acts" data-step>{signedIn ? <button type="button" className="an-btn an-btn-main" onClick={() => { onApply?.(); exit(onClose); }}><T>{"Send my application"}</T><Icon name="arrow" size={16} /></button> : <Link href="/plan?for=work" className="an-btn an-btn-main" onClick={() => exit(() => {})}><T>{"Send my plan"}</T><Icon name="arrow" size={16} /></Link>}<button type="button" className="an-btn an-ghost" onClick={() => exit(onClose)}><T>{"Close"}</T></button></div>
      </div>
    </div>
  );
}
