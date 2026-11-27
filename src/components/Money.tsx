"use client";
import { T, useLang, useT } from "@/i18n/client";
import { currencies, format, RATES_DATE, useCurrency, type Currency } from "@/lib/currency";

const fallbackFor = (lang: string): Currency => (lang === "rw" ? "RWF" : "USD");

/** A USD amount shown in the visitor's chosen currency. */
export function Price({ usd, className = "" }: { usd: number; className?: string }) {
  const lang = useLang();
  const [c] = useCurrency(fallbackFor(lang));
  return <span className={`tnum ${className}`}>{format(usd, c, lang)}</span>;
}

/** RWF · USD · EUR segmented switch; every price on the page follows it. */
export function CurrencySwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const tx = useT();
  const [c, choose] = useCurrency(fallbackFor(lang));
  return (
    <div className={className}>
      <div role="radiogroup" aria-label={tx("Currency")} className="inline-flex rounded-full bg-bg-2 p-1">
        {currencies.map((x) => (
          <button key={x} role="radio" aria-checked={c === x} onClick={() => choose(x)}
            className={`h-9 min-w-14 rounded-full px-3 text-sm font-semibold transition ${c === x ? "bg-card text-ink shadow-[0_2px_8px_-2px_rgba(0,0,0,.2)]" : "text-ink-3 hover:text-ink"}`}>{x}</button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-ink-3"><T vars={{ date: RATES_DATE }}>{"Indicative rates of {date}. You pay the amount on your written quote."}</T></p>
    </div>
  );
}

/** "3 days" in the visitor's language. */
export function Days({ n }: { n: number }) {
  return <T vars={{ n }}>{n === 1 ? "{n} day" : "{n} days"}</T>;
}
