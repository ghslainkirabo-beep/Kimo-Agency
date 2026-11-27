"use client";
import { useState } from "react";
import { Consent, Done, ErrorNote, Field, inputCls, useEnquiry } from "./forms";
import { Icon } from "./Icon";

function Stepper({ label, v, set, min }: { label: string; v: number; set: (n: number) => void; min: number }) {
return (
  <div>
    <span className="text-sm font-medium">{label}</span>
    <div className="mt-1.5 flex h-12 items-center justify-between rounded-2xl border border-line bg-card px-1.5">
      <button type="button" aria-label={`Fewer ${label}`} onClick={() => set(Math.max(min, v - 1))} className="grid size-9 place-items-center rounded-full text-xl active:scale-90 hover:bg-bg-2">−</button>
      <span className="tnum text-lg font-semibold">{v}</span>
      <button type="button" aria-label={`More ${label}`} onClick={() => set(Math.min(9, v + 1))} className="grid size-9 place-items-center rounded-full text-xl active:scale-90 hover:bg-bg-2">+</button>
    </div>
  </div>
  );
}

/** Flight request: an agent replies with real fares (instant booking comes later). */
export function FareForm() {
  const [trip, setTrip] = useState<"return" | "oneway" | "multi">("return");
  const [from, setFrom] = useState("Kigali (KGL)");
  const [to, setTo] = useState("");
  const [out, setOut] = useState("");
  const [back, setBack] = useState("");
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);
  const [cabin, setCabin] = useState("economy");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState("");
  const q = useEnquiry();
  const ok = to.trim() && out && name.trim() && phone.trim().length >= 6 && consent;

  if (q.state === "done") return <div className="card p-8"><Done refCode={q.ref} title="Fare request received.">We search the airlines and send you real fares and options.</Done></div>;

  return (
    <div className="card p-5 sm:p-8">
      <div className="flex flex-wrap gap-2">
        {([["return", "Return"], ["oneway", "One way"], ["multi", "Multi-city"]] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTrip(k)} className={`btn h-10 min-h-0 px-4 text-sm ${trip === k ? "btn-primary" : "btn-ghost"}`}>{l}</button>
        ))}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="From"><input className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><input className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} placeholder="City or airport" /></Field>
        <Field label="Depart"><input type="date" className={inputCls} value={out} onChange={(e) => setOut(e.target.value)} /></Field>
        {trip === "return" ? <Field label="Return"><input type="date" className={inputCls} value={back} min={out} onChange={(e) => setBack(e.target.value)} /></Field>
          : <Field label="Cabin"><select className={inputCls} value={cabin} onChange={(e) => setCabin(e.target.value)}><option value="economy">Economy</option><option value="premium">Premium economy</option><option value="business">Business</option></select></Field>}
        <Stepper label="Adults" v={adults} set={setAdults} min={1} />
        <Stepper label="Children" v={kids} set={setKids} min={0} />
        {trip === "return" && <Field label="Cabin"><select className={inputCls} value={cabin} onChange={(e) => setCabin(e.target.value)}><option value="economy">Economy</option><option value="premium">Premium economy</option><option value="business">Business</option></select></Field>}
      </div>
      {trip === "multi" && <p className="mt-3 text-sm text-ink-3">Add the other legs in your message to the advisor after we call — or list them here in the “To” box.</p>}
      <div className="mt-6 grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
        <Field label="Your name"><input autoComplete="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Phone / WhatsApp"><input type="tel" inputMode="tel" autoComplete="tel" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      </div>
      <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
      <div className="mt-4"><Consent checked={consent} onChange={setConsent} /></div>
      {q.state === "error" && <div className="mt-4"><ErrorNote error={q.error} fallback={q.fallback} shake={q.shake} /></div>}
      <button type="button" disabled={!ok || q.state === "sending"} className="btn btn-gold mt-6 w-full sm:w-auto disabled:opacity-40"
        onClick={() => q.submit({ kind: "flight", destination: to, travel_month: out.slice(0, 7), name, phone, consent, website: hp,
          details: { trip, from, to, depart: out, return: back, adults, children: kids, cabin } })}>
        {q.state === "sending" ? "Sending…" : "Get real fares"} <Icon name="plane" size={18} />
      </button>
    </div>
  );
}
