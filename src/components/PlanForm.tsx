"use client";
import { haptic } from "@/lib/haptics";
import { T, useT } from "@/i18n/client";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { destinations, purposes, type Purpose } from "@/content/site";
import { Consent, Done, ErrorNote, Field, MeNote, inputCls, phoneStart, tidyPhone, useEnquiry, useMe } from "./forms";
import { Icon } from "./Icon";
import { island } from "./Island";

const stepsTitles = ["Why", "Where", "When", "You"];

export function PlanForm() {
  const tx = useT();
  const sp = useSearchParams();
  const [step, setStep] = useState(0);
  const [why, setWhy] = useState<Purpose | "">("");
  const [to, setTo] = useState("");
  const [other, setOther] = useState("");
  const [when, setWhen] = useState("");
  const [notes, setNotes] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [via, setVia] = useState("whatsapp");
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState("");
  const q = useEnquiry();
  const me = useMe((m) => { setName(m.name); setPhone(m.phone); setEmail(m.email); });
  const [all, setAll] = useState(false);

  // Zeigarnik effect: an unfinished plan is kept on this device, so people pick up where they stopped.
  const DRAFT = "kimo-plan-draft";
  const [resumed, setResumed] = useState(false);
  useEffect(() => {
    if (sp.get("for") || sp.get("to")) return;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) || "null");
      if (d && Date.now() - d.at < 30 * 864e5 && d.why) {
        setWhy(d.why); setTo(d.to ?? ""); setOther(d.other ?? ""); setWhen(d.when ?? ""); setNotes(d.notes ?? ""); setStep(Math.min(d.step ?? 0, 3)); setResumed(true);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!why) return;
    try { localStorage.setItem(DRAFT, JSON.stringify({ why, to, other, when, notes, step, at: Date.now() })); } catch {}
  }, [why, to, other, when, notes, step]);
  useEffect(() => { if (q.state === "done") try { localStorage.removeItem(DRAFT); } catch {} }, [q.state]);
  const startOver = () => {
    const prev = { why, to, other, when, notes, step };
    try { localStorage.removeItem(DRAFT); } catch {}
    setWhy(""); setTo(""); setOther(""); setWhen(""); setNotes(""); setStep(0); setResumed(false);
    island("Answers cleared", "info", () => { setWhy(prev.why); setTo(prev.to); setOther(prev.other); setWhen(prev.when); setNotes(prev.notes); setStep(prev.step); });
  };

  // Arriving from the boarding pass or a destination card: skip what we know.
  useEffect(() => {
    const f = sp.get("for") as Purpose | null, t = sp.get("to"), w = sp.get("when");
    if (f && purposes.some((p) => p.id === f)) setWhy(f);
    if (t && destinations.some((d) => d.code === t)) setTo(t);
    if (w) setWhen(w);
    if (f && t) setStep(2); else if (f) setStep(1);
  }, [sp]);

  const dest = destinations.find((d) => d.code === to);
  const popular = destinations.filter((d) => !why || d.for.includes(why as Purpose)).slice(0, 7);
  const shown = all ? destinations : dest && !popular.includes(dest) ? [...popular, dest] : popular;
  const canNext = [why !== "", to !== "" && (to !== "other" || other.trim() !== ""), true, name.trim() && phone.trim().length >= 6 && consent][step];

  const submit = () =>
    q.submit({
      kind: "plan", purpose: why, destination: to === "other" ? other : dest?.country, travel_month: when,
      name, phone, email, contact_via: via, message: notes, consent, website: hp,
    });

  if (q.state === "done")
    return (
      <div className="card p-8 sm:p-12">
        <Done refCode={q.ref} title="Your plan is on its way.">
          <T>{via === "call" ? "An advisor will call you, usually within one working day. Keep your reference — it is how you track every step." : via === "email" ? "An advisor will email you, usually within one working day. Keep your reference — it is how you track every step." : "An advisor will message you, usually within one working day. Keep your reference — it is how you track every step."}</T>
        </Done>
      </div>
    );

  return (
    <div className="card overflow-hidden">
      {/* progress */}
      {/* Connectedness: one line joins the four steps and fills as you go. */}
      <div className="relative border-b border-line px-4 pb-3 pt-5 sm:px-8">
        <div aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[2.05rem] h-[3px] rounded-full bg-line">
          <div className="h-full origin-left rounded-full bg-[var(--teal)] transition-transform duration-700 ease-[cubic-bezier(.2,.9,.25,1)]" style={{ transform: `scaleX(${step / (stepsTitles.length - 1)})` }} />
        </div>
        <ol className="relative grid grid-cols-4">
          {stepsTitles.map((t, i) => (
            <li key={t} className="flex justify-center">
              <button disabled={i > step} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}
                className={`flex min-h-11 flex-col items-center gap-1.5 text-xs font-semibold transition sm:text-sm ${i === step ? "text-ink" : i < step ? "text-teal-ink" : "text-ink-3"}`}>
                <span className={`tnum grid size-7 place-items-center rounded-full border-2 text-[12px] transition-all duration-500 ${i < step ? "border-[var(--teal)] bg-[var(--teal)] text-white" : i === step ? "scale-110 border-[var(--teal)] bg-card text-ink" : "border-line bg-card"}`}>
                  {i < step ? <Icon name="check" size={14} strokeWidth={3} /> : i + 1}
                </span>
                <T>{t}</T>
              </button>
            </li>
          ))}
        </ol>
        {/* Goal gradient: show how close the finish is. */}
        <p key={step} className="mt-3 text-center text-sm font-medium text-ink-3" style={{ animation: "fade-in .4s both" }}>
          <T>{step === 3 ? "Last step — almost done" : step === 2 ? "2 steps left" : step === 1 ? "3 steps left" : "4 short steps, about two minutes"}</T>
        </p>
        {resumed && (
          <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-ink-2"><T>{"We kept your answers from last time."}</T>
            <button type="button" onClick={startOver} className="font-semibold underline underline-offset-2"><T>{"Start over"}</T></button></p>
        )}
      </div>

      <div className="p-5 sm:p-9">
        {step === 0 && (
          <fieldset>
            <legend className="text-2xl font-semibold tracking-tight"><T>{"What is this journey for?"}</T></legend>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {purposes.map((p) => (
                <button key={p.id} type="button" onClick={() => { setWhy(p.id); setStep(1); haptic("tick"); }}
                  className={`haze-card rounded-3xl border p-5 text-left transition active:scale-[.97] ${why === p.id ? "border-[var(--teal)] bg-[color-mix(in_oklch,var(--teal)_10%,transparent)]" : "border-line hover:border-ink-3"}`}>
                  <Icon name={{ study: "study", work: "work", visit: "visa", travel: "plane", live: "home" }[p.id]} size={26} className="text-teal-ink" />
                  <p className="mt-4 text-lg font-semibold"><T>{p.label}</T></p>
                  <p className="text-sm text-ink-3"><T>{p.verb}</T></p>
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {step === 1 && (
          <fieldset>
            <legend className="text-2xl font-semibold tracking-tight"><T>{"Where to?"}</T></legend>
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {/* Choice overload: show the most asked-for places first; the rest are one tap away. */}
              {shown.map((d) => (
                <button key={d.code} type="button" onClick={() => { setTo(d.code); setStep(2); haptic("tick"); }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left text-[15px] font-medium transition active:scale-[.97] ${to === d.code ? "border-[var(--teal)] bg-[color-mix(in_oklch,var(--teal)_10%,transparent)]" : "border-line hover:border-ink-3"}`}>
                  <span className={`fi fi-${d.code} shrink-0 rounded-[3px]`} /><T>{d.country}</T>
                </button>
              ))}
              {!all && <button type="button" onClick={() => setAll(true)}
                className="rounded-2xl border border-dashed border-line px-3.5 py-3 text-left text-[15px] font-medium text-ink-2 hover:border-ink-3"><T>{"More countries"}</T> <span className="tnum text-ink-3">+{destinations.length - 7}</span></button>}
              <button type="button" onClick={() => setTo("other")}
                className={`rounded-2xl border px-3.5 py-3 text-left text-[15px] font-medium ${to === "other" ? "border-[var(--teal)]" : "border-line"}`}><T>{"Somewhere else…"}</T></button>
            </div>
            {to === "other" && (
              <div className="mt-4 max-w-sm"><Field label="Which country?"><input autoFocus className={inputCls} value={other} onChange={(e) => setOther(e.target.value)} /></Field></div>
            )}
          </fieldset>
        )}

        {step === 2 && (
          <fieldset className="space-y-5">
            <legend className="text-2xl font-semibold tracking-tight"><T>{"When, and anything we should know?"}</T></legend>
            <Field label="When would you like to go?" hint="(optional)">
              <input type="month" className={inputCls} value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            <Field label="Tell us more" hint="(optional)">
              <textarea rows={4} className={`${inputCls} h-auto py-3`} value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder={why === "study" ? "Course you want, your last diploma, budget…" : why === "work" ? "Your trade or profession, years of experience, languages…" : "Who is travelling, dates, budget…"} />
            </Field>
          </fieldset>
        )}

        {step === 3 && (
          <fieldset className="space-y-4">
            <legend className="text-2xl font-semibold tracking-tight"><T>{"How do we reach you?"}</T></legend>
            <MeNote me={me} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name"><input autoComplete="name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Phone / WhatsApp"><input type="tel" autoComplete="tel" inputMode="tel" placeholder="+250 7…" onFocus={phoneStart(phone, setPhone)} className={inputCls} value={phone} onChange={(e) => setPhone(tidyPhone(e.target.value))} /></Field>
              <Field label="Email" hint="(optional)"><input type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label="Best way to reach you">
                <select className={inputCls} value={via} onChange={(e) => setVia(e.target.value)}>
                  <option value="whatsapp">{tx("WhatsApp")}</option><option value="call">{tx("Phone call")}</option><option value="email">{tx("Email")}</option>
                </select>
              </Field>
            </div>
            <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
            <Consent checked={consent} onChange={setConsent} />
            {q.state === "error" && <ErrorNote error={q.error} fallback={q.fallback} shake={q.shake} />}
          </fieldset>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className={`btn btn-ghost ${step === 0 ? "invisible" : ""}`}><T>{"Back"}</T></button>
          {step < 3 ? (
            <button type="button" disabled={!canNext} onClick={() => setStep((s) => s + 1)} className="btn btn-primary disabled:opacity-40"><T>{"Continue"}</T> <Icon name="arrow" size={18} /></button>
          ) : (
            <button type="button" disabled={!canNext || q.state === "sending"} onClick={submit} className="btn btn-gold disabled:opacity-40">
              <T>{q.state === "sending" ? "Sending…" : "Send my plan"}</T> <Icon name="plane" size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Live summary — a little boarding pass */}
      {(why || to) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-dashed border-line bg-bg-2/60 px-5 py-3 text-sm sm:px-9">
          <span className="font-semibold text-ink-3"><T>{"Your pass"}</T></span>
          {why && <span><T>{purposes.find((x) => x.id === why)?.label ?? why}</T></span>}
          <span className="tnum font-semibold">KGL → {dest?.iata ?? (to === "other" ? other || "…" : "…")}</span>
          {when && <span className="tnum"><T>{when}</T></span>}
        </div>
      )}
    </div>
  );
}
