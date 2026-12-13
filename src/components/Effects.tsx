"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// The small motion helpers (light following the pointer, card tilt, swipe ticks, back-to-top)
// do nothing until someone moves a finger or a mouse. They used to load with the page and
// take time from the first view, so now they arrive a moment later — or at the first touch.
const MotionRoot = dynamic(() => import("./MotionRoot").then((m) => m.MotionRoot), { ssr: false });
const TiltRoot = dynamic(() => import("./TiltRoot").then((m) => m.TiltRoot), { ssr: false });
const LiquidRoot = dynamic(() => import("./LiquidRoot").then((m) => m.LiquidRoot), { ssr: false });
const SlidesRoot = dynamic(() => import("./SlidesRoot").then((m) => m.SlidesRoot), { ssr: false });
const PhoneFeel = dynamic(() => import("./PhoneFeel").then((m) => m.PhoneFeel), { ssr: false });
const DeskLight = dynamic(() => import("./DeskLight").then((m) => m.DeskLight), { ssr: false });
const BackToTop = dynamic(() => import("./BackToTop").then((m) => m.BackToTop), { ssr: false });

export function Effects() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (on) return;
    const go = () => setOn(true);
    // A short wait keeps the first view clear; the first tap or key answers at once.
    const t = window.setTimeout(go, 2200);
    window.addEventListener("pointerdown", go, { once: true, passive: true });
    window.addEventListener("keydown", go, { once: true });
    window.addEventListener("touchstart", go, { once: true, passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
      window.removeEventListener("touchstart", go);
    };
  }, [on]);
  if (!on) return null;
  return (
    <>
      <MotionRoot />
      <TiltRoot />
      <LiquidRoot />
      <SlidesRoot />
      <PhoneFeel />
      <DeskLight />
      <BackToTop />
    </>
  );
}
