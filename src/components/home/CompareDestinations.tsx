"use client";
import { useEffect, useState } from "react";
import { Link, T, useT } from "@/i18n/client";
import { destinations, destSlug } from "@/content/site";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";

// Lovable's "Opportunities worth exploring" cards, filled with KIMO's real facts only (no invented jobs or salaries).
const SHOW = ["ca", "de", "gb", "fr", "ae", "us"];
const FOR: Record<string, string> = { study: "Study", work: "Work", visit: "Visit", travel: "Travel", live: "Live" };
const hoursFromKigali = (tz: string, now: Date) => {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(now).find((x) => x.type === "timeZoneName")?.value ?? "GMT";
  const m = p.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  return (m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3] ?? 0) / 60) : 0) - 2;
};

export function CompareDestinations() {
  const tx = useT();
  const [pick, setPick] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  const cards = SHOW.map((c) => destinations.find((d) => d.code === c)!).filter(Boolean);
  const chosen = pick.map((c) => destinations.find((d) => d.code === c)!);
  const toggle = (c: string) => { haptic("tick"); setPick((p) => p.includes(c) ? p.filter((x) => x !== c) : p.length >= 3 ? p : [...p, c]); };
  const time = (tz: string) => now ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(now) : "—";
  const diff = (tz: string) => { if (!now) return "—"; const h = hoursFromKigali(tz, now); return h === 0 ? tx("Same as Kigali") : `${h > 0 ? "+" : "−"}${Math.abs(h)} h`; };
  const helps = (f: string[]) => f.map((x) => tx(FOR[x] ?? x)).join(" · ");

  return (
    <>
      <div className="lv-cards">
        {cards.map((d) => (
          <article key={d.code} className="lv-opp group">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                <span className="lv-chip lv-chip-accent"><Icon name="globe" size={14} /><T>{"Go abroad"}</T></span>
                <span className="lv-chip lv-chip-soft">{helps(d.for)}</span>
              </div>
              <h3 className="lv-opp-t"><span className={`fi fi-${d.code} rounded-[3px]`} /> <T>{d.country}</T></h3>
              <p className="mt-1 text-sm font-medium text-[var(--lv-muted)]"><T vars={{ c: tx(d.city) }}>{"Main city: {c}"}</T></p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--lv-muted)]">
                <span className="inline-flex items-center gap-1.5"><Icon name="pin" size={14} className="text-[var(--lv-primary)]" /><T>{d.city}</T>, <T>{d.country}</T></span>
                <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={14} className="text-[var(--lv-primary)]" />{time(d.tz)} · {diff(d.tz)}</span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--lv-muted)]"><T vars={{ w: helps(d.for) }}>{"We help with: {w}. Admissions, permits and visas planned with you in Kigali."}</T></p>
            </div>
            <div className="mt-6 border-t border-[var(--lv-border)] pt-4">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold">{d.currency} · <T>{d.language}</T></span>
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--lv-muted)]"><Icon name="shield" size={14} className="shrink-0 text-[var(--lv-primary)]" /><T>{"Written price before you pay"}</T></span>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Link href={`/destinations/${destSlug(d.country)}`} className="lv-btn lv-btn-sm flex-1"><T>{"Explore"}</T><Icon name="arrow" size={15} className="-rotate-45" /></Link>
                <button type="button" onClick={() => toggle(d.code)} aria-pressed={pick.includes(d.code)} className="lv-btn-outline lv-btn-sm">
                  {pick.includes(d.code) ? <><Icon name="check" size={14} className="text-[var(--lv-primary)]" /><T>{"Added"}</T></> : <T>{"Compare"}</T>}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {pick.length > 0 && (
        <div className="lv-cbar" role="region" aria-label={tx("Compare")}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/80"><Icon name="doc" size={15} className="text-[var(--lv-sun)]" /><T>{"Compare"}</T> ({pick.length}/3)</span>
            {chosen.map((d) => (
              <span key={d.code} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs">
                <span className={`fi fi-${d.code} rounded-[2px]`} /><T>{d.country}</T>
                <button type="button" onClick={() => toggle(d.code)} aria-label={tx("Remove")} className="hover:text-[var(--lv-sun)]"><Icon name="x" size={13} /></button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setPick([])} className="rounded-full px-3 py-1.5 text-sm text-white/80 hover:bg-white/10"><T>{"Clear"}</T></button>
            <button type="button" disabled={pick.length < 2} onClick={() => { setOpen(true); haptic("tap"); }} className="lv-btn lv-btn-sm"><T>{"Compare side by side"}</T></button>
          </div>
        </div>
      )}

      {open && (
        <div className="lv-dialog" role="dialog" aria-modal="true" aria-label={tx("Pathway comparison")} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="lv-dialog-in">
            <div className="flex items-start justify-between gap-4">
              <div><h3 className="font-display text-2xl font-bold"><T>{"Pathway comparison"}</T></h3><p className="mt-1 text-sm text-[var(--lv-muted)]"><T>{"Time, money, language and what we help with, side by side."}</T></p></div>
              <button className="grid size-9 place-items-center rounded-full hover:bg-black/5" aria-label={tx("Close")} onClick={() => setOpen(false)}><Icon name="x" size={18} /></button>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead><tr className="border-b border-[var(--lv-border)]"><th className="py-3 pr-4 font-medium text-[var(--lv-muted)]"><T>{"Criteria"}</T></th>{chosen.map((d) => <th key={d.code} className="px-4 py-3 font-display text-base font-bold"><span className={`fi fi-${d.code} rounded-[2px]`} /> <T>{d.country}</T><div className="mt-0.5 font-sans text-xs font-normal text-[var(--lv-muted)]"><T>{d.city}</T> · {d.iata}</div></th>)}</tr></thead>
                <tbody className="divide-y divide-[var(--lv-border)]">
                  <tr><td className="py-3 pr-4 font-medium text-[var(--lv-muted)]"><T>{"Local time now"}</T></td>{chosen.map((d) => <td key={d.code} className="px-4 py-3 tnum">{time(d.tz)}</td>)}</tr>
                  <tr><td className="py-3 pr-4 font-medium text-[var(--lv-muted)]"><T>{"Time from Kigali"}</T></td>{chosen.map((d) => <td key={d.code} className="px-4 py-3 font-semibold tnum">{diff(d.tz)}</td>)}</tr>
                  <tr><td className="py-3 pr-4 font-medium text-[var(--lv-muted)]"><T>{"Money"}</T></td>{chosen.map((d) => <td key={d.code} className="px-4 py-3">{d.currency}</td>)}</tr>
                  <tr><td className="py-3 pr-4 font-medium text-[var(--lv-muted)]"><T>{"Language"}</T></td>{chosen.map((d) => <td key={d.code} className="px-4 py-3"><T>{d.language}</T></td>)}</tr>
                  <tr><td className="py-3 pr-4 font-medium text-[var(--lv-muted)]"><T>{"We help with"}</T></td>{chosen.map((d) => <td key={d.code} className="px-4 py-3">{helps(d.for)}</td>)}</tr>
                  <tr><td className="py-3 pr-4" />{chosen.map((d) => <td key={d.code} className="px-4 py-4"><Link href={`/plan?to=${d.code}`} className="lv-btn lv-btn-sm w-full"><T>{"Plan this"}</T></Link></td>)}</tr>
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs text-[var(--lv-muted)]"><T>{"Costs, visa rules and timelines differ for each person — an advisor confirms them in your written plan."}</T></p>
          </div>
        </div>
      )}
    </>
  );
}
