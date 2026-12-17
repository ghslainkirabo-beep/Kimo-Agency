"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "./Icon";
import { Field, inputCls, phoneStart, tidyPhone } from "./forms";
import { supa } from "@/lib/supabase";
import { company } from "@/content/site";
import { haptic } from "@/lib/haptics";

type Tracked = {
  ref: string; kind: string; purpose: string | null; destination: string | null; travel_month: string | null;
  status: "new" | "contacted" | "in-progress" | "closed";
  reply: string | null; replied_at: string | null; created_at: string; updated_at: string | null;
};

const PURPOSE: Record<string, string> = { "job-rw": "Job in Rwanda", study: "Study", work: "Work", visit: "Visit", travel: "Travel", live: "Live", flight: "Flight", contact: "General question", plan: "Journey plan", review: "Review", "safety-report": "Safety report" };
const STEPS = ["Received", "Contacted", "In progress", "Closed"] as const;
const stepIndex = (s: Tracked["status"]) => (s === "new" ? 0 : s === "contacted" ? 1 : s === "in-progress" ? 2 : 3);
const fmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const when = (iso: string) => fmt.format(new Date(iso));

/** Track a request with the KIMO reference and phone number. Works without an account. */
export function TrackRequest() {
  const tx = useT();
  const sp = useSearchParams();
  const [ref, setRef] = useState("");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "missing" | "error">("idle");
  const [req, setReq] = useState<Tracked | null>(null);

  useEffect(() => {
    const r = sp.get("ref");
    if (r) setRef(r.toUpperCase());
    try {
      const m = JSON.parse(localStorage.getItem("kimo-me") || "null") as { phone?: string } | null;
      if (m?.phone) setPhone((p) => p || m.phone || "");
    } catch {}
  }, [sp]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = ref.trim().toUpperCase();
    if (!r || phone.replace(/\D/g, "").length < 7) return;
    setState("loading");
    setReq(null);
    try {
      const { data, error } = await supa().rpc("track_enquiry", { p_ref: r, p_phone: phone });
      if (error) { setState("error"); haptic("error"); return; }
      if (!data) { setState("missing"); haptic("error"); return; }
      setReq(data as Tracked);
      setState("done");
      haptic("success");
    } catch {
      setState("error");
      haptic("error");
    }
  }

  const reset = () => { setState("idle"); setReq(null); };

  if (state === "done" && req) {
    const i = stepIndex(req.status);
    return (
      <div className="card p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow"><T>{"Your request"}</T></p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight">
              {tx(PURPOSE[req.purpose ?? req.kind] ?? req.kind)}{req.destination ? ` · ${req.destination}` : ""}
            </h3>
            <p className="mt-1 text-sm text-ink-3">
              <span className="tnum font-mono font-semibold text-ink-2">{req.ref}</span> · <T>{"Sent"}</T> {when(req.created_at)}{req.travel_month ? ` · ${req.travel_month}` : ""}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg-2 px-3 py-1.5 text-sm font-semibold">
            <Icon name={req.status === "closed" ? "check" : "clock"} size={14} />
            <T>{req.status === "new" ? "Received" : req.status === "contacted" ? "Contacted" : req.status === "in-progress" ? "In progress" : "Closed"}</T>
          </span>
        </div>

        <ol className="mt-6 grid grid-cols-4 gap-2" aria-label={tx("Progress")}>
          {STEPS.map((s, n) => {
            const on = n <= i, now = n === i;
            return (
              <li key={s} className="flex flex-col items-center gap-2 text-center">
                <span aria-hidden className={`grid size-8 place-items-center rounded-full border-2 text-xs font-bold ${on ? "border-[var(--teal)] bg-[var(--teal)] text-white" : "border-line bg-card text-ink-3"} ${now ? "ring-4 ring-[color-mix(in_oklch,var(--teal)_22%,transparent)]" : ""}`}>
                  {on ? <Icon name="check" size={14} strokeWidth={3} /> : n + 1}
                </span>
                <span className={`text-xs font-semibold sm:text-sm ${on ? "text-ink" : "text-ink-3"}`}><T>{s}</T></span>
              </li>
            );
          })}
        </ol>

        {req.reply ? (
          <div className="mt-6 rounded-2xl border border-line bg-bg-2 p-4 sm:p-5" role="note">
            <p className="text-sm font-semibold text-ink-2"><Icon name="chat" size={14} className="mr-1.5 inline" /><T>{"KIMO reply"}</T>{req.replied_at ? ` · ${when(req.replied_at)}` : ""}</p>
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{req.reply}</p>
          </div>
        ) : (
          <p className="mt-6 flex items-start gap-2 rounded-2xl bg-bg-2 p-4 text-[15px] text-ink-2">
            <Icon name="clock" size={16} className="mt-0.5 shrink-0" />
            <T>{"An advisor is looking at your request. KIMO's reply will appear here."}</T>
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" data-haptic onClick={reset}><T>{"Track another request"}</T></button>
          {company.whatsapp && <a className="btn btn-ghost" href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener noreferrer"><T>{"Ask us on WhatsApp"}</T></a>}
        </div>
        <p className="mt-4 text-sm text-ink-3"><T>{"A KIMO account is not needed. Keep your reference and phone number to come back to this page."}</T></p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-8">
      <p className="text-ink-2"><T>{"Enter the KIMO reference and the phone number you used when you sent the request. You do not need an account."}</T></p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="KIMO reference">
          <input className={`${inputCls} font-mono uppercase`} value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder="KS-ABC123" autoCapitalize="characters" autoComplete="off" spellCheck={false} />
        </Field>
        <Field label="Phone number you used">
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="+250 7…" onFocus={phoneStart(phone, setPhone)} className={inputCls} value={phone} onChange={(e) => setPhone(tidyPhone(e.target.value))} />
        </Field>
      </div>
      {state === "missing" && (
        <p role="alert" className="rounded-2xl border border-[#C2412D59] bg-[#C2412D14] p-4 text-sm">
          <span className="font-semibold"><T>{"We did not find this request. Check the reference and the phone number you used."}</T></span>
        </p>
      )}
      {state === "error" && (
        <p role="alert" className="rounded-2xl border border-[#C2412D59] bg-[#C2412D14] p-4 text-sm">
          <span className="font-semibold"><T>{"Could not check right now. Check your connection and try again."}</T></span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state === "loading" || !ref.trim() || phone.replace(/\D/g, "").length < 7} className="btn btn-primary disabled:opacity-40" data-haptic>
          <T>{state === "loading" ? "Checking…" : "Track my request"}</T> <Icon name="search" size={18} />
        </button>
        <Link href="/contact" className="text-sm font-semibold text-teal-ink underline underline-offset-2"><T>{"Lost your reference? Contact us"}</T></Link>
      </div>
    </form>
  );
}
