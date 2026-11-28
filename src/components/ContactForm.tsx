"use client";
import { T } from "@/i18n/client";
import { useState } from "react";
import { Consent, Done, ErrorNote, Field, MeNote, inputCls, phoneStart, tidyPhone, useEnquiry, useMe } from "./forms";

export function ContactForm({ kind = "contact" as "contact" | "safety-report", cta = "Send message" }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState("");
  const q = useEnquiry();
  const me = useMe((m) => { setName(m.name); setPhone(m.phone); setEmail(m.email); });
  if (q.state === "done") return <div className="card p-8"><Done refCode={q.ref} title={kind === "safety-report" ? "Thank you for warning others." : "Message received."} /></div>;
  const ok = name.trim() && phone.trim().length >= 6 && message.trim() && consent;
  return (
    <div className="card space-y-4 p-5 sm:p-8">
      <MeNote me={me} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name"><input autoComplete="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Phone / WhatsApp"><input type="tel" inputMode="tel" autoComplete="tel" placeholder="+250 7…" onFocus={phoneStart(phone, setPhone)} className={inputCls} value={phone} onChange={(e) => setPhone(tidyPhone(e.target.value))} /></Field>
      </div>
      <Field label="Email" hint="(optional)"><input type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label={kind === "safety-report" ? "What happened? Who contacted you, and how?" : "Your message"}>
        <textarea rows={5} className={`${inputCls} h-auto py-3`} value={message} onChange={(e) => setMessage(e.target.value)} />
      </Field>
      <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
      <Consent checked={consent} onChange={setConsent} />
      {q.state === "error" && <ErrorNote error={q.error} fallback={q.fallback} shake={q.shake} />}
      <button type="button" disabled={!ok || q.state === "sending"} onClick={() => q.submit({ kind, name, phone, email, message, consent, website: hp })}
        className="btn btn-primary disabled:opacity-40"><T>{q.state === "sending" ? "Sending…" : cta}</T></button>
    </div>
  );
}
