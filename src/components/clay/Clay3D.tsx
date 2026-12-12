"use client";
import { useEffect, useRef, useState } from "react";
import type { ClayKind } from "./scene";
import type { PhotoName } from "@/content/photos";

/** The clay 3D designs are switched off for now (30 Nov 2026, the IT lead's choice) and kept here, untouched.
 *  Set to true to bring every 3D scene back exactly as it was. While off, a stage shows its photo (if given) in the same space. */
export const CLAY_ON = false;

/** Is there a real graphics chip? Software rendering (no GPU) would freeze the page, so it gets the picture instead. */
function gpuOk() {
  try {
    if ((window as unknown as { __clayForce?: boolean }).__clayForce) return true;
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
  } catch { return false; }
}

/** A clay 3D stage. It shows a pre-drawn picture of the scene at once; on devices with a graphics chip the live 3D
 *  scene loads when the stage is in view and the browser is idle, then takes over with a soft cross-fade.
 *  Slow networks, "reduce motion" and devices without a graphics chip keep the picture. */
export function Clay3D({ kind, className = "", photo }: { kind: ClayKind; className?: string; photo?: PhotoName }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!CLAY_ON) return;
    const force = !!(window as unknown as { __clayForce?: boolean }).__clayForce;
    if (!el || (!force && (document.documentElement.dataset.lite === "1" || matchMedia("(prefers-reduced-motion: reduce)").matches))) return;
    let dispose: (() => void) | undefined, dead = false;
    const start = () => { if (!gpuOk()) return; import("./scene").then((m) => { if (!dead) dispose = m.mountClay(el, kind, () => setOn(true)); }).catch(() => {}); };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
      if (w.requestIdleCallback) w.requestIdleCallback(start, { timeout: 1500 }); else setTimeout(start, 300);
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => { dead = true; io.disconnect(); dispose?.(); };
  }, [kind]);
  const wide = kind === "home";
  if (!CLAY_ON) return (
    <div aria-hidden={!photo} className={`clay-photo ${className}`}>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- static WebP
        <img src={`/photos/${photo}-800.webp`} srcSet={`/photos/${photo}-800.webp 800w, /photos/${photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 70vw, 100vw" alt="" width={1600} height={1067} loading="lazy" decoding="async" fetchPriority="low" />
      )}
    </div>
  );
  return (
    <div ref={ref} aria-hidden className={`clay-stage ${on ? "is-on" : ""} ${className}`}>
      <picture className="clay-poster">
        {wide && <source media="(min-width: 1024px)" srcSet="/clay/home-wide.webp" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-drawn scene picture */}
        <img src={`/clay/${kind}.webp`} alt="" decoding="async" fetchPriority="low" />
      </picture>
    </div>
  );
}
