"use client";
import { Link, T, useT } from "@/i18n/client";
import { useEffect, useState } from "react";
import { destinations, purposes, type Purpose } from "@/content/site";
import { clock, vsKigali } from "@/lib/time";
import { SaveButton } from "./SaveButton";

/** N: flip-digit clock — each digit that changes turns over like a departure board. */
function Flip({ text }: { text: string }) {
  return (
    <span className="relative inline-flex">
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex [perspective:320px]">
        {text.split("").map((c, i) => <span key={`${i}${c}`} className="flip-d" style={{ "--i": i } as React.CSSProperties}>{c}</span>)}
      </span>
    </span>
  );
}

export function DestinationGrid({ only }: { only?: Purpose }) {
  const tx = useT();
  const [f, setF] = useState<Purpose | "all">(only ?? "all");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  const shown = destinations.filter((d) => f === "all" || d.for.includes(f));

  return (
    <div>
      {!only && (
        <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label={tx("Filter destinations")}>
          {(["all", "study", "work", "visit"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)}
              className={`btn h-10 min-h-0 px-4 text-sm ${f === k ? "btn-primary" : "btn-ghost"}`}>
              {tx(k === "all" ? "All" : purposes.find((p) => p.id === k)?.label ?? "")}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((d) => (
          <div key={d.code} data-tilt className="card group relative overflow-hidden p-4 transition duration-300 sm:p-5">
            <Link href={`/plan?to=${d.code}${only ? `&for=${only}` : ""}`} className="absolute inset-0 z-0" aria-label={tx("Plan a trip to {country}", { country: tx(d.country) })} />
            <div className="flex items-start justify-between">
              <span className={`fi fi-${d.code} !h-7 !w-10 rounded-md shadow-sm`} />
              <SaveButton item={{ kind: "place", id: d.code }} label={tx(d.country)} className="relative z-10 -mr-1 -mt-1 !size-9" />
            </div>
            <p className="mt-3 font-semibold leading-tight"><T>{d.country}</T> <span className="tnum text-xs font-semibold text-ink-3"><T>{d.iata}</T></span></p>
            <p className="text-sm text-ink-3"><T>{d.city}</T></p>
            <p className="tnum mt-3 text-2xl font-semibold tracking-tight"><Flip text={now ? clock(d.tz, now) : "––:––"} /></p>
            <p className="text-xs text-ink-3">{now ? vsKigali(d.tz, now, tx) : " "}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              <span className="chip !px-2 !py-0.5 !text-[11px]"><T>{d.currency}</T></span>
              {d.for.slice(0, 2).map((p) => <span key={p} className="chip !px-2 !py-0.5 !text-[11px]">{tx(purposes.find((x) => x.id === p)?.label ?? p)}</span>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
