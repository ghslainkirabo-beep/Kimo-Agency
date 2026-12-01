"use client";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/client";
import { clock, vsKigali } from "@/lib/time";

/** The time now in a city, and how far it is from Kigali; updates every 30 s. */
export function LiveClock({ tz }: { tz: string }) {
  const tx = useT();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  return (
    <>
      <span className="tnum block text-3xl font-semibold tracking-tight">{now ? clock(tz, now) : "––:––"}</span>
      <span className="block text-sm text-ink-3">{now ? vsKigali(tz, now, tx) : " "}</span>
    </>
  );
}
