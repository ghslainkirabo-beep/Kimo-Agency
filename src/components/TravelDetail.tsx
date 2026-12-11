"use client";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import gsap from "gsap";

/** KIMO Travel detail box: tap a flight, hotel or stay and the full detail opens
 *  inside the site — you never leave kimotravelagency.com to an outside booking site.
 *  The team then books it for you. Close with the X, Escape, or tap outside. */
export type TravelDetailData = {
  kind: "Flight" | "Hotel" | "Stay";
  title: string;
  sub: string;
  rows: [string, string][];
  note: string;
  cta: string;
  href: string;
};

export function TravelDetail({ data, onClose }: { data: TravelDetailData | null; onClose: () => void }) {
  const tx = useT();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!data) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.documentElement.classList.add("m-locked");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && ref.current) {
      gsap.fromTo(ref.current, { opacity: 0, y: 24, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .45, ease: "power3.out", clearProps: "transform,opacity" });
    }
    return () => { window.removeEventListener("keydown", onKey); document.documentElement.classList.remove("m-locked"); };
  }, [data, onClose]);

  if (!data || typeof document === "undefined") return null;
  return createPortal(
    <div className="td-scrim" onClick={onClose} role="presentation">
      <div ref={ref} className="td-box" role="dialog" aria-modal="true" aria-label={tx(data.title)} onClick={(e) => e.stopPropagation()}>
        <div className="td-head">
          <span className="td-kind">{tx(data.kind)}</span>
          <button type="button" className="td-x" aria-label={tx("Close")} onClick={() => { haptic("tick"); onClose(); }}>
            <Icon name="x" size={18} strokeWidth={2.2} />
          </button>
        </div>
        <h3 className="td-title">{data.title}</h3>
        <p className="td-sub">{data.sub}</p>
        <dl className="td-rows">
          {data.rows.map(([k, v]) => (
            <div key={k} className="td-row"><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
        <p className="td-note">{data.note}</p>
        <a className="td-cta" href={data.href} onClick={() => haptic("tap")}>
          {data.cta} <Icon name="arrow" size={16} className="-rotate-45" />
        </a>
      </div>
    </div>,
    document.body,
  );
}
