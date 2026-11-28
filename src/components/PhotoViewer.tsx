"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { photos, type PhotoName } from "@/content/photos";
import { T, useT } from "@/i18n/client";
import { haptic } from "@/lib/haptics";

type V = { s: number; x: number; y: number };

/** Q: tap the trip photo to open it full screen. Pinch or double-tap to zoom, drag to look around,
 *  scroll-wheel on a computer, swipe down (or Esc) to close. The photo grows out of where it was. */
export function PhotoViewer({ name }: { name: PhotoName }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  const from = useRef<DOMRect | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={btn} type="button" aria-label={tx("View photo full screen")}
        onClick={(e) => { from.current = e.currentTarget.getBoundingClientRect(); haptic("tap"); setOpen(true); }}
        className="group absolute inset-0 z-[1] cursor-zoom-in">
        <span className="glass absolute bottom-36 right-4 grid size-11 place-items-center rounded-full text-ink opacity-90 transition group-hover:scale-110 group-active:scale-90 sm:bottom-40 sm:right-6">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
        </span>
      </button>
      {open && createPortal(<Viewer name={name} from={from.current} onClose={() => { setOpen(false); btn.current?.focus(); }} label={tx(photos[name].alt)} />, document.body)}
    </>
  );
}

function Viewer({ name, from, onClose, label }: { name: PhotoName; from: DOMRect | null; onClose: () => void; label: string }) {
  const tx = useT();
  const p = photos[name];
  const stage = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [v, setV] = useState<V>({ s: 1, x: 0, y: 0 });
  const [drag, setDrag] = useState(0); // swipe-down distance at scale 1
  const [anim, setAnim] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const view = useRef(v); view.current = v;
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const g = useRef<{ d: number; s: number; cx: number; cy: number; x: number; y: number; y0: number; t0: number } | null>(null);
  const lastTap = useRef(0);

  const clamp = (n: V): V => {
    const s = Math.min(4, Math.max(1, n.s));
    const r = img.current?.getBoundingClientRect(), base = r ? { w: r.width / view.current.s, h: r.height / view.current.s } : { w: innerWidth, h: innerHeight };
    const mx = Math.max(0, (base.w * s - innerWidth) / 2), my = Math.max(0, (base.h * s - innerHeight) / 2);
    return s === 1 ? { s, x: 0, y: 0 } : { s, x: Math.min(mx, Math.max(-mx, n.x)), y: Math.min(my, Math.max(-my, n.y)) };
  };
  // Zoom toward a point on screen.
  const zoomAt = (s: number, px: number, py: number) => {
    const c = view.current, k = s / c.s, ox = px - innerWidth / 2, oy = py - innerHeight / 2;
    setV(clamp({ s, x: ox - (ox - c.x) * k, y: oy - (oy - c.y) * k }));
  };
  const close = () => { if (leaving) return; setLeaving(true); setAnim(true); setTimeout(onClose, 260); };

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    stage.current?.focus();
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = overflow; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The photo starts where it was on the page and grows to fill the screen.
  const [entered, setEntered] = useState(false);
  const [start, setStart] = useState("none");
  useLayoutEffect(() => {
    if (from && img.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const r = img.current.getBoundingClientRect();
      const k = Math.max(from.width / r.width, from.height / r.height);
      setStart(`translate(${from.left + from.width / 2 - innerWidth / 2}px, ${from.top + from.height / 2 - innerHeight / 2}px) scale(${k})`);
    }
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setEntered(true)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [from]);
  const shown = entered && !leaving;

  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setAnim(false);
    const ps = [...pts.current.values()], c = view.current;
    if (ps.length === 2) {
      const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      g.current = { d, s: c.s, cx: (ps[0].x + ps[1].x) / 2, cy: (ps[0].y + ps[1].y) / 2, x: c.x, y: c.y, y0: 0, t0: 0 };
    } else {
      g.current = { d: 0, s: c.s, cx: e.clientX, cy: e.clientY, x: c.x, y: c.y, y0: e.clientY, t0: performance.now() };
    }
  };
  const move = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId) || !g.current) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...pts.current.values()], st = g.current;
    if (ps.length >= 2 && st.d) {
      const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      const cx = (ps[0].x + ps[1].x) / 2, cy = (ps[0].y + ps[1].y) / 2;
      const s = Math.min(5, Math.max(0.8, st.s * (d / st.d))), k = s / st.s;
      const ox = st.cx - innerWidth / 2, oy = st.cy - innerHeight / 2;
      setV({ s, x: ox - (ox - st.x) * k + (cx - st.cx), y: oy - (oy - st.y) * k + (cy - st.cy) });
    } else if (view.current.s > 1.01) {
      setV(clamp({ s: view.current.s, x: st.x + e.clientX - st.cx, y: st.y + e.clientY - st.cy }));
    } else {
      setDrag(Math.max(0, e.clientY - st.y0));
    }
  };
  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    setAnim(true);
    const st = g.current;
    if (pts.current.size > 0) {
      // One finger left after a pinch: keep panning from here.
      const [p0] = [...pts.current.values()], c = view.current;
      g.current = { d: 0, s: c.s, cx: p0.x, cy: p0.y, x: c.x, y: c.y, y0: p0.y, t0: performance.now() };
      return;
    }
    g.current = null;
    const c = view.current;
    if (c.s < 1 || c.s > 4) { setV(clamp(c)); haptic("tick"); }
    if (st && !st.d && c.s <= 1.01) {
      const dy = e.clientY - st.y0, vel = dy / Math.max(1, performance.now() - st.t0);
      if (dy > 120 || (vel > 0.6 && dy > 40)) { haptic("tap"); close(); return; }
      setDrag(0);
      // Double tap (or double click) zooms in at that spot, or back out.
      const moved = Math.abs(e.clientX - st.cx) + Math.abs(dy);
      if (moved < 10) {
        const now = performance.now();
        if (now - lastTap.current < 300) { haptic("tick"); zoomAt(c.s > 1.01 ? 1 : 2.5, e.clientX, e.clientY); lastTap.current = 0; }
        else lastTap.current = now;
      }
    } else if (st && !st.d && c.s > 1.01 && Math.abs(e.clientX - st.cx) + Math.abs(e.clientY - st.y0) < 10) {
      const now = performance.now();
      if (now - lastTap.current < 300) { haptic("tick"); zoomAt(1, e.clientX, e.clientY); lastTap.current = 0; } else lastTap.current = now;
    }
  };
  const wheel = (e: React.WheelEvent) => { setAnim(false); zoomAt(view.current.s * Math.exp(-e.deltaY / 400), e.clientX, e.clientY); };

  const fade = drag ? Math.max(0.35, 1 - drag / 500) : 1;
  const t = shown ? `translate(${v.x}px, ${v.y + drag}px) scale(${v.s * (drag ? 1 - Math.min(drag / 2000, 0.12) : 1)})` : start;
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[90]">
      <div className="absolute inset-0 bg-black transition-opacity duration-300" style={{ opacity: shown ? fade : 0 }} />
      <div ref={stage} tabIndex={-1} className="absolute inset-0 grid touch-none select-none place-items-center overflow-hidden outline-none"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}
        style={{ cursor: v.s > 1 ? "grab" : "zoom-in" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static WebP */}
        <img ref={img} src={`/photos/${name}-1600.webp`} alt={p.alt} draggable={false}
          className="aspect-[3/2] w-[min(100vw,150dvh)] object-contain will-change-transform"
          style={{ transform: t, transition: anim ? "transform .5s cubic-bezier(.2,1,.25,1)" : "none", borderRadius: shown ? 0 : 24 }} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4 transition-opacity duration-300 sm:p-6" style={{ opacity: shown && !drag ? 1 : 0 }}>
        <a href={`${p.page}?utm_source=kimo_travel_agency&utm_medium=referral`} target="_blank" rel="noopener noreferrer" className="pointer-events-auto rounded-full bg-white/15 px-3 py-1.5 text-xs text-white backdrop-blur-md">
          <T>{"Photo:"}</T> {p.by} · Unsplash
        </a>
        <button onClick={close} aria-label={tx("Close")} className="pointer-events-auto grid size-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition active:scale-90">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-xs text-white/70 transition-opacity duration-300" style={{ opacity: shown && v.s === 1 && !drag ? 1 : 0 }}>
        <T>{"Pinch or double-tap to zoom · swipe down to close"}</T>
      </p>
    </div>
  );
}
