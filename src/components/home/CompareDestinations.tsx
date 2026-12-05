"use client";
import { useEffect, useState } from "react";
import { Link, T, useT } from "@/i18n/client";
import { destinations, destPhoto, destSlug } from "@/content/site";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";

const SHOW = ["ca", "de", "gb", "fr", "ae", "us"];
const FOR: Record<string, string> = { study: "Study", work: "Work", visit: "Visit", travel: "Travel", live: "Live" };
const hoursFromKigali = (tz: string, now: Date) => {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(now).find((x) => x.type === "timeZoneName")?.value ?? "GMT";
  const m = p.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  return (m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3] ?? 0) / 60) : 0) - 2;
};

/** Real destination cards (facts only: time, money, language, what we help with) and a side-by-side compare. */
export function CompareDestinations() {
  const tx = useT();
  const [pick, setPick] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  const cards = SHOW.map((c) => destinations.find((d) => d.code === c)!).filter(Boolean);
  const chosen = pick.map((c) => destinations.find((d) => d.code === c)!);
  const toggle = (c: string) => {
    setPick((p) => p.includes(c) ? p.filter((x) => x !== c) : p.length >= 3 ? (haptic("error"), p) : [...p, c]);
    haptic("tick");
  };
  const time = (tz: string) => now ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(now) : "—";
  const diff = (tz: string) => { if (!now) return "—"; const h = hoursFromKigali(tz, now); return h === 0 ? tx("Same as Kigali") : `${h > 0 ? "+" : "−"}${Math.abs(h)} h`; };

  return (
    <>
      <div className="pw-cards">
        {cards.map((d) => (
          <article key={d.code} className="pw-card reveal">
            {destPhoto[d.code] && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={`/photos/${destPhoto[d.code]}-800.webp`} alt="" loading="lazy" className="pw-card-img" />)}
            <div className="pw-card-tags">
              <span className="pw-tag pw-tag-blue"><Icon name="globe" size={13} /><T>{"Go abroad"}</T></span>
              <span className="pw-tag">{d.for.map((f) => tx(FOR[f] ?? f)).join(" · ")}</span>
            </div>
            <h3 className="pw-card-h"><span className={`fi fi-${d.code} rounded-[3px]`} /> <T>{d.country}</T></h3>
            <p className="pw-card-sub"><T>{d.city}</T></p>
            <p className="pw-card-meta"><span><Icon name="clock" size={14} /> {time(d.tz)} · {diff(d.tz)}</span><span><Icon name="plane" size={14} /> {d.iata}</span></p>
            <div className="pw-card-foot">
              <p className="pw-card-facts"><b>{d.currency}</b> · <T>{d.language}</T></p>
              <div className="pw-card-btns">
                <Link href={`/destinations/${destSlug(d.country)}`} className="pw-btn"><T>{"Explore"}</T><Icon name="arrow" size={15} /></Link>
                <button type="button" onClick={() => toggle(d.code)} aria-pressed={pick.includes(d.code)} className="pw-btn-ghost">{pick.includes(d.code) ? <><Icon name="check" size={14} /><T>{"Added"}</T></> : <T>{"Compare"}</T>}</button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {pick.length > 0 && (
        <div className="pw-tray" role="region" aria-label={tx("Compare")}>
          <span className="flex -space-x-1.5">{chosen.map((d) => <span key={d.code} className={`fi fi-${d.code} pw-tray-flag`} />)}</span>
          <span className="text-[14px] font-medium"><T vars={{ n: pick.length }}>{"{n} of 3 chosen"}</T></span>
          <button type="button" className="pw-btn" disabled={pick.length < 2} onClick={() => { setOpen(true); haptic("tap"); }}><T>{"Compare side by side"}</T></button>
          <button type="button" className="pw-tray-x" aria-label={tx("Clear")} onClick={() => setPick([])}><Icon name="x" size={16} /></button>
        </div>
      )}

      {open && (
        <div className="pw-modal" role="dialog" aria-modal="true" aria-label={tx("Compare side by side")} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="pw-modal-in">
            <div className="mb-5 flex items-center justify-between gap-4"><h3 className="font-display text-2xl font-bold tracking-tight"><T>{"Side by side"}</T></h3><button className="pw-tray-x" aria-label={tx("Close")} onClick={() => setOpen(false)}><Icon name="x" size={18} /></button></div>
            <div className="overflow-x-auto">
              <table className="pw-table">
                <thead><tr><th /> {chosen.map((d) => <th key={d.code}><span className={`fi fi-${d.code} rounded-[3px]`} /> <T>{d.country}</T></th>)}</tr></thead>
                <tbody>
                  <tr><th><T>{"Main city"}</T></th>{chosen.map((d) => <td key={d.code}><T>{d.city}</T> · {d.iata}</td>)}</tr>
                  <tr><th><T>{"Local time now"}</T></th>{chosen.map((d) => <td key={d.code} className="tnum">{time(d.tz)}</td>)}</tr>
                  <tr><th><T>{"Time from Kigali"}</T></th>{chosen.map((d) => <td key={d.code} className="tnum">{diff(d.tz)}</td>)}</tr>
                  <tr><th><T>{"Money"}</T></th>{chosen.map((d) => <td key={d.code}>{d.currency}</td>)}</tr>
                  <tr><th><T>{"Language"}</T></th>{chosen.map((d) => <td key={d.code}><T>{d.language}</T></td>)}</tr>
                  <tr><th><T>{"We help with"}</T></th>{chosen.map((d) => <td key={d.code}>{d.for.map((f) => tx(FOR[f] ?? f)).join(" · ")}</td>)}</tr>
                  <tr><th /> {chosen.map((d) => <td key={d.code}><Link href={`/plan?to=${d.code}`} className="pw-btn"><T>{"Plan this"}</T></Link></td>)}</tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-[13px] text-ink-3"><T>{"Costs, visa rules and timelines differ for each person — an advisor confirms them in your written plan."}</T></p>
          </div>
        </div>
      )}
    </>
  );
}
