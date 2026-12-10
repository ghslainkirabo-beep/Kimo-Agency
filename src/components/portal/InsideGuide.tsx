"use client";
import { useMemo, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { destinations, destPhoto, destRegion } from "@/content/site";
import { scholarships, relocate, relocateDocs, docServices } from "@/content/pathways";
import { tours } from "@/content/tours";
import { useSaved } from "@/lib/saved";

const TABS = [
  { id: "world", label: "Countries", icon: "globe" },
  { id: "study", label: "Study abroad", icon: "study" },
  { id: "live", label: "Live abroad", icon: "home" },
  { id: "travel", label: "Vacations & Rwanda trips", icon: "umbrella" },
  { id: "docs", label: "Visas & papers", icon: "visa" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** A website page, kept inside the account: countries, study, living abroad, trips, visas and papers. */
export function InsideGuide({ onPlan, initialTab }: { onPlan: (forWhat: string, destination?: string) => void; initialTab?: string | null }) {
  const tx = useT();
  const [tab, setTab] = useState<TabId>(TABS.some((t) => t.id === initialTab) ? (initialTab as TabId) : "world");
  const [q, setQ] = useState("");
  const [pin, setPin] = useState<string | null>(null);
  const saved = useSaved();
  const pick = (d: (typeof destinations)[number]) => { setPin(pin === d.code ? null : d.code); setTab("world"); haptic("tick"); };

  const found = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return destinations.filter((d) => !needle || `${d.country} ${d.city} ${d.language} ${d.currency}`.toLowerCase().includes(needle));
  }, [q]);

  return (
    <section className="pt-glass pt-card pt-rooms lg:col-span-2" aria-label={tx("Inside your account")}>
      <div className="pt-roomhead">
        <span className="pt-roomic"><Icon name="globe" size={20} /></span>
        <div className="min-w-0">
          <h2 className="pt-h"><T>{"Explore, inside your account"}</T></h2>
          <p className="pt-sub"><T>{"Countries, study, living abroad, trips, visas and papers — all here, no need to leave your account."}</T></p>
        </div>
      </div>

      <div className="pt-inside-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="pt-inside-tab" data-on={tab === t.id || undefined} data-haptic onClick={() => { setTab(t.id); haptic("tick"); }}>
            <Icon name={t.icon} size={17} /><span><T>{t.label}</T></span>
          </button>
        ))}
      </div>

      <label className="pt-searchline pt-inside-search">
        <Icon name="search" size={16} />
        <span className="sr-only"><T>{"Search inside your account"}</T></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search a country, a scholarship, a trip…")} className="pt-in" />
      </label>

      {tab === "world" && (
        <>
          <p className="pt-roomcount"><b className="tnum">{found.length}</b> <T>{"countries"}</T></p>
          <div className="pt-countries">
            {found.map((d) => {
              const photo = destPhoto[d.code];
              const on = pin === d.code;
              const isSaved = saved.has({ kind: "place", id: d.code });
              return (
                <article key={d.code} className="pt-country" data-on={on || undefined}>
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element -- country photo from the site
                    <img src={`/photos/${photo}-800.webp`} alt="" className="pt-country-img" loading="lazy" />
                  )}
                  <div className="pt-country-body">
                    <div className="flex items-center gap-2">
                      <span className={`fi fi-${d.code} rounded-[3px]`} />
                      <h3 className="pt-country-h"><T>{d.country}</T></h3>
                      <span className="pt-country-city"><T>{d.city}</T></span>
                    </div>
                    <p className="pt-country-meta">{d.currency} · <T>{d.language}</T> · {destRegion[d.code]}</p>
                    <p className="pt-country-for">{d.for.map((f) => <span key={f} className="pt-badge"><T>{f === "work" ? "Work" : f === "study" ? "Study" : f === "live" ? "Live" : f === "visit" ? "Visit" : "Travel"}</T></span>)}</p>
                    {on && (
                      <div className="pt-country-more">
                        <p><Icon name="plane" size={13} /> {d.iata} · {d.currency} · {d.language}</p>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className="pt-btn pt-btn-sm" data-haptic onClick={() => onPlan("work", d.country)}>{tx("Plan for {c}", { c: tx(d.country) })}</button>
                          <button type="button" className="pt-btn pt-btn-ghost pt-btn-sm" data-haptic onClick={() => saved.toggle({ kind: "place", id: d.code })}>
                            <Icon name="heart" size={14} /><T>{isSaved ? "Saved" : "Save"}</T>
                          </button>
                        </div>
                      </div>
                    )}
                    <button type="button" className="pt-roommore" data-haptic onClick={() => pick(d)} aria-expanded={on}>
                      <T>{on ? "Close" : "See more"}</T><Icon name="arrow" size={14} className={on ? "rotate-90" : ""} />
                    </button>
                  </div>
                </article>
              );
            })}
            {found.length === 0 && <p className="pt-empty-mini pt-sub"><T>{"No country matches your search."}</T></p>}
          </div>
        </>
      )}

      {tab === "study" && (
        <div className="pt-guide-list">
          <p className="pt-sub"><T>{"Scholarships people from Rwanda apply for. The school or government decides — we help you build a strong file."}</T></p>
          {scholarships.filter((s) => !q || `${s.name} ${s.country} ${s.level}`.toLowerCase().includes(q.toLowerCase())).map((s) => (
            <article key={s.id} className="pt-guide-row">
              <div className="min-w-0">
                <p className="pt-guide-h"><span className={`fi fi-${s.code} rounded-[2px]`} /> <T>{s.name}</T></p>
                <p className="pt-guide-sub">{s.country} · {s.level} · {s.cover}</p>
                <p className="pt-guide-p">{s.note}</p>
              </div>
              <div className="pt-guide-acts">
                <a href={s.url} target="_blank" rel="noopener" className="pt-mini" data-haptic><T>{"Official site"}</T><Icon name="arrow" size={12} className="-rotate-45" /></a>
                <button type="button" className="pt-mini" data-haptic onClick={() => onPlan("study")}><T>{"Start my study plan"}</T></button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "live" && (
        <div className="pt-guide-list">
          <p className="pt-sub"><T>{"Routes to live in another country, with the official page for each one. The embassy or immigration office decides."}</T></p>
          {relocate.filter((r) => !q || `${r.country} ${r.source}`.toLowerCase().includes(q.toLowerCase())).map((r) => (
            <article key={r.code} className="pt-guide-row">
              <div className="min-w-0">
                <p className="pt-guide-h"><span className={`fi fi-${r.code} rounded-[2px]`} /> <T>{r.country}</T></p>
                <ul className="pt-guide-ul">{r.benefits.map((b) => <li key={b}><Icon name="check" size={12} /><span>{b}</span></li>)}</ul>
                <p className="pt-guide-src">{r.source}</p>
              </div>
              <div className="pt-guide-acts">
                <a href={r.url} target="_blank" rel="noopener" className="pt-mini" data-haptic><T>{"Official site"}</T><Icon name="arrow" size={12} className="-rotate-45" /></a>
                <button type="button" className="pt-mini" data-haptic onClick={() => onPlan("live")}><T>{"Start my live-abroad plan"}</T></button>
              </div>
            </article>
          ))}
          <div className="pt-req">
            <p className="pt-tl"><T>{"Papers most countries ask for"}</T></p>
            <ul className="grid gap-1">{relocateDocs.map((n) => <li key={n}><Icon name="check" size={13} /><span><T>{n}</T></span></li>)}</ul>
          </div>
        </div>
      )}

      {tab === "travel" && (
        <div className="pt-guide-list">
          <p className="pt-sub"><T>{"Trips in Rwanda and holidays abroad. You see the plan here and get a written price before you pay."}</T></p>
          {tours.filter((t) => !q || `${t.name} ${t.summary} ${t.style.join(" ")}`.toLowerCase().includes(q.toLowerCase())).map((t) => {
            const isSaved = saved.has({ kind: "tour", id: t.slug });
            return (
              <article key={t.slug} className="pt-guide-row">
                <div className="min-w-0">
                  <p className="pt-guide-h"><T>{t.name}</T></p>
                  <p className="pt-guide-sub">{t.start} → {t.end} · {t.days} <T>{"days"}</T></p>
                  <p className="pt-guide-p">{t.summary}</p>
                </div>
                <div className="pt-guide-acts">
                  <button type="button" className="pt-mini" data-haptic onClick={() => saved.toggle({ kind: "tour", id: t.slug })}>
                    <Icon name="heart" size={13} /><T>{isSaved ? "Saved" : "Save"}</T>
                  </button>
                  <button type="button" className="pt-mini" data-haptic onClick={() => onPlan("travel", t.name)}><T>{"Plan this trip"}</T></button>
                </div>
              </article>
            );
          })}
          {!tours.length && <p className="pt-sub"><T>{"No trip right now. Tell us where you want to go."}</T></p>}
        </div>
      )}

      {tab === "docs" && (
        <div className="pt-guide-list">
          <p className="pt-sub"><T>{"Visas and the papers behind them. Your adviser checks every paper twice before you send it."}</T></p>
          {docServices.map((s) => (
            <article key={s.id} className="pt-guide-row">
              <span className="pt-svc-ic"><Icon name={s.icon} size={18} /></span>
              <div className="min-w-0">
                <p className="pt-guide-h"><T>{s.title}</T> {s.free && <span className="pt-badge"><T>{"Free"}</T></span>}</p>
                <p className="pt-guide-p">{s.text}</p>
                {(s.links ?? []).map((l) => (
                  <p key={l.url} className="mt-1">{l.url.startsWith("/") ? (
                    <button type="button" className="pt-mini" data-haptic onClick={() => onPlan("visit")}>{l.label}<Icon name="arrow" size={12} /></button>
                  ) : (
                    <a href={l.url} target="_blank" rel="noopener" className="pt-mini" data-haptic>{l.label}<Icon name="arrow" size={12} className="-rotate-45" /></a>
                  )}</p>
                ))}
              </div>
            </article>
          ))}
          <div className="pt-req">
            <p className="pt-tl"><T>{"Before you travel, check"}</T></p>
            <ul className="grid gap-1">{relocateDocs.slice(0, 6).map((n) => <li key={n}><Icon name="check" size={13} /><span><T>{n}</T></span></li>)}</ul>
          </div>
        </div>
      )}
    </section>
  );
}
