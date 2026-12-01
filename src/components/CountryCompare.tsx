"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Link, T, useT } from "@/i18n/client";
import { destinations, destSlug, purposes, type Purpose } from "@/content/site";
import { VISA_UPDATED, visaInfo } from "@/content/visas";
import { clock, vsKigali } from "@/lib/time";
import { Icon } from "./Icon";

/** Two or three countries side by side: time, money, language, what we help with, visas and the official link. */
export function CountryCompare() {
  const tx = useT();
  const sp = useSearchParams();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);

  const fromUrl = (sp.get("c") ?? "").split(",").filter((c) => destinations.some((d) => d.code === c)).slice(0, 3);
  const [codes, setCodes] = useState<string[]>(fromUrl.length ? fromUrl : ["ca", "gb"]);
  const set = (next: string[]) => { setCodes(next); window.history.replaceState(null, "", `?c=${next.join(",")}`); };
  const list = codes.map((c) => destinations.find((d) => d.code === c)!).filter(Boolean);
  const label = (p: Purpose) => tx(purposes.find((x) => x.id === p)?.label ?? p);

  const rows: { name: string; cell: (d: (typeof list)[number]) => ReactNode }[] = [
    { name: "Time now", cell: (d) => <><span className="tnum text-xl font-semibold">{now ? clock(d.tz, now) : "––:––"}</span><span className="block text-xs text-ink-3">{now ? vsKigali(d.tz, now, tx) : ""}</span></> },
    { name: "Money", cell: (d) => d.currency },
    { name: "Language", cell: (d) => tx(d.language) },
    { name: "Main airport", cell: (d) => `${d.iata} · ${tx(d.city)}` },
    { name: "We help with", cell: (d) => <span className="flex flex-wrap gap-1">{d.for.map((p) => <span key={p} className="chip !px-2 !py-0.5 !text-[11px]">{label(p)}</span>)}</span> },
    { name: "Visit visa", cell: (d) => tx(visaInfo.find((v) => v.code === d.code)?.visit ?? "—") },
    { name: "Study visa", cell: (d) => d.for.includes("study") ? tx(visaInfo.find((v) => v.code === d.code)?.study ?? "—") : <span className="text-ink-3">{tx("Not offered yet")}</span> },
    { name: "Work visa", cell: (d) => d.for.includes("work") ? tx(visaInfo.find((v) => v.code === d.code)?.work ?? "—") : <span className="text-ink-3">{tx("Not offered yet")}</span> },
    { name: "Official page", cell: (d) => { const v = visaInfo.find((x) => x.code === d.code); return v ? <a href={v.official.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--link)] hover:underline">{v.official.label}</a> : "—"; } },
    { name: "Cost", cell: () => <span className="text-ink-2">{tx("Written price on request")}</span> },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {codes.map((c, i) => (
          <select key={i} aria-label={tx("Country {n}", { n: i + 1 })} value={c} onChange={(e) => set(codes.map((x, k) => (k === i ? e.target.value : x)))}
            className="h-11 rounded-full border border-line bg-card px-4 text-sm font-semibold">
            {destinations.map((d) => <option key={d.code} value={d.code} disabled={d.code !== c && codes.includes(d.code)}>{tx(d.country)}</option>)}
          </select>
        ))}
        {codes.length < 3 && <button type="button" className="btn btn-ghost h-11 min-h-0 px-4 text-sm" onClick={() => set([...codes, destinations.find((d) => !codes.includes(d.code))!.code])}>+ <T>{"Add a country"}</T></button>}
        {codes.length > 2 && <button type="button" className="btn btn-ghost h-11 min-h-0 px-4 text-sm" onClick={() => set(codes.slice(0, 2))}><T>{"Remove the third"}</T></button>}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="w-40 p-4" />
              {list.map((d) => (
                <th key={d.code} className="p-4 align-bottom">
                  <span className={`fi fi-${d.code} !h-7 !w-10 rounded-md shadow-sm`} />
                  <Link href={`/destinations/${destSlug(d.country)}`} className="mt-2 block text-lg font-semibold tracking-tight hover:underline">{tx(d.country)}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-t border-line align-top">
                <th scope="row" className="p-4 text-xs font-semibold uppercase tracking-[.12em] text-ink-3">{tx(r.name)}</th>
                {list.map((d) => <td key={d.code} className="p-4 text-ink-2">{r.cell(d)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-3">{tx("Visa types checked {date}. Whether you need one depends on your passport — the official page and your advisor have the final word.", { date: VISA_UPDATED })}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {list.map((d) => <Link key={d.code} href={`/plan?to=${d.code}`} className="btn btn-ghost">{tx("Plan for {country}", { country: tx(d.country) })} <Icon name="arrow" size={16} /></Link>)}
      </div>
    </div>
  );
}
