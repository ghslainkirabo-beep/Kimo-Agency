"use client";
import { haptic } from "@/lib/haptics";
import { Link, T, useLocaleRouter, useT } from "@/i18n/client";
import { ViewTransition, useState } from "react";
import { tours, tourStyles } from "@/content/tours";
import { Icon } from "./Icon";
import { Days, Price } from "./Money";
import { SaveButton } from "./SaveButton";
import { PhotoSlides } from "./PhotoSlides";

const lengths = [
  { id: "all", label: "Any length", test: () => true },
  { id: "short", label: "1–3 days", test: (d: number) => d <= 3 },
  { id: "long", label: "4+ days", test: (d: number) => d >= 4 },
] as const;

export function TourCatalog() {
  const tx = useT();
  const router = useLocaleRouter();
  const [style, setStyle] = useState("All");
  const [len, setLen] = useState<(typeof lengths)[number]["id"]>("all");
  const [pick, setPick] = useState<string[]>([]);
  const shown = tours.filter((t) => (style === "All" || t.style.includes(style)) && lengths.find((l) => l.id === len)!.test(t.days));
  const togglePick = (slug: string) => {
    setPick((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : p.length >= 3 ? p : [...p, slug]));
    haptic("tick");
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {["All", ...tourStyles].map((s) => (
          <button key={s} onClick={() => setStyle(s)} className={`btn h-10 min-h-0 px-4 text-sm ${style === s ? "btn-primary" : "btn-ghost"}`}><T>{s}</T></button>
        ))}
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <select aria-label={tx("Trip length")} value={len} onChange={(e) => setLen(e.target.value as typeof len)} className="h-10 rounded-full border border-line bg-card px-4 text-sm font-medium">
          {lengths.map((l) => <option key={l.id} value={l.id}>{tx(l.label)}</option>)}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((t, ti) => (
          <article key={t.slug} data-tilt className="cv-card card group relative flex flex-col overflow-hidden transition duration-300">
            <Link href={`/tours/${t.slug}`} className="absolute inset-0 z-0" aria-label={t.name} />
            {/* eslint-disable-next-line @next/next/no-img-element -- blurred card background */}
            <span aria-hidden className="fc-bg"><img src={`/photos/${t.photo}-800.webp`} alt="" width={800} height={533} loading="lazy" decoding="async" /></span>
            <div className="relative h-44 overflow-hidden">
              <ViewTransition name={`trip-photo-${t.slug}`} share="morph" default="none">
                <PhotoSlides names={t.gallery ?? [t.photo]} offset={(ti % 3) * 900} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="size-full" />
              </ViewTransition>
              <span className="glass absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs font-semibold"><Days n={t.days} /></span>
              <div className="absolute right-3 top-3 z-10"><SaveButton item={{ kind: "tour", id: t.slug }} label={t.name} /></div>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-1.5">
                {t.countries.map((c) => <span key={c} className={`fi fi-${c} rounded-[2px]`} />)}
                <span className="ml-1 text-xs text-ink-3">{t.start} → {t.end}</span>
              </div>
              <ViewTransition name={`trip-title-${t.slug}`} share="morph-text" default="none"><h3 className="mt-2 w-fit text-lg font-semibold tracking-tight"><T>{t.name}</T></h3></ViewTransition>
              <p className="mt-1.5 line-clamp-2 text-[15px] text-ink-2"><T>{t.summary}</T></p>
              <div className="mt-3 flex flex-wrap gap-1">{t.comfort.map((c) => <span key={c} className="chip !text-[11px]"><T>{c}</T></span>)}</div>
              <div className="relative z-10 mt-auto flex items-center justify-between gap-3 pt-5">
                <span className="text-sm text-ink-3"><T>{"Est. from"}</T> <Price usd={t.from} className="font-semibold text-ink" /></span>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                  <input type="checkbox" className="size-6 accent-[var(--primary)]" checked={pick.includes(t.slug)} onChange={() => togglePick(t.slug)}
                    disabled={!pick.includes(t.slug) && pick.length >= 3} /> <T>{"Compare"}</T> </label>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Compare tray */}
      <div className={`fixed inset-x-3 bottom-24 z-40 mx-auto max-w-xl transition duration-500 ease-[cubic-bezier(.3,1.3,.5,1)] md:bottom-6 ${pick.length ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"}`}>
        <div className="glass flex items-center justify-between gap-2 rounded-full py-2 pl-4 pr-2 sm:gap-3 sm:pl-5">
          <span className="min-w-0 text-sm font-medium leading-tight"><span className="tnum">{pick.length}</span> <T>{"of 3 selected"}</T></span>
          <div className="flex shrink-0 gap-1.5 sm:gap-2">
            <button className="btn btn-ghost h-10 min-h-0 px-3 text-sm sm:px-4" onClick={() => setPick([])}><T>{"Clear"}</T></button>
            <button className="btn btn-primary h-10 min-h-0 px-3 text-sm sm:px-4" disabled={pick.length < 2}
              onClick={() => router.push(`/tours/compare?ids=${pick.join(",")}`)}><T>{"Compare"}</T> <Icon name="arrow" size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
