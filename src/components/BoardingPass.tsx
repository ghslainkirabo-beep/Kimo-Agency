"use client";
import { haptic } from "@/lib/haptics";
import { T, useLang, useLocaleRouter, useT } from "@/i18n/client";
import { useEffect, useId, useState } from "react";
import { destinations, purposes, type Purpose } from "@/content/site";
import { clock, vsKigali } from "@/lib/time";
import { Icon } from "./Icon";

const RW_MONTHS = ["Mutarama", "Gashyantare", "Werurwe", "Mata", "Gicurasi", "Kamena", "Nyakanga", "Kanama", "Nzeri", "Ukwakira", "Ugushyingo", "Ukuboza"];

function months(loc: string) {
  const out: { v: string; l: string }[] = [];
  const d = new Date(); d.setDate(1);
  for (let i = 0; i < 18; i++) {
    out.push({ v: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, l: loc === "rw-RW" ? `${RW_MONTHS[d.getMonth()]} ${d.getFullYear()}` : d.toLocaleDateString(loc, { month: "short", year: "numeric" }) });
    d.setMonth(d.getMonth() + 1);
  }
  return out;
}

/** The hero: plan your journey as a boarding pass. */
export function BoardingPass() {
  const tx = useT();
  const lang = useLang();
  const router = useLocaleRouter();
  const id = useId();
  const [to, setTo] = useState(0);
  const [why, setWhy] = useState<Purpose>("study");
  const [when, setWhen] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [flight, setFlight] = useState(0); // bump to replay the plane
  const [list, setList] = useState<{ v: string; l: string }[]>([]);
  const d = destinations[to];

  useEffect(() => {
    setNow(new Date());
    setList(months(lang === "fr" ? "fr-FR" : lang === "rw" ? "rw-RW" : "en-GB"));
    const t = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(t);
  }, [lang]);

  const pick = (i: number) => { setTo(i); setFlight((f) => f + 1); haptic("tick"); };
  const go = () => {
    const q = new URLSearchParams({ to: d.code, for: why });
    if (when) q.set("when", when);
    router.push(`/plan?${q}`);
  };
  const pIdx = purposes.findIndex((p) => p.id === why);

  return (
    <div className="relative mx-auto w-full max-w-5xl" style={{ animation: "pop .8s .15s cubic-bezier(.3,1.3,.5,1) both" }}>
      <div className="card relative grid grid-cols-1 overflow-hidden md:grid-cols-[minmax(0,1fr)_auto_280px]">
        {/* Main ticket */}
        <div className="min-w-0 p-5 sm:p-8">
          <div className="flex items-center justify-between">
            <p className="eyebrow"><T>{"Boarding pass · your plan"}</T></p>
            <span className="chip hidden sm:inline-flex"><Icon name="plane" size={14} /> <T>{"KIMO 001"}</T></span>
          </div>

          {/* Route */}
          <div className="mt-6 grid grid-cols-[auto_1fr_auto] items-end gap-3 sm:gap-6">
            <div>
              <p className="text-xs font-medium text-ink-3"><T>{"From"}</T></p>
              <p className="tnum text-[2.6rem] font-bold tracking-tight sm:text-7xl"><T>{"KGL"}</T></p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-2"><span className="fi fi-rw rounded-[3px]" /> <T>{"Kigali"}</T></p>
            </div>
            <svg viewBox="0 0 200 60" className="mb-8 h-12 w-full overflow-visible sm:h-16" aria-hidden>
              <path id={`${id}-arc`} d="M4 52 Q100 -14 196 52" fill="none" stroke="var(--line)" strokeWidth="2" strokeDasharray="5 6" />
              <g key={flight} style={{ offsetPath: "path('M4 52 Q100 -14 196 52')", offsetRotate: "auto", animation: "fly 1.3s cubic-bezier(.45,.05,.3,1) both" } as React.CSSProperties}>
                <path d="M-9 0 L9 0 M2 -6 L6 0 L2 6 M-7 -3 L-4 0 L-7 3" stroke="var(--teal)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              </g>
            </svg>
            <div className="text-right">
              <p className="text-xs font-medium text-ink-3"><T>{"To"}</T></p>
              <label className="relative block">
                <span className="sr-only"><T>{"Destination"}</T></span>
                <span key={d.iata} className="tnum block text-[2.6rem] font-bold tracking-tight sm:text-7xl" style={{ animation: "pop .45s cubic-bezier(.3,1.5,.5,1) both" }}><T>{d.iata}</T></span>
                <select value={to} onChange={(e) => pick(Number(e.target.value))}
                  className="absolute inset-0 cursor-pointer opacity-0" aria-label={tx("Choose destination")}>
                  {destinations.map((x, i) => <option key={x.code} value={i}>{tx(x.city)}, {tx(x.country)}</option>)}
                </select>
              </label>
              <p className="mt-1 flex items-center justify-end gap-1.5 text-sm text-ink-2"><span className={`fi fi-${d.code} rounded-[3px]`} /> <T>{d.city}</T><Icon name="arrow" size={14} className="rotate-90 text-ink-3" /></p>
            </div>
          </div>

          {/* Quick destination chips */}
          <div className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            {destinations.slice(0, 9).map((x, i) => (
              <button key={x.code} onClick={() => pick(i)}
                className={`chip shrink-0 py-1.5 transition active:scale-95 ${i === to ? "!bg-primary !text-[var(--on-primary)]" : "hover:!text-ink"}`}>
                <span className={`fi fi-${x.code} rounded-[2px]`} /> <T>{x.country}</T>
              </button>
            ))}
          </div>

          {/* Purpose: sliding glass thumb */}
          <div className="mt-6">
            <p className="mb-2 text-xs font-medium text-ink-3"><T>{"Purpose of travel"}</T></p>
            <div role="radiogroup" aria-label={tx("Purpose")} className="relative grid grid-cols-5 rounded-full bg-bg-2 p-1">
              <span aria-hidden className="glass absolute inset-y-1 rounded-full !shadow-[0_6px_16px_-8px_rgba(0,0,0,.35),inset_0_1px_0_var(--glass-rim)] transition-all duration-500 ease-[cubic-bezier(.3,1.5,.45,1)]"
                style={{ left: `calc(${pIdx * 20}% + 4px)`, width: "calc(20% - 8px)" }} />
              {purposes.map((p) => (
                <button key={p.id} role="radio" aria-checked={why === p.id} onClick={() => { setWhy(p.id); haptic("tick"); }}
                  className={`relative z-10 h-11 rounded-full text-[13px] font-semibold transition-colors sm:text-sm ${why === p.id ? "text-ink" : "text-ink-3"}`}>
                  <T>{p.label}</T>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-[1fr_auto] items-end gap-3">
            <label className="block">
              <span className="text-xs font-medium text-ink-3"><T>{"When"}</T></span>
              <select value={when} onChange={(e) => setWhen(e.target.value)}
                className="mt-1 h-12 w-full rounded-2xl border border-line bg-card px-4 text-[15px] font-medium">
                <option value="">{tx("I'm flexible")}</option>
                {list.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
              </select>
            </label>
            <button onClick={go} className="btn btn-gold h-12 px-6 text-base"> <T>{"Start my plan"}</T> <Icon name="arrow" size={18} />
            </button>
          </div>
        </div>

        {/* Perforation */}
        <div className="perf relative hidden w-5 md:block" aria-hidden>
          <div className="absolute inset-y-0 left-1/2 border-l-2 border-dashed border-line" />
        </div>
        <div className="border-t-2 border-dashed border-line md:hidden" aria-hidden />

        {/* Stub: live facts about the destination */}
        <aside className="bg-bg-2/60 p-5 sm:p-8" aria-live="polite">
          <p className="eyebrow"><T>{"Arrival facts"}</T></p>
          <p className="mt-3 text-2xl font-semibold"><T>{d.country}</T></p>
          <dl className="mt-4 space-y-3 text-[15px]">
            <div className="flex items-center justify-between gap-3"><dt className="text-ink-3"><T>{"Local time"}</T></dt><dd className="tnum font-semibold">{now ? clock(d.tz, now) : "––:––"}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-ink-3"><T>{"vs Kigali"}</T></dt><dd className="text-right font-medium">{now ? vsKigali(d.tz, now, tx) : "…"}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-ink-3"><T>{"Money"}</T></dt><dd className="tnum font-medium"><T>{d.currency}</T></dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-ink-3"><T>{"Language"}</T></dt><dd className="text-right font-medium"><T>{d.language}</T></dd></div>
          </dl>
          <div className="mt-6 flex h-12 items-end gap-[3px]" aria-hidden>
            {Array.from({ length: 34 }).map((_, i) => (
              <span key={i} className="bg-ink" style={{ width: (i * 7) % 3 === 0 ? 3 : 1.5, height: `${60 + ((i * 37) % 40)}%`, opacity: 0.85 }} />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
