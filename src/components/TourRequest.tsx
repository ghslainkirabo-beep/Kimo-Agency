"use client";
import { T } from "@/i18n/client";
import { useState } from "react";
import type { Comfort } from "@/content/tours";
import { Consent, Done, ErrorNote, Field, inputCls, phoneStart, tidyPhone, useEnquiry } from "./forms";
import { Icon } from "./Icon";

export function TourRequest({ tour, comfort }: { tour: string; comfort: Comfort[] }) {
  const [level, setLevel] = useState<Comfort>(comfort.includes("Mid-range") ? "Mid-range" : comfort[0]);
  const [people, setPeople] = useState(2);
  const [month, setMonth] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState("");
  const q = useEnquiry();
  if (q.state === "done") return <Done refCode={q.ref} title="Trip request received."><T>{"You get a day-by-day plan and a written price per person."}</T></Done>;
  const ok = name.trim() && phone.trim().length >= 6 && consent;
  return (
    <div className="space-y-4">
      <div>
        <span className="text-sm font-medium"><T>{"Comfort level"}</T></span>
        <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-2xl bg-bg-2 p-1">
          {comfort.map((c) => (
            <button key={c} type="button" onClick={() => setLevel(c)} aria-pressed={level === c}
              className={`h-10 rounded-xl text-sm font-semibold transition ${level === c ? "bg-card shadow-[var(--shadow)]" : "text-ink-3"}`}><T>{c}</T></button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Travellers"><input type="number" min={1} max={40} className={inputCls} value={people} onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))} /></Field>
        <Field label="Month"><input type="month" className={inputCls} value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
      </div>
      <Field label="Full name"><input autoComplete="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Phone / WhatsApp"><input type="tel" placeholder="+250 7…" onFocus={phoneStart(phone, setPhone)} inputMode="tel" autoComplete="tel" className={inputCls} value={phone} onChange={(e) => setPhone(tidyPhone(e.target.value))} /></Field>
      <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
      <Consent checked={consent} onChange={setConsent} />
      {q.state === "error" && <ErrorNote error={q.error} fallback={q.fallback} shake={q.shake} />}
      <button type="button" disabled={!ok || q.state === "sending"} className="btn btn-gold w-full disabled:opacity-40"
        onClick={() => q.submit({ kind: "plan", purpose: "travel", destination: tour, travel_month: month, name, phone, consent, website: hp, details: { tour, comfort: level, travellers: people } })}>
        <T>{q.state === "sending" ? "Sending…" : "Request this trip"}</T> <Icon name="arrow" size={18} />
      </button>
    </div>
  );
}
