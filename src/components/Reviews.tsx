"use client";
import { haptic } from "@/lib/haptics";
import { RowArrows } from "./RowArrows";
import { T, useT } from "@/i18n/client";
import { useEffect, useState } from "react";
import { Field, inputCls, tidyPhone } from "./forms";
import { Icon } from "./Icon";
import { useSwipeClose } from "@/lib/swipe";
import { google } from "@/content/site";

type Review = { id: number; name: string; country: string | null; service: string; rating: number; body: string; created_at: string };
const services = [["study", "Study abroad"], ["work", "Work abroad"], ["visa", "Visa"], ["flight", "Flights"], ["tour", "Tour / safari"], ["other", "Other"]] as const;

function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return <span className="flex text-gold" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => (
    <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z" fill={i <= n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
  ))}</span>;
}

/** Real reviews only: submitted by clients, shown after staff approve them. */
export function Reviews({ topic, topicName }: { topic?: string; topicName?: string } = {}) {
  const [list, setList] = useState<Review[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch(`/api/reviews${topic ? `?topic=${topic}` : ""}`).then((r) => r.json()).then((j) => { if (j.reviews?.length) setList(j.reviews); }).catch(() => {}).finally(() => setLoading(false)); }, [topic]);

  return (
    <div aria-busy={loading}>
      {loading ? (
        <div className="-mx-5 -mb-6 flex gap-4 overflow-hidden px-5 pb-8">
          <span className="sr-only"><T>{"Loading reviews…"}</T></span>
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden className="card w-[84%] shrink-0 p-6 sm:w-[360px]">
              <span className="skeleton block h-4 w-24" />
              <span className="skeleton mt-4 block h-3.5 w-full" /><span className="skeleton mt-2.5 block h-3.5 w-[92%]" /><span className="skeleton mt-2.5 block h-3.5 w-[70%]" />
              <span className="skeleton mt-5 block h-3.5 w-32" />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="card flex min-h-56 flex-col items-start justify-center gap-4 p-7 sm:min-h-32 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xl font-semibold tracking-tight"><T>{topicName ? "No reviews of this trip yet." : "Our first stories are being written."}</T></p>
            <p className="mt-1 text-ink-2"><T>{topicName ? "Did this trip with us? Your words help the next traveller decide." : "We only show reviews from real clients, checked by our team. Travelled with us? Be one of the first."}</T></p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button onClick={() => setOpen(true)} className="btn btn-primary"><T>{"Write a review"}</T></button>
            <a href={google.review} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><T>{"Review us on Google"}</T></a>
          </div>
        </div>
      ) : (
        <>
          <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
            {list.map((r) => (
              <figure key={r.id} className="card w-[84%] shrink-0 snap-start p-6 sm:w-[360px]">
                <Stars n={r.rating} />
                <blockquote className="mt-3 text-[15px] leading-relaxed">“{r.body}”</blockquote>
                <figcaption className="mt-4 text-sm"><span className="font-semibold"><T>{r.name}</T></span>{r.country && <span className="text-ink-3"> · {r.country}</span>}
                  <span className="chip ml-2 !text-[11px]">{services.find((s) => s[0] === r.service)?.[1]}</span></figcaption>
              </figure>
            ))}
          </div>
          <RowArrows />
          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => setOpen(true)} className="btn btn-ghost"><T>{"Write a review"}</T></button>
            <a href={google.review} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><T>{"Review us on Google"}</T></a>
          </div>
        </>
      )}
      {open && <ReviewForm onClose={() => setOpen(false)} topic={topic} topicName={topicName} />}
    </div>
  );
}

function ReviewForm({ onClose, topic, topicName }: { onClose: () => void; topic?: string; topicName?: string }) {
  const tx = useT();
  const sheet = useSwipeClose<HTMLDivElement>(onClose);
  const [name, setName] = useState(""); const [country, setCountry] = useState(""); const [service, setService] = useState(topic ? "tour" : "");
  const [rating, setRating] = useState(0); const [body, setBody] = useState(""); const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false); const [hp, setHp] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle"); const [err, setErr] = useState("");
  const ok = name.trim() && service && rating && body.trim().length >= 20 && consent;
  const send = async () => {
    setState("sending");
    const r = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, country, service, rating, body, phone, consent, topic, website: hp }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) { setState("done"); haptic("success"); } else { setErr(j.error ?? "You seem to be offline."); setState("error"); haptic("error"); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={tx("Write a review")} className="fixed inset-0 z-[70] grid place-items-end bg-black/55 p-3 backdrop-blur-md sm:place-items-center" onClick={onClose}>
      <div ref={sheet} data-scroll className="card max-h-[92dvh] w-full max-w-lg overflow-y-auto p-6 pt-3 sm:pt-6" onClick={(e) => e.stopPropagation()} style={{ animation: "pop .45s cubic-bezier(.3,1.3,.5,1) both" }}>
        <span aria-hidden className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-[color-mix(in_oklch,var(--ink)_18%,transparent)] sm:hidden" />
        {state === "done" ? (
          <div className="py-6 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-teal text-white"><Icon name="check" size={26} strokeWidth={2.6} /></span>
            <p className="mt-4 text-xl font-semibold"><T>{"Thank you!"}</T></p><p className="mt-1 text-ink-2"><T>{"Our team checks every review before it appears."}</T></p>
            <button onClick={onClose} className="btn btn-primary mt-6"><T>{"Close"}</T></button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between"><p className="text-xl font-semibold">{topicName ? <><T>{"Review:"}</T> <T>{topicName}</T></> : <T>{"Your experience"}</T>}</p>
              <button onClick={onClose} aria-label={tx("Close")} className="grid size-10 place-items-center rounded-full hover:bg-bg-2"><Icon name="x" /></button></div>
            <div>
              <span className="text-sm font-medium"><T>{"Rating"}</T></span>
              <div className="mt-1.5 flex gap-1">{[1, 2, 3, 4, 5].map((i) => (
                <button key={i} type="button" aria-label={`${i} star${i > 1 ? "s" : ""}`} onClick={() => { setRating(i); haptic("tick"); }} className="grid size-11 place-items-center rounded-xl text-gold transition active:scale-90">
                  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z" fill={i <= rating ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                </button>))}</div>
            </div>
            <Field label="Service"><select className={inputCls} value={service} onChange={(e) => setService(e.target.value)}><option value="">{tx("Choose…")}</option>{services.map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Your name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Country" hint="(optional)"><input className={inputCls} value={country} onChange={(e) => setCountry(e.target.value)} /></Field>
            </div>
            <Field label="Your review"><textarea rows={4} className={`${inputCls} h-auto py-3`} value={body} onChange={(e) => setBody(e.target.value)} placeholder={tx("What did we help with, and how did it go?")} /></Field>
            <Field label="Phone" hint="(optional — only so we can confirm you are a client; never shown)"><input type="tel" className={inputCls} value={phone} onChange={(e) => setPhone(tidyPhone(e.target.value))} /></Field>
            <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
            <label className="flex items-start gap-3 rounded-2xl bg-bg-2 p-4 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 accent-[var(--teal)]" /><T>{"I agree that my name, country and review may be published on this website."}</T></label>
            {state === "error" && <p role="alert" className="shake rounded-2xl bg-[#C2412D14] p-3 text-sm font-semibold"><T>{err}</T></p>}
            <button disabled={!ok || state === "sending"} onClick={send} className="btn btn-primary w-full disabled:opacity-40"><T>{state === "sending" ? "Sending…" : "Send review"}</T></button>
          </div>
        )}
      </div>
    </div>
  );
}
