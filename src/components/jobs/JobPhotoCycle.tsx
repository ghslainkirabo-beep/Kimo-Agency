"use client";
import { useEffect, useRef, useState } from "react";
import { loadGsap } from "@/lib/gsap";

/** Job photos that replace each other at a set interval, with a GSAP grow motion.
 *  The swap itself is instant (inline opacity), so it works even if GSAP loads late,
 *  fails, or the device slows the animation clock (Apple/Safari low power or background).
 *  GSAP adds the grow: each new photo grows from scale 1 to 1.12 while it is shown.
 *  The cycle pauses while the card is off screen and when the user asked for less motion. */
export function JobPhotoCycle({ srcs, alt = "", interval = 3200 }: { srcs: string[]; alt?: string; interval?: number }) {
  const list = srcs.filter(Boolean);
  const key = list.join("|");
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);

  // Start again when the photo list changes.
  useEffect(() => {
    setIdx(0);
    // Keep the ref slots; React fills them as images mount/unmount.
  }, [key]);

  // Pause the cycle when the card is off screen.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => setVisible(!!entries[0]?.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Move to the next photo at the set interval.
  useEffect(() => {
    if (list.length <= 1 || !visible) return;
    const id = window.setInterval(() => setIdx((i) => (i + 1) % list.length), interval);
    return () => window.clearInterval(id);
  }, [key, list.length, interval, visible]);

  // Swap the photo now, then let GSAP grow it. The visible photo never depends on GSAP or rAF.
  useEffect(() => {
    const nodes = imgs.current.filter(Boolean) as HTMLImageElement[];
    if (!nodes.length) return;
    const target = ((idx % nodes.length) + nodes.length) % nodes.length;
    const calm = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    nodes.forEach((el, i) => {
      el.style.transition = calm ? "none" : "";
      el.style.opacity = i === target ? "1" : "0";
      el.style.zIndex = i === target ? "2" : "0";
    });
    const el = nodes[target];

    if (calm) {
      nodes.forEach((x) => { x.style.transform = "none"; });
      return;
    }

    let dead = false;
    let tw: { kill: () => void } | undefined;
    loadGsap().then(({ gsap }) => {
      if (dead) return;
      gsap.killTweensOf(nodes);
      nodes.forEach((x) => gsap.set(x, { scale: 1 }));
      tw = gsap.fromTo(el, { scale: 1 }, { scale: 1.12, duration: 3.4, ease: "power1.out" });
    }).catch(() => {
      // No GSAP: the photo already changed, so nothing more is needed.
    });

    return () => { dead = true; tw?.kill(); };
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
