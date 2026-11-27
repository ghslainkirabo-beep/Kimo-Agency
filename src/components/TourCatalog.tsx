"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { tours, tourStyles } from "@/content/tours";
import { Icon } from "./Icon";
import { SaveButton } from "./SaveButton";
import { TourArt } from "./TourArt";

const lengths = [
  { id: "all", label: "Any length", test: () => true },
  { id: "short", label: "1–3 days", test: (d: number) => d <= 3 },
  { id: "long", label: "4+ days", test: (d: number) => d >= 4 },
] as const;

export function TourCatalog() {
  const router = useRouter();
  const [style, setStyle] = useState("All");
  const [len, setLen] = useState<(typeof lengths)[number]["id"]>("all");
  const [pick, setPick] = useState<string[]>([]);
  const shown = tours.filter((t) => (style === "All" || t.style.includes(style)) && lengths.find((l) => l.id === len)!.test(t.days));
  const togglePick = (slug: string) => {
    setPick((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : p.length >= 3 ? p : [...p, slug]));
    navigator.vibrate?.(6);
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {["All", ...tourStyles].map((s) => (
          <button key={s} onClick={() => setStyle(s)} className={`btn h-10 min-h-0 px-4 text-sm ${style === s ? "btn-primary" : "btn-ghost"}`}>{s}</button>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <select value={len} onChange={(e) => setLen(e.target.value as typeof len)} className="h-10 rounded-full border border-line bg-card px-4 text-sm font-medium">
          {lengths.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((t, i) => (
          <article key={t.slug} className="card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1">
            <Link href={`/tours/${t.slug}`} className="absolute inset-0 z-0" aria-label={t.name} />
            <div className="relative h-44 overflow-hidden">
              <TourArt colors={t.art} seed={i} className="size-full transition duration-700 group-hover:scale-105" />
              <span className="glass absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs font-semibold">{t.days} day{t.days > 1 ? "s" : ""}</span>
              <div className="absolute right-3 top-3 z-10"><SaveButton item={{ kind: "tour", id: t.slug }} label={t.name} /></div>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-1.5">
                {t.countries.map((c) => <span key={c} className={`fi fi-${c} rounded-[2px]`} />)}
                <span className="ml-1 text-xs text-ink-3">{t.start} → {t.end}</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold tracking-tight">{t.name}</h3>
              <p className="mt-1.5 line-clamp-2 text-[15px] text-ink-2">{t.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1">{t.comfort.map((c) => <span key={c} className="chip !text-[11px]">{c}</span>)}</div>
              <div className="relative z-10 mt-auto flex items-center justify-between gap-3 pt-5">
                <span className="text-sm text-ink-3">Price: written quote</span>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={pick.includes(t.slug)} onChange={() => togglePick(t.slug)}
                    disabled={!pick.includes(t.slug) && pick.length >= 3} />
                  Compare
                </label>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Compare tray */}
      <div className={`fixed inset-x-3 bottom-24 z-40 mx-auto max-w-xl transition duration-500 ease-[cubic-bezier(.3,1.3,.5,1)] md:bottom-6 ${pick.length ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"}`}>
        <div className="glass flex items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2">
          <span className="text-sm font-medium"><span className="tnum">{pick.length}</span> of 3 selected</span>
          <div className="flex gap-2">
            <button className="btn btn-ghost h-10 min-h-0 px-4 text-sm" onClick={() => setPick([])}>Clear</button>
            <button className="btn btn-primary h-10 min-h-0 px-4 text-sm" disabled={pick.length < 2}
              onClick={() => router.push(`/tours/compare?ids=${pick.join(",")}`)}>Compare <Icon name="arrow" size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
