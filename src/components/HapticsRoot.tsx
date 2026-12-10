"use client";
import { useEffect, useState } from "react";
import { T } from "@/i18n/client";
import { attachHaptics, isIOS, type HapticPattern } from "@haptics/core";
import { haptic, hapticsOn, markOverlayTap, setHaptics } from "@/lib/haptics";

// iPhone haptics that still work on iOS 26.5+ (MIT, @haptics/core by howdoiusekeyboard):
// an invisible native switch sits inside each button, so the finger itself toggles it and
// the Taptic Engine fires. Android keeps navigator.vibrate through haptic() below.
const iosPatterns: Record<string, HapticPattern> = {
  tick: [{ duration: 6, intensity: 0.5 }],
  tap: [{ duration: 10, intensity: 0.7 }],
  land: [{ duration: 16, intensity: 1 }],
  success: [{ duration: 12, intensity: 1 }, { duration: 12, intensity: 1, delay: 60 }],
  error: [{ duration: 20, intensity: 1 }, { duration: 20, intensity: 1, delay: 40 }, { duration: 20, intensity: 1, delay: 40 }],
};
const IOS_HOSTS = "button.btn, button[role=tab], button[role=radio], button[data-haptic], summary[data-haptic], .team-arrow, .team-dots button, .kcf-arrow, .pt-btn, .pt-pick, .pt-tab, .pt-side-btn, .pt-photo-face, .pt-hello-face, .pt-mini, .pt-abroad-tab, .pt-roommore, .pt-svc";

/** One listener for the whole site: every button and link-button gives a light tap when pressed. */
export function HapticsRoot() {
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return; // touch and pen only
      if ((e.target as HTMLElement)?.hasAttribute?.("data-haptic-overlay")) { markOverlayTap(); return; }
      const el = (e.target as HTMLElement)?.closest?.(".btn, [data-haptic], [role=tab], [role=radio], .fcard, .region-card, a.card, .team-arrow, .lv-btn, .lv-btn-outline, .kc-open-btn, .kc-ghost, .nav-plan, .jb-card, .kc-slide, .kc-sch, a.lv-opp, .tabbar a, .m-lv-links a, .m-link, .m-menu-btn, .hs-go, .db-tpl, .pay-opt, .kcf-btn, .kcf-arrow, .kcf-seg, .kc-panel-feat, .pt-btn, .pt-pick, .pt-tab, .pt-side-btn, .pt-badge, .pt-photo-face, .pt-hello-face, .pt-mini, .pt-abroad-tab, .pt-roommore, .pt-svc, .pt-job, .pt-svc-m");
      if (el && !(el as HTMLButtonElement).disabled) haptic(el.getAttribute("data-haptic") as never || "tap");
    };
    document.addEventListener("pointerdown", down, { passive: true });
    // iPhone only: native switch overlays, attached while the visitor keeps vibration on.
    let detach: () => void = () => {};
    const sync = () => {
      detach();
      detach = () => {};
      if (!isIOS() || !hapticsOn()) return;
      detach = attachHaptics({ selector: IOS_HOSTS, respectReducedMotion: true, getPattern: (n) => iosPatterns[n] ?? iosPatterns.tap });
    };
    const onOverlayClick = (e: Event) => { if ((e.target as HTMLElement)?.hasAttribute?.("data-haptic-overlay")) markOverlayTap(); };
    document.addEventListener("click", onOverlayClick, true);
    sync();
    window.addEventListener("kimo-haptics", sync);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("click", onOverlayClick, true);
      window.removeEventListener("kimo-haptics", sync);
      detach();
    };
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
