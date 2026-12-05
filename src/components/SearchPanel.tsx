"use client";
import { haptic } from "@/lib/haptics";
import { T, useLocaleRouter, useT } from "@/i18n/client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { destinations } from "@/content/site";
import { tours } from "@/content/tours";
import { visaInfo } from "@/content/visas";
import { Icon } from "./Icon";
import { Days } from "./Money";
import { useSwipeClose } from "@/lib/swipe";
import { TypeHint } from "./TextFx";

type Hit = { group: string; title: string; sub: string; href: string; icon?: string; flag?: string; keys: string; vars?: Record<string, string>; days?: number };

const pages: Hit[] = [
  ["Home", "/", "home", "start kigali boarding pass"],
  ["Study abroad", "/study", "study", "university school scholarship student visa ielts toefl exam"],
  ["Study in Rwanda", "/study#rwanda", "study", "rwanda university student permit"],
  ["Work abroad", "/work", "work", "job permit employer contract cv interview"],
  ["Work in Rwanda", "/work#rwanda", "work", "rwanda work permit employers hiring"],
  ["Visa finder", "/visas#finder", "visa", "which visa do i need passport check"],
  ["Visas", "/visas", "visa", "tourist business family schengen embassy documents"],
  ["Flights", "/travel#flights", "plane", "flight ticket fare airline book cheap"],
  ["Hotels & stays", "/travel#stays", "hotel", "hotel apartment accommodation stay"],
  ["Business travel", "/travel#business", "work", "company corporate ngo mission conference"],
  ["Insurance, car hire & transfers", "/travel#extras", "car", "insurance car hire airport transfer pickup"],
  ["Tours & safaris", "/tours", "leaf", "safari gorilla tour trip package"],
  ["Real offer or scam?", "/safety", "shield", "scam fake recruiter fraud check report"],
  ["Plan my journey", "/plan", "spark", "start plan apply enquiry"],
  ["My Dream Board", "/saved", "heart", "saved wishlist favourites"],
  ["Contact", "/contact", "chat", "phone whatsapp email address office remera"],
  ["Privacy", "/privacy", "doc", "data protection delete my data"],
].map(([title, href, icon, k]) => ({ group: "Pages", title, sub: href, href, icon, keys: `${title} ${k}`.toLowerCase() }));

const index: Hit[] = [
  ...pages,
  ...tours.map((t) => ({ group: "Tours", title: t.name, sub: t.style.join(" · "), days: t.days, href: `/tours/${t.slug}`, flag: t.countries[0], keys: `${t.name} ${t.summary} ${t.style.join(" ")} ${t.start} ${t.end}`.toLowerCase() })),
  ...visaInfo.map((v) => ({ group: "Visas", title: "Visa for {country}", vars: { country: v.country }, sub: v.visit, href: `/visas?to=${v.code}#finder`, flag: v.code, keys: `${v.country} visa ${v.zone ?? ""} ${v.visit} ${v.study} ${v.work}`.toLowerCase() })),
  ...destinations.map((d) => ({ group: "Destinations", title: d.country, sub: `${d.city} · ${d.currency} · ${d.language}`, href: `/plan?to=${d.code}`, flag: d.code, keys: `${d.country} ${d.city} ${d.iata} ${d.currency} ${d.language} ${d.for.join(" ")}`.toLowerCase() })),
];

function score(h: Hit, q: string) {
  const t = h.title.toLowerCase();
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.split(/\s+/).some((w) => w.startsWith(q))) return 60;
  const words = q.split(/\s+/).filter(Boolean);
  return words.every((w) => h.keys.includes(w)) ? 30 + (t.includes(q) ? 10 : 0) : 0;
}


