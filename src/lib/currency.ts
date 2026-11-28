"use client";
import { haptic } from "@/lib/haptics";
import { useEffect, useState } from "react";

// Indicative mid-market rates. Update with the date when they move.
export const RATES = { USD: 1, RWF: 1466, EUR: 0.91 } as const;
export const RATES_DATE = "18 Nov 2026";
export type Currency = keyof typeof RATES;
export const currencies = Object.keys(RATES) as Currency[];
const KEY = "kimo-currency";

export function format(usd: number, c: Currency, locale = "en") {
  const v = usd * RATES[c];
  // Round like a price list: RWF to 10,000, others to 10.
  const r = c === "RWF" ? Math.round(v / 10000) * 10000 : Math.round(v / 10) * 10;
  const loc = locale === "rw" ? "en-RW" : locale === "fr" ? "fr-FR" : "en-US";
  return new Intl.NumberFormat(loc, { style: "currency", currency: c, maximumFractionDigits: 0 }).format(r);
}

/** The visitor's chosen currency, shared by every price on the page and remembered on this device. */
export function useCurrency(fallback: Currency = "USD") {
  const [c, set] = useState<Currency>(fallback);
  useEffect(() => {
    const read = () => { try { const v = localStorage.getItem(KEY) as Currency | null; if (v && v in RATES) set(v); } catch {} };
    read();
    window.addEventListener("kimo-currency", read);
    return () => window.removeEventListener("kimo-currency", read);
  }, []);
  const choose = (v: Currency) => {
    try { localStorage.setItem(KEY, v); } catch {}
    set(v);
    window.dispatchEvent(new Event("kimo-currency"));
    haptic("tick");
  };
  return [c, choose] as const;
}
