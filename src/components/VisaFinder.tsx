"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { docsFor, nationalities, visaInfo, VISA_UPDATED, type VisaPurpose } from "@/content/visas";
import { Checklist } from "./ui";
import { Icon } from "./Icon";

const sel = "mt-1.5 h-12 w-full rounded-2xl border border-line bg-card px-4 text-[16px] font-medium outline-none focus:border-[var(--teal)]";

export function VisaFinder() {
  const [from, setFrom] = useState("rw");
  const [to, setTo] = useState("ca");
  const [why, setWhy] = useState<VisaPurpose>("study");
  const [names, setNames] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = new URLSearchParams(location.search).get("to");
    if (t && visaInfo.some((v) => v.code === t)) setTo(t);
  }, []);

  useEffect(() => {
    const dn = new Intl.DisplayNames(["en"], { type: "region" });
    setNames(Object.fromEntries(nationalities.map((c) => [c, dn.of(c.toUpperCase()) ?? c])));
  }, []);

  const info = visaInfo.find((v) => v.code === to)!;
  const own = from === to;
  const passports = useMemo(() => [...nationalities].sort((a, b) => (a === "rw" ? -1 : b === "rw" ? 1 : (names[a] ?? a).localeCompare(names[b] ?? b))), [names]);

  return (
    <div className="card overflow-hidden">
      <div className="grid gap-4 border-b border-line p-5 sm:grid-cols-3 sm:p-7">
        <label className="block"><span className="text-sm font-medium">My passport</span>
          <select className={sel} value={from} onChange={(e) => setFrom(e.target.value)}>
            {passports.map((c) => <option key={c} value={c}>{names[c] ?? c.toUpperCase()}</option>)}
          </select>
        </label>
        <label className="block"><span className="text-sm font-medium">Going to</span>
          <select className={sel} value={to} onChange={(e) => setTo(e.target.value)}>
            {visaInfo.map((v) => <option key={v.code} value={v.code}>{v.country}</option>)}
          </select>
        </label>
        <div><span className="text-sm font-medium">To</span>
          <div role="radiogroup" className="mt-1.5 grid h-12 grid-cols-3 rounded-2xl bg-bg-2 p-1">
            {(["visit", "study", "work"] as const).map((p) => (
              <button key={p} role="radio" aria-checked={why === p} onClick={() => { setWhy(p); navigator.vibrate?.(6); }}
                className={`rounded-xl text-sm font-semibold capitalize transition ${why === p ? "bg-card text-ink shadow-[var(--shadow)]" : "text-ink-3"}`}>{p}</button>
            ))}
          </div>
        </div>
      </div>

      <div key={`${from}-${to}-${why}`} className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.1fr_1fr]" style={{ animation: "pop .45s cubic-bezier(.3,1.4,.5,1) both" }}>
        <div>
          <div className="flex items-center gap-3">
            <span className={`fi fi-${from} !h-7 !w-10 rounded-md shadow-sm`} />
            <Icon name="arrow" className="text-ink-3" />
            <span className={`fi fi-${to} !h-7 !w-10 rounded-md shadow-sm`} />
            {info.zone && <span className="chip">{info.zone}</span>}
          </div>
          {own ? (
            <p className="mt-5 text-2xl font-semibold tracking-tight">It&apos;s your own country — no visa needed.</p>
          ) : (
            <>
              <p className="eyebrow mt-5">The visa for this purpose</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{info[why]}</p>
              {info.note && <p className="mt-2 text-ink-2">{info.note}</p>}
              <p className="mt-4 rounded-2xl bg-bg-2 p-4 text-[15px] text-ink-2">
                Whether a {names[from] ?? ""} passport needs this visa, or can enter without one, depends on current agreements.
                Check the official page below — or let us confirm it for you in writing, free.
              </p>
            </>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={info.official.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <Icon name="globe" size={18} /> {info.official.label}
            </a>
            <Link href={`/plan?for=${why === "visit" ? "visit" : why}&to=${to}`} className="btn btn-primary">Confirm it for me <Icon name="arrow" size={18} /></Link>
          </div>
        </div>
        {!own && (
          <div className="rounded-3xl border border-line p-5">
            <p className="font-semibold">Documents usually asked for</p>
            <div className="mt-4"><Checklist items={docsFor[why]} /></div>
          </div>
        )}
      </div>
      <p className="border-t border-line px-5 py-3 text-xs text-ink-3 sm:px-7">Updated {VISA_UPDATED}. Rules change — the official page and the embassy always have the final word.</p>
    </div>
  );
}
