"use client";
import { useEffect } from "react";

/** Liquid glass light (like iOS 26): the bright rim of the glass bars catches the light where your pointer is,
 *  or follows the tilt of an Android phone. Only light moves — nothing shifts, and "reduce motion" keeps it still. */
export function LiquidRoot() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let tx = 28, ty = 0, x = 28, y = 0, raf = 0;
    const run = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      root.style.setProperty("--spec-x", `${x.toFixed(1)}%`);
      root.style.setProperty("--spec-y", `${y.toFixed(1)}%`);
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(run) : 0;
    };
    const aim = (nx: number, ny: number) => { tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(run); };
    const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") aim((e.clientX / innerWidth) * 100, (e.clientY / innerHeight) * 100); };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      aim(50 + Math.max(-30, Math.min(30, e.gamma)) * 1.6, Math.max(0, Math.min(100, (e.beta - 20) * 1.4)));
    };
    addEventListener("pointermove", onMove, { passive: true });
    // Android gives tilt without asking; iPhone would need a permission prompt, so it keeps the default light.
    const D = window.DeviceOrientationEvent as unknown as { requestPermission?: unknown } | undefined;
    if (D && typeof D.requestPermission !== "function") addEventListener("deviceorientation", onTilt, { passive: true });
    return () => { removeEventListener("pointermove", onMove); removeEventListener("deviceorientation", onTilt); cancelAnimationFrame(raf); };
  }, []);
  return null;
}