/** Search everywhere: ⌘K / Ctrl+K or "/" — pages, tours, visas and countries. */
export function SearchPanel({ startOpen = false }: { startOpen?: boolean }) {
  const tx = useT();
  const router = useLocaleRouter();
  const [open, setOpen] = useState(startOpen);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [typing, setTyping] = useState(true); // the hint shows until the visitor starts typing
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const sheet = useSwipeClose<HTMLDivElement>(() => setOpen(false));
  // Grow out of the button that opened search (or drop from above for ⌘K).
  useLayoutEffect(() => {
    if (!open || !panel.current) return;
    const w = window as unknown as { kimoOrigin?: [number, number] };
    const r = panel.current.getBoundingClientRect();
    const [ox, oy] = w.kimoOrigin ?? [r.left + r.width / 2, r.top - 40];
    panel.current.style.setProperty("--ox", `${ox - (r.left + r.width / 2)}px`);
    panel.current.style.setProperty("--oy", `${oy - (r.top + r.height / 2)}px`);
    w.kimoOrigin = undefined;
  }, [open]);

  useEffect(() => {
    const show = () => { const w = window as unknown as { kimoQuery?: string }; const pre = w.kimoQuery ?? ""; w.kimoQuery = undefined; setOpen(true); setQ(pre); setSel(0); setTyping(!pre); };
    const key = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); show(); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("kimo-search", show);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("kimo-search", show); window.removeEventListener("keydown", key); };
  }, []);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 30); }, [open]);

  // Search works in the visitor's language too: add the translated words to every entry.
  const local = useMemo(() => index.map((h) => ({ ...h, keys: `${h.keys} ${tx(h.title, h.vars && { country: tx(h.vars.country) })} ${tx(h.sub)}`.toLowerCase() })), [tx]);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [...pages.slice(1, 7), ...index.filter((h) => h.group === "Tours").slice(0, 3)];
    return local.map((h) => ({ h, s: score(h, s) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 12).map((x) => x.h)
      .map((h, r, all) => ({ h, g: all.findIndex((o) => o.group === h.group), r })).sort((a, b) => a.g - b.g || a.r - b.r).map((x) => x.h);
  }, [q, local]);

  const go = (h: Hit) => { setOpen(false); haptic("tick"); router.push(h.href); };
  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label={tx("Search everywhere")} className="fixed inset-0 z-[80] flex items-start justify-center bg-black/55 px-3 pt-[12vh] backdrop-blur-[6px]" onMouseDown={() => setOpen(false)}>
      <div ref={sheet} className="w-full max-w-xl">
      <div className="glass w-full max-w-xl overflow-hidden rounded-[28px] !bg-[var(--card)]" onMouseDown={(e) => e.stopPropagation()} ref={panel} style={{ animation: "grow-from .46s cubic-bezier(.2,1.25,.35,1) both" }}>
        <span aria-hidden className="mx-auto mt-2 block h-1.5 w-10 rounded-full bg-[color-mix(in_oklch,var(--ink)_18%,transparent)] sm:hidden" />
        <div className="flex items-center gap-3 border-b border-line px-5">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="shrink-0 text-ink-3" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
          <span className="relative flex-1">
          <TypeHint active={!q && typing} />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); setTyping(false); }} placeholder={q ? "" : tx("Search countries, visas, tours, pages…")} aria-label={tx("Search")}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              if (e.key === "Enter" && results[sel]) go(results[sel]);
            }}
            className={`h-16 w-full bg-transparent text-[17px] outline-none placeholder:text-ink-3 ${typing && !q ? "placeholder:text-transparent" : ""}`} />
          </span>
          <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-xs text-ink-3 sm:block"><T>{"Esc"}</T></kbd>
        </div>
        <ul role="listbox" data-scroll className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-4 py-8 text-center text-ink-2"><T>{"No match. Try a country, “visa”, “gorilla” or “flight”."}</T></li>}
          {results.map((h, i) => {
            const head = i === 0 || results[i - 1].group !== h.group ? h.group : null;
            return (
              <li key={h.href + h.title}>
                {head && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[.12em] text-ink-3">{tx(q ? head : i === 0 ? "Popular" : head === "Tours" ? "Trips" : "")}</p>}
                <button role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => go(h)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${i === sel ? "bg-bg-2" : ""}`}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-bg-2 text-teal-ink">
                    {h.flag ? <span className={`fi fi-${h.flag} rounded-[2px]`} /> : <Icon name={h.icon ?? "arrow"} size={18} />}
                  </span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium">{tx(h.title, h.vars && { country: tx(h.vars.country) })}</span><span className="block truncate text-sm text-ink-3">{h.days ? <><Days n={h.days} /> · </> : null}{h.sub.split(" · ").map((x) => tx(x)).join(" · ")}</span></span>
                  {i === sel && <Icon name="arrow" size={16} className="text-ink-3" />}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="hidden items-center gap-4 border-t border-line px-5 py-2.5 text-xs text-ink-3 sm:flex">
          <span><kbd className="font-sans">↑↓</kbd> <T>{"move"}</T></span><span><kbd className="font-sans">↵</kbd> <T>{"open"}</T></span><span className="ml-auto"><T>{"⌘K / Ctrl+K anywhere"}</T></span>
        </div>
      </div>
      </div>
    </div>
  );
}
