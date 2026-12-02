"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { haptic } from "@/lib/haptics";
import { ripple } from "./MotionRoot";
import { T, useT } from "@/i18n/client";

// Appearance (2 Dec 2026): the moon button opens a small glass menu with three looks.
// Blue sky (default, the soft navy / Egyptian / Stone Blue lens background), Classic cream (the look
// before 2 Dec), and Dark. The choice is remembered on this device; the boot script applies it before paint.
type Look = "sky" | "classic" | "dark";
const LOOKS: { id: Look; label: string; note: string }[] = [
  { id: "sky", label: "Blue sky", note: "The new look" },
  { id: "classic", label: "Classic cream", note: "The look before" },
  { id: "dark", label: "Dark", note: "Easy on the eyes at night" },
];

function current(): Look {
  const r = document.documentElement;
  return r.dataset.theme === "dark" ? "dark" : r.dataset.look === "classic" ? "classic" : "sky";
}

export function ThemeToggle() {
  const tx = useT();
  const [look, setLook] = useState<Look | null>(null);
  const [open, setOpen] = useState<{ x: number; y: number; up: boolean } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => setLook(current()), []);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); btn.current?.focus(); } };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", esc); addEventListener("scroll", () => setOpen(null), { once: true, passive: true });
    menu.current?.querySelector<HTMLElement>("[aria-checked=true]")?.focus();
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);

  const toggle = () => {
    haptic("tick");
    if (open) return setOpen(null);
    const r = btn.current!.getBoundingClientRect();
    const up = r.top > innerHeight * 0.6;
    setOpen({ x: Math.min(Math.max(r.left + r.width / 2, 130), innerWidth - 130), y: up ? r.top - 10 : r.bottom + 10, up });
  };

  const choose = (next: Look, e: React.MouseEvent<HTMLButtonElement>) => {
    setOpen(null);
    if (next === look) return;
    const apply = () => {
      setLook(next);
      const root = document.documentElement;
      root.setAttribute("data-theme", next === "dark" ? "dark" : "light");
      if (next === "classic") root.setAttribute("data-look", "classic"); else root.removeAttribute("data-look");
      try { localStorage.setItem("kimo-theme", next === "dark" ? "dark" : "light"); localStorage.setItem("kimo-look", next === "classic" ? "classic" : "sky"); } catch {}
    };
    haptic("tick");
    const at = e.currentTarget.getBoundingClientRect();
    setTimeout(() => ripple(at.left + at.width / 2), 120);
    const root = document.documentElement;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    // The new look spreads as a circle from the button.
    const r = btn.current!.getBoundingClientRect();
    root.style.setProperty("--vx", `${r.left + r.width / 2}px`);
    root.style.setProperty("--vy", `${r.top + r.height / 2}px`);
    root.setAttribute("data-vt", "theme");
    doc.startViewTransition(() => flushSync(apply)).finished.finally(() => root.removeAttribute("data-vt"));
  };

  return (
    <>
      <button ref={btn} onClick={toggle} aria-haspopup="menu" aria-expanded={!!open} aria-label={tx("Appearance")}
        className="grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-[color-mix(in_oklch,var(--ink)_8%,transparent)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {look === "dark" ? (
            <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>
          ) : (
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
          )}
        </svg>
      </button>
      {open && (
        <div ref={menu} role="menu" aria-label={tx("Appearance")} className="look-menu glass spec" data-up={open.up || undefined}
          style={{ left: open.x, top: open.y }}>
          <p className="look-title"><T>{"Appearance"}</T></p>
          {LOOKS.map((l) => (
            <button key={l.id} role="menuitemradio" aria-checked={look === l.id} onClick={(e) => choose(l.id, e)} className="look-item">
              <span className={`look-swatch look-${l.id}`} aria-hidden />
              <span className="min-w-0 flex-1 text-left"><span className="block text-[15px] font-semibold text-ink"><T>{l.label}</T></span><span className="block text-[12.5px] text-ink-3"><T>{l.note}</T></span></span>
              {look === l.id && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2F6A96" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
