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
import gsap from "gsap";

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
// Computers (11 Dec 2026, the boss): five main links. Jobs/gigs, Abroad (drop-down), Visa assistance,
// KIMO Travel (flights, hotels, stays — assisted travel), FAQs, About us. Plan keeps its button on the right.
const top: NavItem[] = [
  { href: "/jobs", label: "Jobs / Gigs", group: [
    { href: "/jobs", label: "Jobs in Rwanda", note: "Checked jobs with time left", icon: "work" },
    { href: "/jobs#gigs", label: "Gigs & short work", note: "Day work and short contracts", icon: "spark" },
    { href: "/jobs/abroad", label: "Jobs abroad", note: "Checked offers & work permits", icon: "globe" },
    { href: "/portal/jobseeker", label: "My jobseeker account", note: "Profile, applications, messages", icon: "users" },
    { href: "/portal/employer", label: "For employers", note: "Hire through KIMO", icon: "doc" },
  ] },
  { href: "/work", label: "Abroad", group: [
    { href: "/study", label: "Study abroad", note: "Universities & scholarships", icon: "study" },
    { href: "/work", label: "Work abroad", note: "Permits & checked offers", icon: "work" },
    { href: "/relocate", label: "Live & relocate", note: "Move with the papers right", icon: "home" },
    { href: "/destinations", label: "Destinations", note: "Every country we cover", icon: "globe" },
    { href: "/documents", label: "Documents assistance", note: "Visa, passport, CV & every paper", icon: "doc" },
  ] },
  { href: "/visas", label: "Visa assistance" },
  { href: "/travel", label: "KIMO Travel", group: [
    { href: "/travel#flights", label: "Flights", note: "Real fares, team-booked", icon: "plane" },
    { href: "/travel#stays", label: "Hotels & stays", note: "Rooms checked before you pay", icon: "hotel" },
    { href: "/tours", label: "Tours & safaris", note: "Rwanda trips & gorilla treks", icon: "leaf" },
    { href: "/travel#extras", label: "Insurance & transfers", note: "The small things that save a trip", icon: "shield" },
  ] },
  { href: "/#faq", label: "FAQs" },
  { href: "/#team", label: "About us" },
];
const topOwner = (path: string) => top.find((i) => {
  const base = i.href.split("#")[0];
  return (base && base !== "/" && (path === base || path.startsWith(base + "/"))) || i.group?.some((g) => { const gb = g.href.split("#")[0]; return gb && (path === gb || path.startsWith(gb + "/")); });
});
const links = cats.flatMap((c) => c.items.flatMap((i) => [i, ...(i.group ?? [])]));
const owner = (path: string) => cats.flatMap((c) => c.items).find((i) => [i, ...(i.group ?? [])].some((x) => path === x.href || path.startsWith(x.href + "/")));

// Phones & tablets: the logo is Home, so the centre slot goes to the main action.
// 11 Dec 2026 (the boss): Abroad holds study, work, live and travel — one tab. Jobs/gigs and KIMO Travel join it.
const tabs = [
  { href: "/jobs", label: "Jobs / Gigs", icon: "work" },
  { href: "/work", label: "Abroad", icon: "globe" },
  { href: "/plan", label: "Plan", icon: "spark", main: true },
  { href: "/visas", label: "Visas", icon: "visa" },
  { href: "/travel", label: "KIMO Travel", icon: "plane" },
];

