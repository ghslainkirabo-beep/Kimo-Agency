"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Phones & tablets only (1 Dec 2026): any grid of 5 or more cards becomes a swipe slideshow with dots,
// instead of a long scroll. Computers keep the grid. Forms, choice buttons and [data-no-slides] are left alone.
// The slideshow moves on by itself every 5 s while visible, and stops for good once the person touches it.
const MQ = "(max-width: 1023.98px)";

export function SlidesRoot() {
  const path = usePathname();
  useEffect(() => {
    const mq = matchMedia(MQ);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: (() => void)[] = [];

    const setup = () => {
      cleanups.splice(0).forEach((f) => f());
      if (!mq.matches) return;
      const grids = [...document.querySelectorAll<HTMLElement>("main .grid")].filter((g) =>
        g.children.length >= 5 && !g.closest("form, [data-no-slides], .pt-stage, .join-stage") &&
        !g.querySelector("input, select, textarea, [role=radio], [aria-pressed]") &&
        getComputedStyle(g).display === "grid");
      for (const g of grids) {
        g.dataset.mslides = "";
        const dots = document.createElement("div");
        dots.className = "m-dots"; dots.setAttribute("aria-hidden", "true");
        const n = g.children.length;
        for (let i = 0; i < n; i++) {
          const b = document.createElement("button"); b.type = "button"; b.tabIndex = -1;
          b.onclick = () => { stop(); go(i); };
          dots.appendChild(b);
        }
        g.after(dots);
        const kids = () => [...g.children] as HTMLElement[];
        const at = () => { const l = g.scrollLeft + g.clientWidth / 2; let best = 0, d = Infinity; kids().forEach((k, i) => { const c = Math.abs(k.offsetLeft + k.offsetWidth / 2 - l); if (c < d) { d = c; best = i; } }); return best; };
        const go = (i: number) => { const k = kids()[i]; if (k) g.scrollTo({ left: k.offsetLeft - (g.clientWidth - k.offsetWidth) / 2, behavior: still ? "auto" : "smooth" }); };
        const paint = () => { const i = at(); [...dots.children].forEach((b, j) => b.toggleAttribute("data-on", j === i)); };
        let timer = 0, visible = false, stopped = still;
        const stop = () => { stopped = true; clearInterval(timer); };
        const play = () => { clearInterval(timer); if (!stopped && visible) timer = window.setInterval(() => go((at() + 1) % kids().length), 5000); };
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }, { threshold: 0.5 });
        io.observe(g);
        g.addEventListener("scroll", paint, { passive: true });
        g.addEventListener("pointerdown", stop, { passive: true });
        g.addEventListener("touchstart", stop, { passive: true });
        paint();
        cleanups.push(() => {
          io.disconnect(); clearInterval(timer); dots.remove(); delete g.dataset.mslides;
          g.removeEventListener("scroll", paint); g.removeEventListener("pointerdown", stop); g.removeEventListener("touchstart", stop);
        });
      }
    };
    const t = setTimeout(setup, 60);
    mq.addEventListener("change", setup);
    return () => { clearTimeout(t); mq.removeEventListener("change", setup); cleanups.splice(0).forEach((f) => f()); };
  }, [path]);
  return null;
}
