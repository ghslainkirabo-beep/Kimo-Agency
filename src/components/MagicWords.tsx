"use client";
import { useEffect, useRef } from "react";
import { T, useT } from "@/i18n/client";
import { loadGsap } from "@/lib/gsap";

/** A slim brand strip between two home cards. When it scrolls into view, the big words
 *  rise up letter by letter and a thin line draws under them (GSAP). One line only —
 *  the cards below stay the main thing. Reduced motion: plain text, no script. */
export function MagicWords({ eyebrow, title, pre, highlight, post, href, cta }: {
  eyebrow: string; title: string; pre?: string; highlight?: string; post?: string; href?: string; cta?: string;
}) {
  const tx = useT();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    // Reduced motion: the words never hide, so there is nothing to play.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { root.classList.add("magic-done"); return; }
    let ctx: { revert: () => void } | undefined;
    let dead = false;
    let guard = 0;
    // If the library cannot come, the words must still show.
    const show = () => { window.clearTimeout(guard); root.classList.add("magic-done"); };
    // A plain observer, not ScrollTrigger: it reads no positions and needs no global refresh.
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      guard = window.setTimeout(show, 2500);
      loadGsap().then(({ gsap }) => {
        if (dead) return;
        window.clearTimeout(guard);
        ctx = gsap.context(() => {
          const tl = gsap.timeline();
          tl.fromTo(".magic-eyebrow", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5, ease: "power3.out" })
            .fromTo(".magic-word", { opacity: 0, y: ".55em" },
              { opacity: 1, y: 0, duration: .7, stagger: .045, ease: "back.out(1.4)" }, "-=.2")
            .fromTo(".magic-line i", { scaleX: 0 }, { scaleX: 1, duration: .9, ease: "power3.inOut" }, "-=.45")
            .fromTo(".magic-cta", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, ease: "power3.out" }, "-=.5") // no-op when the strip has no link
            .add(() => root.classList.add("magic-done"));
        }, root);
      });
    }, { rootMargin: "0px 0px -18% 0px" });
    io.observe(root);
    return () => { dead = true; window.clearTimeout(guard); io.disconnect(); ctx?.revert(); };
  }, []);

  const words = (s?: string) => (s ? s.split(" ") : []);
  const seg = (s: string | undefined, hl = false) =>
    words(s).map((w, i) => (
      <span key={`${w}-${i}`} className={`magic-word${hl ? " magic-word-hl" : ""}`}>{w}&nbsp;</span>
    ));

  return (
    <div ref={ref} className="magic" aria-label={tx(title)}>
      <p className="magic-eyebrow"><T>{eyebrow}</T></p>
      <h2 className="magic-title" aria-hidden="true">
        {seg(pre)}{seg(highlight, true)}{seg(post)}
      </h2>
      <span className="sr-only">{tx(title)}</span>
      <span className="magic-line" aria-hidden="true"><i /></span>
      {href && cta && (
        <a className="magic-cta" href={href}>
          <T>{cta}</T>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      )}
    </div>
  );
}