export function Nav() {
  const tx = useT();
  const path = usePathname();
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

  // GSAP on the phone menu only: rows rise in turn when the menu opens,
  // and the light/dark toggle drops in below the menu button on a full open.
  // Reduced motion gets no GSAP and no inline styles are left behind.
  const sheetRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!sheet) return;
    const root = sheetRef.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".m-sheet-in > *", { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.05, ease: "power3.out", clearProps: "opacity,transform" });
    }, root);
    return () => ctx.revert();
  }, [sheet]);
  useEffect(() => {
    const el = dropRef.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { opacity: 0, y: -14, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, delay: 0.45, ease: "back.out(1.6)", clearProps: "opacity,transform" });
    });
    return () => ctx.revert();
  }, []);

  // The navbar stays fixed and visible at all times. `scrolled` only changes its look:
  // clear over the home photo at the top, solid once the page has moved.
  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      last.current = y;
    };
    on();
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
      <header className="site-header fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5" data-sheet={sheet || undefined} data-home={(/^\/(fr|rw)?\/?$/.test(path) && !scrolled) || undefined}>
        <nav ref={navRef} aria-label={tx("Main")} className="glass spec relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-full pl-4 pr-2">
          {wave && <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"><span key={wave.n} className="nav-ripple" style={{ left: wave.x }} /></span>}
          <span aria-hidden className="read-progress pointer-events-none absolute inset-x-8 bottom-[3px] h-[2px] rounded-full bg-[var(--gold)]" />
          <Link href="/" onClick={slide("/", order)} className="shrink-0"><Logo badge /><span className="sr-only"> <T>{"— home"}</T></span></Link>
          <div ref={listRef} className="lv-links absolute left-1/2 hidden -translate-x-1/2 items-center lg:flex">
            {top.map((i) => {
              const on = topOwner(path)?.href === i.href;
              if (!i.group) return <Link key={i.href} href={i.href} data-href={i.href} onClick={slide(i.href, order)} aria-current={on ? "page" : undefined}><T>{i.label}</T></Link>;
              return (
                <span key={i.href} className="nv-group" data-open={openGroup === i.href || undefined}>
                  <Link href={i.href} data-href={i.href} onMouseEnter={() => setOpenGroup(i.href)} onFocus={() => setOpenGroup(i.href)}
                    onClick={(e) => { if (openGroup === i.href && !e.metaKey && !e.ctrlKey) { e.preventDefault(); setOpenGroup(""); } else slide(i.href, order)(e); }}
                    aria-expanded={openGroup === i.href} aria-current={on ? "page" : undefined}>
                    <T>{i.label}</T><Icon name="chevron" size={13} strokeWidth={2.5} className="nv-chev" />
                  </Link>
                  <span className="nv-menu" role="menu" onMouseLeave={() => openGroup === i.href && setOpenGroup("")}>
                    {i.group.map((g) => (
                      <Link key={g.href + g.label} href={g.href} role="menuitem" onClick={() => { setOpenGroup(""); slide(g.href, order); }}>
                        <span className="nv-mi-icon"><Icon name={g.icon} size={17} /></span>
                        <span className="nv-mi-text"><b><T>{g.label}</T></b><small><T>{g.note}</T></small></span>
                        <Icon name="arrow" size={15} className="nv-mi-arrow" />
                      </Link>
                    ))}
                  </span>
                </span>
              );
            })}
          </div>
          <div className="hidden shrink-0 items-center sm:gap-1 lg:flex">
            <button onClick={openSearch} aria-label={tx("Search everywhere")}
              className="grid size-10 place-items-center rounded-full text-ink-2 transition hover:text-ink active:scale-90">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
              
            </button>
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
          {/* phones & tablets: Join / My account sits on the right of the menu button.
              The light/dark toggle floats below the menu button (about 2 cm from its centre) and drops in with GSAP. */}
          <div className="m-right lg:hidden">
            <button type="button" onClick={() => { setSheet(!sheet); haptic("tap"); }} aria-expanded={sheet} aria-controls="m-sheet" aria-label={tx(sheet ? "Close menu" : "Menu")} className="m-menu-btn">
              {saved.length > 0 && !sheet && <span aria-hidden className="m-dot" />}
              <span className="m-burger" aria-hidden><i /><i /></span>
            </button>
            {me ? (
              <Link href="/portal/jobseeker" aria-label={tx("My account")} className="m-account">
                <span className="m-account-initials">{String(me.user_metadata?.full_name || me.email || "?").split(/\s+/).map((s: string) => s[0]).join("").slice(0, 2).toUpperCase()}</span>
              </Link>
            ) : (
              <Link href="/join" aria-label={tx("Join")} className="m-account"><Icon name="users" size={20} /><span className="sr-only"><T>{"Join"}</T></span></Link>
            )}
            <span ref={dropRef} className="m-theme-drop"><ThemeToggle /></span>
          </div>
        </nav>
      </header>
      {/* The panel lives OUTSIDE the header on purpose: the header has a backdrop blur, and a blur makes
          it the containing block for fixed children — the panel then opened at -696px, mostly off screen. */}
      <div id="m-sheet" ref={sheetRef} className="m-sheet lg:hidden" data-open={sheet || undefined} inert={!sheet}>
          <div className="m-sheet-in">
            <div className="m-lv-head"><Logo /><p><T>{"Work, study, and live without borders."}</T></p></div>
            <nav className="m-lv-links" aria-label={tx("Mobile navigation")}>
              {top.map((i, n) => (
                <Link key={i.href} href={i.href} aria-current={topOwner(path)?.href === i.href ? "page" : undefined}><span><T>{i.label}</T></span><small>0{n + 1}</small></Link>
              ))}
            </nav>
            <Link href="/plan" className="m-lv-plan"><T>{"Plan my journey"}</T><Icon name="arrow" size={16} className="-rotate-45" /></Link>
            <button type="button" className="m-search" onClick={() => { setSheet(false); openSearch(); }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
              <T>{"Search everywhere"}</T>
            </button>
            <div className="m-groups">
              <section className="m-cat" aria-label={tx("Jobs / Gigs")}>
                <p className="m-cat-h"><T>{"Jobs / Gigs"}</T></p>
                <Link href="/jobs" className="m-link">Jobs in Rwanda<Icon name="arrow" size={16} /></Link>
                <Link href="/jobs/abroad" className="m-link">Jobs abroad<Icon name="arrow" size={16} /></Link>
                <Link href="/portal/jobseeker" className="m-link">Jobseekers portal<Icon name="arrow" size={16} /></Link>
                <Link href="/portal/employer" className="m-link">For employers<Icon name="arrow" size={16} /></Link>
              </section>
              <section className="m-cat" aria-label={tx("Go abroad")}>
                <p className="m-cat-h"><T>{"Go abroad"}</T></p>
                <Link href="/study" aria-current={path === "/study" ? "page" : undefined} className="m-link">Study abroad<Icon name="arrow" size={16} /></Link>
                <Link href="/work" aria-current={path === "/work" ? "page" : undefined} className="m-link">Work abroad<Icon name="arrow" size={16} /></Link>
                <Link href="/relocate" aria-current={path === "/relocate" ? "page" : undefined} className="m-link">Live & relocate<Icon name="arrow" size={16} /></Link>
                <Link href="/destinations" aria-current={path === "/destinations" ? "page" : undefined} className="m-link">Destinations<Icon name="arrow" size={16} /></Link>
                <Link href="/documents" aria-current={path === "/documents" ? "page" : undefined} className="m-link">Documents assistance<Icon name="arrow" size={16} /></Link>
              </section>
              <section className="m-cat" aria-label={tx("Assistance")}>
                <p className="m-cat-h"><T>{"Assistance"}</T></p>
                <Link href="/visas" aria-current={path === "/visas" ? "page" : undefined} className="m-link">Visa assistance<Icon name="arrow" size={16} /></Link>
                <Link href="/travel" aria-current={path === "/travel" ? "page" : undefined} className="m-link">KIMO Travel<Icon name="arrow" size={16} /></Link>
                <Link href="/travel#flights" className="m-link">Flights<Icon name="arrow" size={16} /></Link>
                <Link href="/travel#stays" className="m-link">Hotels & stays<Icon name="arrow" size={16} /></Link>
                <Link href="/tours" className="m-link">Tours & safaris<Icon name="arrow" size={16} /></Link>
              </section>
              <section className="m-cat" aria-label={tx("Help")}>
                <p className="m-cat-h"><T>{"Help"}</T></p>
                <Link href="/#faq" className="m-link">FAQs<Icon name="arrow" size={16} /></Link>
                <Link href="/#team" className="m-link">About us<Icon name="arrow" size={16} /></Link>
                <Link href="/safety" aria-current={path === "/safety" ? "page" : undefined} className="m-link">Safety<Icon name="arrow" size={16} /></Link>
              </section>
              <section className="m-cat" aria-label={tx("Rwanda & travel")}>
                <p className="m-cat-h"><T>{"Rwanda & travel"}</T></p>
                <Link href="/tours" aria-current={path === "/tours" ? "page" : undefined} className="m-link">Tours<Icon name="arrow" size={16} /></Link>
                <Link href="/travel" aria-current={path === "/travel" ? "page" : undefined} className="m-link">Travel<Icon name="arrow" size={16} /></Link>
                <Link href="/safety" aria-current={path === "/safety" ? "page" : undefined} className="m-link">Safety<Icon name="arrow" size={16} /></Link>
              </section>
            </div>
            <div className="m-tools">
              <Link href="/saved" className="m-tool"><Icon name="heart" size={19} /><span><T>{"Dream Board"}</T></span>{saved.length > 0 && <b className="tnum">{saved.length}</b>}</Link>
              <span className="m-tool m-tool-plain"><LangSwitch compact /></span>
            </div>
          </div>
        </div>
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
