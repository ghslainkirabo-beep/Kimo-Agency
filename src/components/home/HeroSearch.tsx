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
    <form onSubmit={go} className="hs" role="search" aria-label={tx("Find your pathway")}>
      <div className="hs-top">
        <div className="hs-tabs" role="tablist" aria-label={tx("What for")}>
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); haptic("tick"); }} className="hs-tab">
              <Icon name={t.icon} size={17} /><T>{t.label}</T>
            </button>
          ))}
        </div>
        <div className="hs-dir" role="radiogroup" aria-label={tx("Direction")}>
          <button type="button" role="radio" aria-checked={dir === "abroad"} onClick={() => { setDir("abroad"); haptic("tick"); }}><T>{"Go abroad"}</T></button>
          <button type="button" role="radio" aria-checked={dir === "rwanda"} onClick={() => { setDir("rwanda"); haptic("tick"); }}><T>{"Come to Rwanda"}</T></button>
        </div>
      </div>
      <div className="hs-row">
        <label className="hs-field hs-q">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
          <span className="sr-only"><T>{"Search"}</T></span>
          <input name="q" placeholder={tx(tab === "work" ? "Role, skill, or destination" : tab === "study" ? "Course, school, or destination" : "Visa, city, or destination")} autoComplete="off" />
        </label>
        <label className="hs-field hs-where">
          <Icon name="pin" size={18} />
          <span className="sr-only"><T>{"Destination"}</T></span>
          {dir === "abroad" ? (
            <select value={dest} onChange={(e) => setDest(e.target.value)}>
              <option value="">{tx("Every destination")}</option>
              {list.map((d) => <option key={d.code} value={d.code}>{tx(d.country)}</option>)}
            </select>
          ) : <span className="hs-fixed"><T>{"Kigali, Rwanda"}</T></span>}
        </label>
        <button className="hs-go"><T>{"Search"}</T><Icon name="arrow" size={18} /></button>
      </div>
    </form>
  );
}
