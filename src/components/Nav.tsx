"use client";
import { Link, T, useT } from "@/i18n/client";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { LangSwitch } from "./LangSwitch";
import { Icon } from "./Icon";
import { useSaved } from "@/lib/saved";
import { openSearch } from "./SearchPalette";
import { haptic } from "@/lib/haptics";

const links = [
  { href: "/study", label: "Study" },
  { href: "/work", label: "Work" },
  { href: "/visas", label: "Visas" },
  { href: "/travel", label: "Travel" },
  { href: "/tours", label: "Tours" },
  { href: "/safety", label: "Safety" },
];

// Phones & tablets: the logo is Home, so the centre slot goes to the main action.
const tabs = [
  { href: "/study", label: "Study", icon: "study" },
  { href: "/work", label: "Work", icon: "work" },
  { href: "/plan", label: "Plan", icon: "spark", main: true },
  { href: "/visas", label: "Visas", icon: "visa" },
  { href: "/travel", label: "Travel", icon: "plane" },
];

export function Nav() {
  const tx = useT();
  const path = usePathname();
  const [hidden, setHidden] = useState(false);
  const [drop, setDrop] = useState<{ x: number; w: number } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  const { items: saved } = useSaved();
  const navRef = useRef<HTMLElement>(null);
  const [wave, setWave] = useState<{ n: number; x: number } | null>(null);

  // R: a light ripple runs through the glass menu when the theme or language changes.
  useEffect(() => {
    const play = (x?: number) => {
      const r = navRef.current?.getBoundingClientRect();
      if (!r) return;
      const px = x === undefined || x < r.left || x > r.right ? r.width / 2 : x - r.left;
      setWave((w) => ({ n: (w?.n ?? 0) + 1, x: px }));
    };
    const on = (e: Event) => play((e as CustomEvent<{ x?: number }>).detail?.x);
    window.addEventListener("kimo-ripple", on);
    try { if (sessionStorage.getItem("kimo-ripple")) { sessionStorage.removeItem("kimo-ripple"); setTimeout(() => play(), 350); } } catch {}
    return () => window.removeEventListener("kimo-ripple", on);
  }, []);

  // M: pages slide in the direction you move along the menu (left to right = forward).
  const order = ["/", ...links.map((l) => l.href), "/plan"];
  const tabOrder = ["/", ...tabs.map((t) => t.href)];
  const slide = (href: string, list: string[]) => (e: React.MouseEvent) => {
    // Z: tap the tab you are already on → glide back to the top, like a phone app.
    if (href !== "/" && path === href && scrollY > 40) { e.preventDefault(); haptic("tick"); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
    const at = (p: string) => list.reduce((best, h, i) => (h === "/" ? p === "/" : p.startsWith(h)) ? i : best, -1);
    const a = at(path), b = at(href);
    if (a < 0 || b < 0 || a === b) return;
    const root = document.documentElement;
    root.dataset.dir = b > a ? "fwd" : "back";
    clearTimeout((window as unknown as { kimoDir?: number }).kimoDir);
    (window as unknown as { kimoDir?: number }).kimoDir = window.setTimeout(() => delete root.dataset.dir, 1200);
  };

  // Navbar tucks away while reading down, returns on scroll up.
  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      setHidden(y > 120 && y > last.current + 4);
      if (y < last.current - 4 || y < 120) setHidden(false);
      last.current = y;
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Glass droplet glides under the active link.
  useLayoutEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-href="${links.find((l) => path.startsWith(l.href))?.href}"]`);
    setDrop(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
  }, [path]);

  return (
    <>
      <header className={`site-header fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:px-5 ${hidden ? "-translate-y-[120%]" : ""}`}>
        <nav ref={navRef} aria-label={tx("Main")} className="glass relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-full pl-4 pr-2">
          {wave && <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"><span key={wave.n} className="nav-ripple" style={{ left: wave.x }} /></span>}
          <span aria-hidden className="read-progress pointer-events-none absolute inset-x-8 bottom-[3px] h-[2px] rounded-full bg-[var(--gold)]" />
          <Link href="/" onClick={slide("/", order)} className="shrink-0"><Logo /><span className="sr-only"> <T>{"— home"}</T></span></Link>
          <div ref={listRef} className="relative hidden items-center lg:flex">
            {drop && (
              <span aria-hidden className="absolute top-1/2 h-10 -translate-y-1/2 rounded-full bg-[color-mix(in_oklch,var(--ink)_8%,transparent)] shadow-[inset_0_1px_0_var(--glass-rim)] transition-all duration-500 ease-[cubic-bezier(.3,1.4,.5,1)]"
                style={{ left: drop.x, width: drop.w }} />
            )}
            {links.map((l) => (
              <Link key={l.href} href={l.href} data-href={l.href} onClick={slide(l.href, order)}
                className={`relative rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors ${path.startsWith(l.href) ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
                <T>{l.label}</T>
              </Link>
            ))}
          </div>
          <div className="flex shrink-0 items-center sm:gap-1">
            <button onClick={openSearch} aria-label={tx("Search everywhere")}
              className="grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-[color-mix(in_oklch,var(--ink)_8%,transparent)] xl:flex xl:h-10 xl:w-auto xl:gap-2 xl:bg-bg-2 xl:px-3.5 xl:text-sm xl:text-ink-3">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
              <span className="hidden xl:inline"><T>{"Search"}</T></span><kbd className="hidden rounded border border-line px-1 text-[11px] xl:inline"><T>{"⌘K"}</T></kbd>
            </button>
            <Link href="/saved" aria-label={`Dream Board, ${saved.length} saved`} className="relative grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-[color-mix(in_oklch,var(--ink)_8%,transparent)]">
              <Icon name="heart" size={20} />
              {saved.length > 0 && <span key={saved.length} className="tnum absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-[var(--on-accent)]" style={{ animation: "pop .4s cubic-bezier(.3,1.8,.5,1) both" }}><T>{saved.length}</T></span>}
            </Link>
            <span className="mr-1 hidden 2xl:block"><LangSwitch compact /></span>
            <span className="hidden min-[380px]:block"><ThemeToggle /></span>
            <Link href="/plan" onClick={slide("/plan", order)} className="btn btn-primary ml-1 hidden whitespace-nowrap sm:inline-flex"><span className="lg:hidden 2xl:inline"><T>{"Plan my journey"}</T></span><span className="hidden lg:inline 2xl:hidden"><T>{"Plan"}</T></span></Link>
          </div>
        </nav>
      </header>

      {/* Phones: thumb-reach tab bar */}
      <nav aria-label={tx("Sections")} className="tabbar glass fixed inset-x-3 bottom-3 z-50 flex h-16 items-center justify-around rounded-[26px] px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map((t) => {
          const on = path.startsWith(t.href);
          if (t.main) return (
            <Link key={t.href} href={t.href} onClick={slide(t.href, tabOrder)} aria-current={on ? "page" : undefined} className="flex min-w-14 flex-col items-center gap-0.5 px-1 text-[11px] font-semibold text-ink transition active:scale-90">
              <span className="grid size-10 place-items-center rounded-full bg-gold text-[var(--on-accent)] shadow-[0_6px_16px_color-mix(in_oklch,var(--gold)_45%,transparent)]"><Icon name={t.icon} size={20} /></span>
              <T>{t.label}</T>
            </Link>
          );
          return (
            <Link key={t.href} href={t.href} onClick={slide(t.href, tabOrder)} aria-current={on ? "page" : undefined}
              className={`flex min-w-14 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-medium transition active:scale-90 ${on ? "text-ink" : "text-ink-2"}`}>
              <span className={`grid h-7 w-11 place-items-center rounded-full transition ${on ? "tab-pill bg-[color-mix(in_oklch,var(--sand)_70%,transparent)]" : ""}`}>
                <Icon name={t.icon} size={21} />
              </span>
              <T>{t.label}</T>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
