"use client";
// Haptics map (our skill): tick = selection, tap = press, land = something arrives,
// success = double, error = triple. Only ever called from the visitor's own taps.
// Android / Huawei / Samsung: navigator.vibrate. iPhone (iOS 18+): toggling a hidden native
// <input type="checkbox" switch> through its label plays a real Taptic Engine tick.
// Desktop: nothing. Visitors can switch haptics off; the choice is remembered on this device.

export type Haptic = "tick" | "tap" | "land" | "success" | "error";
const KEY = "kimo-haptics";
const patterns: Record<Haptic, number | number[]> = { tick: 6, tap: 10, land: 16, success: [12, 60, 12], error: [20, 40, 20, 40, 20] };
const iosPulses: Record<Haptic, number> = { tick: 1, tap: 1, land: 1, success: 2, error: 3 };

let label: HTMLLabelElement | null = null;
function iosSwitch() {
  if (label || typeof document === "undefined") return label;
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.id = "kimo-haptic";
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  label = document.createElement("label");
  label.htmlFor = input.id;
  label.setAttribute("aria-hidden", "true");
  label.style.cssText = input.style.cssText = "position:fixed;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none";
  document.body.append(input, label);
  return label;
}

export function hapticsOn() {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setHaptics(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
  window.dispatchEvent(new Event("kimo-haptics"));
}

let lastOverlayTap = 0;
/** Called when a tap lands on an iPhone switch overlay, so we don't tick twice. */
export function markOverlayTap() { lastOverlayTap = Date.now(); }

const isIOS = () => typeof navigator !== "undefined" && /iP(hone|ad|od)/.test(navigator.userAgent) && !("vibrate" in navigator);

/** Feel it. Call inside a click/tap handler so the browser allows it. */
export function haptic(kind: Haptic = "tap") {
  if (typeof window === "undefined" || !hapticsOn()) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches && kind !== "error") return;
  if ("vibrate" in navigator) { navigator.vibrate(patterns[kind]); return; }
  if (isIOS()) {
    // The finger already landed on a native switch overlay (see HapticsRoot): iOS played the tick itself.
    if (Date.now() - lastOverlayTap < 600) return;
    const l = iosSwitch();
    for (let i = 0; i < iosPulses[kind]; i++) setTimeout(() => l?.click(), i * 90);
  }
}
