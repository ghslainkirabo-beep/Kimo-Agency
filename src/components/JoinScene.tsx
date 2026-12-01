"use client";
import { useEffect, useRef } from "react";

// The Join page's living background: a night sky of drifting stars that lean toward the pointer,
// thin lines that join near stars, and flight paths that arc out from Kigali to the world.
// Pauses when the tab is hidden; a still sky for reduced motion.
export function JoinScene({ burst }: { burst: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef(burst);
  const fire = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (burst !== burstRef.current) { burstRef.current = burst; fire.current?.(); }
  }, [burst]);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0, t = 0;
    const mouse = { x: -9999, y: -9999, tx: 0, ty: 0 };
    type Star = { x: number; y: number; z: number; vx: number; vy: number; tw: number };
    type Arc = { a: [number, number]; b: [number, number]; p: number; s: number; hue: string };
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: string };
    let stars: Star[] = [];
    let arcs: Arc[] = [];
    let sparks: Spark[] = [];
    const hues = ["217,201,178", "201,111,79", "160,182,140", "248,246,238"];

    const size = () => {
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(160, (w * h) / 9000));
      stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: 0.3 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12, tw: Math.random() * 6.28 }));
    };
    const home = (): [number, number] => [w * 0.62, h * 0.58];
    const newArc = () => {
      const a = home(), ang = Math.random() * Math.PI * 2, r = Math.max(w, h) * (0.35 + Math.random() * 0.4);
      arcs.push({ a, b: [a[0] + Math.cos(ang) * r, a[1] + Math.sin(ang) * r * 0.6], p: 0, s: 0.004 + Math.random() * 0.004, hue: hues[(Math.random() * 3) | 0] });
    };
    fire.current = () => {
      const [x, y] = mouse.x > -999 ? [mouse.x, mouse.y] : [w / 2, h / 2];
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * 6.28, v = 1.5 + Math.random() * 5;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 1, hue: hues[i % 4] });
      }
      if (still) draw();
    };

    const draw = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      mouse.tx += ((mouse.x > -999 ? (mouse.x - w / 2) / w : 0) - mouse.tx) * 0.05;
      mouse.ty += ((mouse.y > -999 ? (mouse.y - h / 2) / h : 0) - mouse.ty) * 0.05;
      // stars + constellation lines
      for (const s of stars) {
        if (!still) { s.x += s.vx * s.z; s.y += s.vy * s.z; }
        if (s.x < -10) s.x = w + 10; if (s.x > w + 10) s.x = -10; if (s.y < -10) s.y = h + 10; if (s.y > h + 10) s.y = -10;
      }
      const px = (s: Star) => s.x - mouse.tx * 40 * s.z, py = (s: Star) => s.y - mouse.ty * 40 * s.z;
      ctx.lineWidth = 0.6;
      for (let i = 0; i < stars.length; i++) {
        const a = stars[i], ax = px(a), ay = py(a);
        const dm = Math.hypot(ax - mouse.x, ay - mouse.y);
        if (dm > 220) continue;
        for (let j = i + 1; j < stars.length; j++) {
          const b = stars[j], bx = px(b), by = py(b), d = Math.hypot(ax - bx, ay - by);
          if (d < 110) { ctx.strokeStyle = `rgba(217,201,178,${(1 - d / 110) * (1 - dm / 220) * 0.55})`; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
        }
      }
      for (const s of stars) {
        const tw = 0.55 + Math.sin(t * 0.03 + s.tw) * 0.45;
        ctx.fillStyle = `rgba(248,246,238,${0.25 + tw * 0.6 * s.z})`;
        ctx.beginPath(); ctx.arc(px(s), py(s), s.z * 1.3, 0, 6.28); ctx.fill();
      }
      // flight paths from Kigali
      if (!still && arcs.length < 5 && t % 70 === 0) newArc();
      const [hx, hy] = home();
      ctx.fillStyle = "rgba(201,111,79,.9)";
      ctx.beginPath(); ctx.arc(hx, hy, 3 + Math.sin(t * 0.05) * 0.8, 0, 6.28); ctx.fill();
      ctx.strokeStyle = `rgba(201,111,79,${0.35 - ((t % 120) / 120) * 0.35})`;
      ctx.beginPath(); ctx.arc(hx, hy, 4 + ((t % 120) / 120) * 26, 0, 6.28); ctx.stroke();
      arcs = arcs.filter((r) => r.p < 1.35);
      for (const r of arcs) {
        r.p += r.s;
        const cx = (r.a[0] + r.b[0]) / 2, cy = Math.min(r.a[1], r.b[1]) - 120;
        const head = Math.min(r.p, 1), tail = Math.max(0, r.p - 0.35);
        const pt = (u: number) => [(1 - u) ** 2 * r.a[0] + 2 * (1 - u) * u * cx + u * u * r.b[0], (1 - u) ** 2 * r.a[1] + 2 * (1 - u) * u * cy + u * u * r.b[1]];
        const g = ctx.createLinearGradient(...(pt(tail) as [number, number]), ...(pt(head) as [number, number]));
        g.addColorStop(0, `rgba(${r.hue},0)`); g.addColorStop(1, `rgba(${r.hue},.85)`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath();
        for (let u = tail; u <= head; u += 0.02) { const [x, y] = pt(u); if (u === tail) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
        if (r.p < 1) { const [x, y] = pt(head); ctx.fillStyle = `rgba(${r.hue},1)`; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.28); ctx.fill(); }
      }
      // success sparks
      sparks = sparks.filter((s) => s.life > 0);
      for (const s of sparks) {
        s.x += s.vx; s.y += s.vy; s.vy += 0.08; s.vx *= 0.985; s.life -= 0.012;
        ctx.fillStyle = `rgba(${s.hue},${s.life})`; ctx.beginPath(); ctx.arc(s.x, s.y, 2 * s.life + 0.5, 0, 6.28); ctx.fill();
      }
    };
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    const leave = () => { mouse.x = mouse.y = -9999; };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !still) loop(); };
    size(); newArc();
    if (still) draw(); else loop();
    addEventListener("resize", size); addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave); document.addEventListener("visibilitychange", vis);
    return () => {
      cancelAnimationFrame(raf); removeEventListener("resize", size); removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave); document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="join-canvas" />;
}
