"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { T, useT } from "@/i18n/client";

/** A slim brand strip between two home cards. When it scrolls into view, the big words
 *  rise up letter by letter and a thin line draws under them. CSS only — no library.
 *  Reduced motion: plain text, no animation. */
export function MagicWords({ eyebrow, title, pre, highlight, post, href, cta }: {
  eyebrow: string; title: string; pre?: string; highlight?: string; post?: string; href?: string; cta?: string;
}) {
  const tx = useT();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.lite === "1";
    if (still || !("IntersectionObserver" in window)) { root.classList.add("magic-done"); return; }
    root.classList.add("magic-armed");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      root.classList.add("magic-done");
    }, { rootMargin: "0px 0px -18% 0px" });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  // One index per word, across the three groups, so the CSS stagger runs in order.
  const words: ReactNode[] = [];
  const seg = (s: string | undefined, hl = false) => {
    (s ? s.split(" ") : []).forEach((w) => {
      const i = words.length;
      words.push(
        <span key={`${w}-${i}`} className={`magic-word${hl ? " magic-word-hl" : ""}`} style={{ "--i": i } as CSSProperties}>
          {w}&nbsp;
        </span>,
      );
    });
  };
  seg(pre); seg(highlight, true); seg(post);

  return (
    <div ref={ref} className="magic" aria-label={tx(title)}>
      <p className="magic-eyebrow"><T>{eyebrow}</T></p>
      <h2 className="magic-title" aria-hidden="true">{words}</h2>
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
