"use client";
import { useEffect, useRef, useState } from "react";
import { loadGsap } from "@/lib/gsap";

/** Job photos that replace each other with a GSAP grow motion.
 *  Each new photo fades in and grows from scale 1 to 1.12, then the next one takes its place.
 *  The cycle pauses while the card is off screen and when the user asked for less motion. */
export function JobPhotoCycle({ srcs, alt = "", interval = 3200 }: { srcs: string[]; alt?: string; interval?: number }) {
  const list = srcs.filter(Boolean);
  const key = list.join("|");
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const shown = useRef(-1);

  // Start again when the photo list changes.
  useEffect(() => {
    setIdx(0);
    shown.current = -1;
    imgs.current = [];
  }, [key]);

  // Pause the cycle when the card is off screen.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setVisible(!!entries[0]?.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Move to the next photo every few seconds.
  useEffect(() => {
    if (list.length <= 1 || !visible) return;
    const id = window.setInterval(() => setIdx((i) => (i + 1) % list.length), interval);
    return () => window.clearInterval(id);
  }, [key, list.length, interval, visible]);

  // GSAP grow motion: the new photo fades in and grows, the old one fades away.
  useEffect(() => {
    const nodes = imgs.current.filter(Boolean) as HTMLImageElement[];
    if (!nodes.length) return;
    const target = ((idx % nodes.length) + nodes.length) % nodes.length;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (calm) {
      nodes.forEach((el, i) => {
        el.style.opacity = i === target ? "1" : "0";
        el.style.transform = "none";
        el.style.zIndex = i === target ? "2" : "0";
      });
      shown.current = target;
      return;
    }

    let dead = false;
    loadGsap().then(({ gsap }) => {
      if (dead) return;
      const el = nodes[target];
      const from = shown.current >= 0 && shown.current !== target ? nodes[shown.current] : null;
      gsap.killTweensOf(nodes);
      nodes.forEach((x) => {
        if (x !== el && x !== from) gsap.set(x, { opacity: 0, scale: 1, zIndex: 0 });
      });
      gsap.set(el, { zIndex: 2 });
      const tl = gsap.timeline();
      tl.fromTo(el, { opacity: 0, scale: 1 }, { opacity: 1, duration: 0.75, ease: "power2.out" }, 0);
      tl.to(el, { scale: 1.12, duration: 3.4, ease: "power1.out" }, 0);
      if (from) {
        gsap.set(from, { zIndex: 1 });
        gsap.to(from, { opacity: 0, scale: 1, duration: 0.9, ease: "power2.out" });
      }
      shown.current = target;
    }).catch(() => {
      // No GSAP: swap the photo straight away.
      nodes.forEach((el, i) => { el.style.opacity = i === target ? "1" : "0"; });
      shown.current = target;
    });

    return () => { dead = true; };
  }, [idx, key]);

  if (!list.length) return null;
  return (
    <div ref={root} className="jb-cycle" aria-hidden={alt ? undefined : true}>
      {list.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- job photos from the staff upload
        <img
          key={`${src}-${i}`}
          ref={(el) => { imgs.current[i] = el; }}
          src={src}
          alt={i === idx ? alt : ""}
          loading="lazy"
          decoding="async"
          style={{ opacity: i === 0 ? 1 : 0 }}
        />
      ))}
    </div>
  );
}
