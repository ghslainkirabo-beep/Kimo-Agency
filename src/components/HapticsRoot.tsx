"use client";
import { useEffect, useState } from "react";
import { T } from "@/i18n/client";
import { haptic, hapticsOn, setHaptics } from "@/lib/haptics";

/** One listener for the whole site: every button and link-button gives a light tap when pressed. */
export function HapticsRoot() {
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return; // touch and pen only
      const el = (e.target as HTMLElement)?.closest?.(".btn, [data-haptic], [role=tab], [role=radio]");
      if (el && !(el as HTMLButtonElement).disabled) haptic(el.getAttribute("data-haptic") as never || "tap");
    };
    document.addEventListener("pointerdown", down, { passive: true });
    return () => document.removeEventListener("pointerdown", down);
  }, []);
  return null;
}

/** Footer switch: haptics on/off, remembered on this device. */
export function HapticsToggle() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const read = () => setOn(hapticsOn());
    read();
    window.addEventListener("kimo-haptics", read);
    return () => window.removeEventListener("kimo-haptics", read);
  }, []);
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-2">
      <input type="checkbox" role="switch" checked={on} onChange={(e) => { setHaptics(e.target.checked); if (e.target.checked) haptic("success"); }}
        className="peer sr-only" />
      <span aria-hidden className="relative h-7 w-12 rounded-full bg-[color-mix(in_oklch,var(--ink)_14%,transparent)] transition peer-checked:bg-[var(--primary)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--link)]">
        <span className="absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform duration-300 [transition-timing-function:cubic-bezier(.3,1.5,.5,1)]" style={{ transform: on ? "translateX(20px)" : "none" }} />
      </span>
      <T>{"Vibration on tap"}</T>
    </label>
  );
}
