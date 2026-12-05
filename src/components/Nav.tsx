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
import { useAccount } from "@/lib/supabase";

// Computers: every link visible, ordered by category (abroad → Rwanda → help), a hairline between
// categories. Nothing hidden in menus (1 Dec 2026).
// Opportunities is the one group: jobs plus a portal for each kind of person.
type Sub = { href: string; label: string; note: string; icon: string };
type NavItem = { href: string; label: string; group?: Sub[] };
const cats: { label: string; items: NavItem[] }[] = [
  { label: "Go abroad", items: [
    { href: "/destinations", label: "Destinations" },
    { href: "/study", label: "Study" },
    { href: "/visas", label: "Visas" },
  ] },
  { label: "Opportunities", items: [
    { href: "/opportunities", label: "Opportunities", group: [
      { href: "/work", label: "Jobs abroad", note: "Checked offers and work permits", icon: "work" },
      { href: "/portal/jobseeker", label: "Jobseekers portal", note: "Your profile and every step", icon: "users" },
      { href: "/portal/employer", label: "Employers portal", note: "Hire through KIMO — opening soon", icon: "doc" },
      { href: "/portal/partner", label: "Partners portal", note: "Schools and agencies — opening soon", icon: "globe" },
    ] },
  ] },
  { label: "Rwanda & travel", items: [
    { href: "/tours", label: "Tours" },
    { href: "/travel", label: "Travel" },
  ] },
  { label: "Help", items: [{ href: "/safety", label: "Safety" }] },
];
// Computers (5 Dec 2026, the user's own Lovable structure): a short, calm menu; everything else sits under "More".
const top: NavItem[] = [
  { href: "/work", label: "Work" },
  { href: "/study", label: "Study" },
  { href: "/destinations", label: "Live & Relocate" },
  { href: "/tours", label: "Rwanda" },
  { href: "/portal/employer", label: "For Employers" },
  { href: "#more", label: "More", group: [
    { href: "/visas", label: "Visas", note: "Tourist, business and family visits", icon: "visa" },
    { href: "/opportunities", label: "Opportunities", note: "Jobs and every portal in one place", icon: "spark" },
    { href: "/portal/jobseeker", label: "Jobseekers portal", note: "Your profile and every step", icon: "users" },
    { href: "/portal/partner", label: "Partners portal", note: "Schools and agencies — opening soon", icon: "globe" },
    { href: "/travel", label: "Flights & stays", note: "Tickets, hotels and apartments", icon: "plane" },
    { href: "/safety", label: "Scam shield", note: "Real offer or a trap? Check it free", icon: "shield" },
    { href: "/compass", label: "Journey Compass", note: "Not sure where to start?", icon: "map" },
  ] },
];
const topOwner = (path: string) => top.find((i) => [i, ...(i.group ?? [])].some((x) => x.href !== "#more" && (path === x.href || path.startsWith(x.href + "/"))));
const links = cats.flatMap((c) => c.items.flatMap((i) => [i, ...(i.group ?? [])]));
const owner = (path: string) => cats.flatMap((c) => c.items).find((i) => [i, ...(i.group ?? [])].some((x) => path === x.href || path.startsWith(x.href + "/")));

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
  const [openGroup, setOpenGroup] = useState("");
  const [sheet, setSheet] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const me = useAccount();
  const [drop, setDrop] = useState<{ x: number; w: number } | null>(null);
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

  // Phones: the menu closes when the page changes or on Escape; the page stays still behind it.
  useEffect(() => { setSheet(false); }, [path]);
  useEffect(() => {
    if (!sheet) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(false); };
    const html = document.documentElement; html.classList.add("m-locked");
    addEventListener("keydown", k);
    return () => { removeEventListener("keydown", k); html.classList.remove("m-locked"); };
  }, [sheet]);

  // Navbar tucks away while reading down, returns on scroll up (computers only; on phones it stays put).
  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setHidden(y > 120 && y > last.current + 4);
      if (y < last.current - 4 || y < 120) setHidden(false);
      last.current = y;
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Glass droplet glides under the active link.
  useLayoutEffect(() => {
    const hit = topOwner(path);
    const el = listRef.current?.querySelector<HTMLElement>(`[data-href="${hit?.href}"]`);
    const list = listRef.current;
    if (!el || !list) { setDrop(null); return; }
    const r = el.getBoundingClientRect(), lr = list.getBoundingClientRect();
    setDrop({ x: r.left - lr.left, w: r.width });
  }, [path]);

  return (
    <>
      <header className={`site-header fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:px-5 ${hidden && !sheet ? "lg:-translate-y-[120%]" : ""}`} data-sheet={sheet || undefined} data-top={(!scrolled && !sheet && /^\/(fr|rw)?\/?$/.test(path)) || undefined}>
        <nav ref={navRef} aria-label={tx("Main")} className="glass spec relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-full pl-4 pr-2">
          {wave && <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"><span key={wave.n} className="nav-ripple" style={{ left: wave.x }} /></span>}
          <span aria-hidden className="read-progress pointer-events-none absolute inset-x-8 bottom-[3px] h-[2px] rounded-full bg-[var(--gold)]" />
          <Link href="/" onClick={slide("/", order)} className="shrink-0"><Logo badge /><span className="sr-only"> <T>{"— home"}</T></span></Link>
          <div ref={listRef} className="relative hidden items-center lg:flex">
            {drop && (
              <span aria-hidden className="nav-drop absolute top-1/2 h-10 -translate-y-1/2 rounded-full transition-all duration-500 ease-[cubic-bezier(.3,1.4,.5,1)]"
                style={{ left: drop.x, width: drop.w }} />
            )}
            {top.map((i) => {
              const on = topOwner(path)?.href === i.href;
              const cls = `relative inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-2.5 text-[15px] font-medium transition-colors 2xl:px-4 ${on ? "text-ink" : "text-ink-2 hover:text-ink"}`;
              if (!i.group) return (
                <Link key={i.href} href={i.href} data-href={i.href} onClick={slide(i.href, order)} aria-current={on ? "page" : undefined} className={cls}><T>{i.label}</T></Link>
              );
              return (
                <div key={i.href} className="nav-group relative" data-open={openGroup === i.href || undefined}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOpenGroup(i.href)} onPointerLeave={() => setOpenGroup("")}
                  onFocus={() => setOpenGroup(i.href)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenGroup(""); }}
                  onKeyDown={(e) => { if (e.key === "Escape") setOpenGroup(""); }}>
                  <button type="button" data-href={i.href} aria-haspopup="true" aria-expanded={openGroup === i.href} onClick={() => setOpenGroup(openGroup === i.href ? "" : i.href)} className={cls}>
                    <T>{i.label}</T>
                    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="nav-caret opacity-60"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                  <div className="nav-fly glass spec" role="menu" aria-label={tx(i.label)}>
                    {i.group.map((s) => (
                      <Link key={s.href} href={s.href} role="menuitem" onClick={(e) => { setOpenGroup(""); slide(s.href, order)(e); }}
                        aria-current={path === s.href ? "page" : undefined} className="nav-fly-item">
                        <span className="clay-tile grid size-9 shrink-0 place-items-center rounded-xl text-teal-ink"><Icon name={s.icon} size={18} /></span>
                        <span className="min-w-0"><span className="block text-[15px] font-semibold text-ink"><T>{s.label}</T></span><span className="block text-[13px] text-ink-3"><T>{s.note}</T></span></span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="hidden shrink-0 items-center sm:gap-1 lg:flex">
            <button onClick={openSearch} aria-label={tx("Search everywhere")}
              className="grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-[color-mix(in_oklch,var(--ink)_8%,transparent)] xl:flex xl:h-10 xl:w-auto xl:gap-2 xl:bg-bg-2 xl:px-3.5 xl:text-sm xl:text-ink-3">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
              <span className="hidden xl:inline"><T>{"Search"}</T></span><kbd className="hidden rounded border border-line px-1 text-[11px] xl:inline"><T>{"⌘K"}</T></kbd>
            </button>
            <Link href="/saved" aria-label={`Dream Board, ${saved.length} saved`} className="relative grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-[color-mix(in_oklch,var(--ink)_8%,transparent)]">
              <Icon name="heart" size={20} />
              {saved.length > 0 && <span key={saved.length} className="tnum absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-[var(--on-accent)]" style={{ animation: "pop .4s cubic-bezier(.3,1.8,.5,1) both" }}><T>{saved.length}</T></span>}
            </Link>
            <span className="mr-1 hidden min-[2000px]:block"><LangSwitch compact /></span>
            <span className="hidden min-[380px]:block"><ThemeToggle /></span>
            {me ? (
              <Link href="/portal/jobseeker" aria-label={tx("My account")} className="join-nav join-nav-me">
                <span className="grid size-8 place-items-center rounded-full bg-[var(--sand,#D9C9B2)] text-[12px] font-bold text-[#03203D]">{String(me.user_metadata?.full_name || me.email || "?").split(/\s+/).map((s: string) => s[0]).join("").slice(0, 2).toUpperCase()}</span>
                <span className="hidden 2xl:inline"><T>{"My account"}</T></span>
              </Link>
            ) : (
              <Link href="/join" className="join-nav"><Icon name="users" size={18} /><span className="hidden xl:inline"><T>{"Join"}</T></span><span className="sr-only xl:hidden"><T>{"Join"}</T></span></Link>
            )}
            <Link href="/plan" onClick={slide("/plan", order)} className="nav-plan ml-1 hidden whitespace-nowrap sm:inline-flex"><T>{"Plan my journey"}</T><Icon name="arrow" size={15} className="-rotate-45" /></Link>
          </div>
          {/* phones & tablets: everything from the top bar lives behind one button */}
          <button type="button" onClick={() => { setSheet(!sheet); haptic("tap"); }} aria-expanded={sheet} aria-controls="m-sheet" aria-label={tx(sheet ? "Close menu" : "Menu")} className="m-menu-btn lg:hidden">
            {saved.length > 0 && !sheet && <span aria-hidden className="m-dot" />}
            <span className="m-burger" aria-hidden><i /><i /></span>
          </button>
        </nav>
        <div id="m-sheet" className="m-sheet lg:hidden" data-open={sheet || undefined} inert={!sheet}>
          <div className="m-sheet-in">
            <button type="button" className="m-search" onClick={() => { setSheet(false); openSearch(); }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
              <T>{"Search everywhere"}</T>
            </button>
            {cats.map((c) => (
              <section key={c.label} className="m-cat" aria-label={tx(c.label)}>
                <p className="m-cat-h"><T>{c.label}</T></p>
                {c.items.map((i) => i.group ? (
                  <div key={i.href} className="m-group">
                    {i.group.map((s) => (
                      <Link key={s.href} href={s.href} aria-current={path === s.href ? "page" : undefined} className="m-link m-link-sub">
                        <span className="clay-tile grid size-9 shrink-0 place-items-center rounded-xl text-teal-ink"><Icon name={s.icon} size={18} /></span>
                        <span className="min-w-0"><span className="block font-semibold"><T>{s.label}</T></span><span className="block text-[13px] text-ink-3"><T>{s.note}</T></span></span>
                      </Link>
                    ))}
                    <Link href={i.href} className="m-link m-more"><T>{"All opportunities"}</T><Icon name="arrow" size={16} /></Link>
                  </div>
                ) : (
                  <Link key={i.href} href={i.href} aria-current={owner(path)?.href === i.href ? "page" : undefined} className="m-link"><T>{i.label}</T><Icon name="arrow" size={16} /></Link>
                ))}
              </section>
            ))}
            <div className="m-tools">
              <Link href="/saved" className="m-tool"><Icon name="heart" size={19} /><span><T>{"Dream Board"}</T></span>{saved.length > 0 && <b className="tnum">{saved.length}</b>}</Link>
              <span className="m-tool m-tool-plain"><ThemeToggle /></span>
              <span className="m-tool m-tool-plain"><LangSwitch compact /></span>
            </div>
            <div className="m-actions">
              {me ? <Link href="/portal/jobseeker" className="btn btn-ghost flex-1 justify-center"><Icon name="users" size={18} /><T>{"My account"}</T></Link>
                : <Link href="/join" className="btn btn-ghost flex-1 justify-center"><Icon name="users" size={18} /><T>{"Join"}</T></Link>}
              <Link href="/plan" className="btn btn-primary flex-1 justify-center"><T>{"Plan my journey"}</T></Link>
            </div>
          </div>
        </div>
      </header>
      {sheet && <button type="button" aria-label={tx("Close menu")} className="m-scrim lg:hidden" onClick={() => setSheet(false)} />}

      {/* Phones: thumb-reach tab bar */}
      <nav ref={barRef} data-haze aria-label={tx("Sections")} data-mini={mini || undefined} onPointerDown={onBarDown} onPointerMove={onBarMove} onPointerUp={onBarUp} onPointerCancel={() => { drag.current = null; setOver(-1); setLens(null); }}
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
