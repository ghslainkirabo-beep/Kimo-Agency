"use client";
import { useState, type FormEvent } from "react";
import { T, useLocaleRouter, useT } from "@/i18n/client";
import { destinations, destSlug } from "@/content/site";
import { Icon } from "@/components/Icon";
import { openSearch } from "@/components/SearchPalette";
import { haptic } from "@/lib/haptics";

type Tab = "work" | "study" | "live";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "work", label: "Work", icon: "work" },
  { id: "study", label: "Study", icon: "study" },
  { id: "live", label: "Live", icon: "home" },
];

/** The hero search: what (work / study / live), which way (abroad / to Rwanda), where. Leads to our real pages. */
export function HeroSearch() {
  const tx = useT();
  const router = useLocaleRouter();
  const [tab, setTab] = useState<Tab>("work");
  const [dir, setDir] = useState<"abroad" | "rwanda">("abroad");
  const [dest, setDest] = useState("");
  const list = tab === "live" ? destinations : destinations.filter((d) => d.for.includes(tab));

  const go = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") || "").trim();
    haptic("tap");
    if (q) { (window as unknown as { kimoQuery?: string }).kimoQuery = q; openSearch(); return; }
    if (dir === "rwanda") { router.push(tab === "live" ? "/plan?for=live" : "/study#rwanda"); return; }
    const d = destinations.find((x) => x.code === dest);
    if (d) { router.push(`/destinations/${destSlug(d.country)}`); return; }
    router.push(tab === "work" ? "/work" : tab === "study" ? "/study" : "/plan?for=live");
  };

  return (
    <form onSubmit={go} className="lv-command mt-10 rounded-3xl p-3 sm:p-4 lg:mt-12" role="search" aria-label={tx("Find your pathway")}>
      <div className="flex flex-col gap-3 border-b border-[var(--lv-border)] px-1 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--lv-secondary)] p-1">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => { setTab(t.id); haptic("tick"); }}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all sm:px-5 ${tab === t.id ? "bg-[var(--lv-dark)] text-[var(--lv-on-dark)] shadow-sm" : "text-[var(--lv-muted)] hover:text-[var(--lv-fg)]"}`}>
              <Icon name={t.icon} size={16} /><T>{t.label}</T>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 self-start rounded-full border border-[var(--lv-border)] p-1 sm:self-auto">
          {(["abroad", "rwanda"] as const).map((d) => (
            <button key={d} type="button" aria-pressed={dir === d} onClick={() => { setDir(d); setDest(""); haptic("tick"); }}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:px-4 ${dir === d ? "bg-[var(--lv-primary-10)] text-[var(--lv-primary)]" : "text-[var(--lv-muted)] hover:text-[var(--lv-fg)]"}`}>
              <T>{d === "abroad" ? "Go abroad" : "Come to Rwanda"}</T>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-2 pt-3 lg:grid-cols-[1.5fr_1fr_auto]">
        <label className="relative block">
          <span className="sr-only"><T>{"Search by role, program, or destination"}</T></span>
          <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--lv-primary)]" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
          <input name="q" autoComplete="off" placeholder={tx(tab === "work" ? "Role, skill, or destination" : tab === "study" ? "Course, university, or destination" : "Visa, service, or destination")} className="lv-input pl-12" />
        </label>
        <label className="relative block">
          <span className="sr-only"><T>{"Filter by destination country"}</T></span>
          <Icon name="pin" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--lv-primary)]" />
          {dir === "abroad" ? (
            <select value={dest} onChange={(e) => setDest(e.target.value)} className="lv-input appearance-none pl-12 pr-10">
              <option value="">{tx("Every destination")}</option>
              {list.map((d) => <option key={d.code} value={d.code}>{tx(d.country)}</option>)}
            </select>
          ) : <span className="lv-input flex items-center pl-12"><T>{"Kigali, Rwanda"}</T></span>}
          {dir === "abroad" && <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[var(--lv-muted)]">▼</span>}
        </label>
        <button type="submit" className="lv-btn h-[3.25rem] rounded-2xl px-7 text-base"><T>{"Search"}</T><Icon name="arrow" size={18} /></button>
      </div>
    </form>
  );
}
