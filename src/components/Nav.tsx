"use client";
import { Link, T, useLocaleRouter, useT } from "@/i18n/client";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { LangSwitch } from "./LangSwitch";
import { Icon } from "./Icon";
import { useSaved } from "@/lib/saved";
import { openSearch } from "./SearchPalette";
import { haptic } from "@/lib/haptics";

// Computers: three groups instead of a long row (1 Dec 2026). Every page is still one click away:
// click a group to open its main page, or point at it to see everything inside.
type NavItem = { href: string; label: string; note: string; icon: string };
const groups: { href: string; label: string; items: NavItem[] }[] = [
  { href: "/destinations", label: "Go abroad", items: [
    { href: "/destinations", label: "Destinations", note: "16 countries, each with its own page", icon: "globe" },
    { href: "/study", label: "Study", note: "Schools, admission, student visa", icon: "study" },
    { href: "/work", label: "Work", note: "Checked offers and work permits", icon: "work" },
    { href: "/visas", label: "Visas", note: "Visa finder and documents", icon: "visa" },
    { href: "/compass", label: "Journey Compass", note: "Three taps to your way", icon: "spark" },
    { href: "/destinations/compare", label: "Compare countries", note: "Two or three, side by side", icon: "map" },
  ] },
  { href: "/tours", label: "Rwanda & travel", items: [
    { href: "/tours", label: "Tours", note: "Gorillas, Akagera, Nyungwe, Kivu", icon: "leaf" },
    { href: "/travel", label: "Travel", note: "Flights, stays and Explore Rwanda", icon: "plane" },
  ] },
  { href: "/safety", label: "Help", items: [
    { href: "/safety", label: "Safety", note: "Real offer or scam? Check here", icon: "shield" },
    { href: "/contact", label: "Contact", note: "Our team, office and WhatsApp", icon: "chat" },
    { href: "/plan", label: "Plan", note: "Tell us your plan — written price", icon: "spark" },
  ] },
];
const links = groups.flatMap((g) => g.items);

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
  const [openGroup, setOpenGroup] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  const { items: saved } = useSaved();
  const navRef = useRef<HTMLElement>(null);
  const [wave, setWave] = useState<{ n: number; x: number } | null>(null);
  const router = useLocaleRouter();

  // Liquid glass tab bar (like iOS 26): a clear lens glides between tabs when the page changes; press and slide
  // a finger along the bar and the lens follows it, magnifying the tab underneath — let go to open that tab.
  const barRef = useRef<HTMLElement>(null);
  const [lens, setLens] = useState<{ x: number; w: number; n: number; mode: "glide" | "drag" } | null>(null);
  const [over, setOver] = useState(-1);
  const [mini, setMini] = useState(false);
  const drag = useRef<{ id: number; x0: number; on: boolean; idx: number } | null>(null);
  const swallowClick = useRef(false);
  const prevPill = useRef<{ x: number; w: number } | null>(null);
  const pillBox = () => {
    const bar = barRef.current, cur = bar?.querySelector<HTMLElement>("[aria-current=page] span");
    if (!bar || !cur) return null;
    const a = bar.getBoundingClientRect(), b = cur.getBoundingClientRect();
    return { x: b.left - a.left + b.width / 2, w: b.width + 14 };
  };
  const tabAt = (clientX: number) => {
    const items = [...(barRef.current?.querySelectorAll<HTMLElement>("a[data-tab]") ?? [])];
    let best = -1, d = Infinity;
    items.forEach((el, i) => { const r = el.getBoundingClientRect(), c = Math.abs(r.left + r.width / 2 - clientX); if (c < d) { d = c; best = i; } });
    return best;
  };
  const still = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  useLayoutEffect(() => {
    const now = pillBox(), was = prevPill.current;
    prevPill.current = now;
    if (!now || !was || still() || drag.current?.on) return;
    if (Math.abs(now.x - was.x) < 4) return;
    // While the page slides, the bar is a frozen picture; start the glide once the slide has finished.
    let r = 0, t = 0, dead = false;
    const go = () => {
      if (dead) return;
      setLens((l) => ({ x: was.x, w: was.w, n: (l?.n ?? 0) + 1, mode: "glide" }));
      r = requestAnimationFrame(() => requestAnimationFrame(() => setLens((l) => l && { ...l, x: now.x, w: now.w })));
      t = window.setTimeout(() => setLens(null), 650);
    };
    const vt = (document as Document & { activeViewTransition?: { finished: Promise<unknown> } | null }).activeViewTransition;
    if (vt) vt.finished.then(go, go);
    else if (document.documentElement.dataset.dir) t = window.setTimeout(go, 480);
    else go();
    return () => { dead = true; cancelAnimationFrame(r); clearTimeout(t); };
  }, [path]);
  const onBarDown = (e: React.PointerEvent) => {
    if (still() || e.button > 0) return;
    drag.current = { id: e.pointerId, x0: e.clientX, on: false, idx: tabAt(e.clientX) };
  };
  const onBarMove = (e: React.PointerEvent) => {
    const d = drag.current, bar = barRef.current;
    if (!d || d.id !== e.pointerId || !bar) return;
    if (!d.on && Math.abs(e.clientX - d.x0) < 10) return;
    if (!d.on) { d.on = true; try { bar.setPointerCapture(e.pointerId); } catch {} }
    const a = bar.getBoundingClientRect(), w = 76;
    const x = Math.max(w / 2, Math.min(a.width - w / 2, e.clientX - a.left));
    setLens((l) => ({ x, w, n: l?.n ?? 0, mode: "drag" }));
    const i = tabAt(e.clientX);
    if (i !== d.idx) { d.idx = i; haptic("tick"); }
    setOver(i);
  };
  const onBarUp = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    if (!d.on) return;
    swallowClick.current = true; setTimeout(() => { swallowClick.current = false; }, 400);
    setOver(-1);
    const t = tabs[d.idx];
    const curIdx = tabs.findIndex((x) => barRef.current?.querySelector(`a[data-tab="${x.href}"][aria-current=page]`));
    if (t && d.idx !== curIdx) {
      const root = document.documentElement;
      root.dataset.dir = d.idx > curIdx ? "fwd" : "back";
      setTimeout(() => delete root.dataset.dir, 1200);
      haptic("tap"); router.push(t.href);
      setTimeout(() => setLens(null), 700);
    } else {
      const now = pillBox();
      if (now) setLens((l) => l && { ...l, x: now.x, w: now.w, mode: "glide" });
      setTimeout(() => setLens(null), 450);
    }
  };

  // The tab bar condenses while reading down and springs back when you scroll up (like iOS 26).
  useEffect(() => {
    let y0 = window.scrollY;
    const on = () => { const y = window.scrollY; if (y > 160 && y > y0 + 6) setMini(true); else if (y < y0 - 6 || y < 160) setMini(false); y0 = y; };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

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
  const order = ["/", ...links.map((l) => l.href).filter((h, i, a) => a.indexOf(h) === i && h !== "/plan"), "/plan"];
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
    const g = groups.find((x) => x.items.some((i) => path.startsWith(i.href)));
    const el = listRef.current?.querySelector<HTMLElement>(`[data-href="${g?.href}"]`);
    const box = el?.parentElement;
    setDrop(el && box ? { x: box.offsetLeft, w: el.offsetWidth } : null);
  }, [path]);

  return (
    <>
      <header className={`site-header fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:px-5 ${hidden ? "-translate-y-[120%]" : ""}`}>
        <nav ref={navRef} aria-label={tx("Main")} className="glass spec relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-full pl-4 pr-2">
          {wave && <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"><span key={wave.n} className="nav-ripple" style={{ left: wave.x }} /></span>}
          <span aria-hidden className="read-progress pointer-events-none absolute inset-x-8 bottom-[3px] h-[2px] rounded-full bg-[var(--gold)]" />
          <Link href="/" onClick={slide("/", order)} className="shrink-0"><Logo badge /><span className="sr-only"> <T>{"— home"}</T></span></Link>
          <div ref={listRef} className="relative hidden items-center lg:flex">
            {drop && (
              <span aria-hidden className="absolute top-1/2 h-10 -translate-y-1/2 rounded-full bg-[color-mix(in_oklch,var(--ink)_8%,transparent)] shadow-[inset_0_1px_0_var(--glass-rim)] transition-all duration-500 ease-[cubic-bezier(.3,1.4,.5,1)]"
                style={{ left: drop.x, width: drop.w }} />
            )}
            {groups.map((g) => {
              const on = g.items.some((i) => path.startsWith(i.href));
              return (
                <div key={g.href} className="nav-group relative" data-open={openGroup === g.href || undefined}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOpenGroup(g.href)} onPointerLeave={() => setOpenGroup("")}
                  onFocus={() => setOpenGroup(g.href)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenGroup(""); }}
                  onKeyDown={(e) => { if (e.key === "Escape") setOpenGroup(""); }}>
                  <Link href={g.href} data-href={g.href} onClick={slide(g.href, order)} aria-haspopup="true" aria-expanded={openGroup === g.href}
                    className={`relative inline-flex items-center gap-1 rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors ${on ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
                    <T>{g.label}</T>
                    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="nav-caret opacity-60"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </Link>
                  <div className="nav-fly glass spec" role="menu" aria-label={tx(g.label)}>
                    {g.items.map((i) => (
                      <Link key={i.href} href={i.href} role="menuitem" onClick={(e) => { setOpenGroup(""); slide(i.href, order)(e); }}
                        aria-current={path === i.href ? "page" : undefined} className="nav-fly-item">
                        <span className="clay-tile grid size-9 shrink-0 place-items-center rounded-xl text-teal-ink"><Icon name={i.icon} size={18} /></span>
                        <span className="min-w-0"><span className="block text-[15px] font-semibold text-ink"><T>{i.label}</T></span><span className="block text-[13px] text-ink-3"><T>{i.note}</T></span></span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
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
      <nav ref={barRef} aria-label={tx("Sections")} data-mini={mini || undefined} onPointerDown={onBarDown} onPointerMove={onBarMove} onPointerUp={onBarUp} onPointerCancel={() => { drag.current = null; setOver(-1); setLens(null); }}
        onDragStart={(e) => e.preventDefault()} onClickCapture={(e) => { if (swallowClick.current) { e.preventDefault(); e.stopPropagation(); } }}
        className="tabbar glass spec fixed inset-x-3 bottom-3 z-50 flex h-16 items-center justify-around rounded-[26px] px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {lens && <span key={lens.n} aria-hidden className={`liquid-lens ${lens.mode === "drag" ? "is-drag" : ""}`} style={{ left: lens.x, width: lens.w }} />}
        {tabs.map((t, ti) => {
          const on = path.startsWith(t.href);
          if (t.main) return (
            <Link key={t.href} href={t.href} data-tab={t.href} data-over={over === ti || undefined} onClick={slide(t.href, tabOrder)} aria-current={on ? "page" : undefined} className="flex min-w-14 flex-col items-center gap-0.5 px-1 text-[11px] font-semibold text-ink transition active:scale-90">
              <span className="grid size-10 place-items-center rounded-full bg-gold text-[var(--on-accent)] shadow-[0_6px_16px_color-mix(in_oklch,var(--gold)_45%,transparent)]"><Icon name={t.icon} size={20} /></span>
              <T>{t.label}</T>
            </Link>
          );
          return (
            <Link key={t.href} href={t.href} data-tab={t.href} data-over={over === ti || undefined} onClick={slide(t.href, tabOrder)} aria-current={on ? "page" : undefined}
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
