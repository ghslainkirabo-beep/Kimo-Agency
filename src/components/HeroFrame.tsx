"use client";
import { useEffect, useRef, useState } from "react";

// Fixed design sizes of the hero screens in /public/hero-*.html.
const DESKTOP = { w: 1280, h: 732 };
const MOBILE = { w: 390, h: 844 };

/** Page hero: a designed HTML screen shown in an iframe, scaled to the column width.
 *  Phones (under 768px) get the portrait screen, larger screens the desktop one. */
export function HeroFrame({ set }: { set: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [mobile, setMobile] = useState(false);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  const design = mobile ? MOBILE : DESKTOP;
  const scale = width > 0 ? Math.min(width / design.w, 1) : 0;
  const height = scale > 0 ? design.h * scale : mobile ? MOBILE.h : DESKTOP.h;
  const src = mobile ? `/hero-${set}-mobile.html` : `/hero-${set}.html`;

  return (
    <div className={mobile ? "mt-[60px]" : undefined}>
      <div ref={box} className="relative w-full overflow-hidden bg-[#091d30]" style={{ height }}>
        {scale > 0 && (
          <iframe
            src={src}
            title={`KIMO ${set} hero`}
            width={design.w}
            height={design.h}
            loading="lazy"
            style={{
              position: "absolute",
              top: 0,
              left: "50%",
              width: design.w,
              height: design.h,
              border: 0,
              transform: `translateX(-50%) scale(${scale})`,
              transformOrigin: "top center",
            }}
          />
        )}
      </div>
    </div>
  );
}
