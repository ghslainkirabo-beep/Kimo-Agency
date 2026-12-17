"use client";
import { haptic } from "@/lib/haptics";
import { SplitTitle } from "./TextFx";
import { island } from "./Island";
import { CopyButton } from "./CopyButton";
import { Link, T } from "@/i18n/client";
import { useEffect, useState, type ReactNode } from "react";
import { company } from "@/content/site";
import { sendEnquiry, type Enquiry } from "@/lib/enquiry";
import { Icon } from "./Icon";

export const inputCls =
  "mt-1.5 h-12 w-full rounded-2xl border border-line bg-card px-4 text-[16px] outline-none transition placeholder:text-ink-3 focus:border-[var(--teal)] focus:ring-4 focus:ring-[color-mix(in_oklch,var(--teal)_18%,transparent)]";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium"><T>{label}</T>{hint && <span className="ml-1.5 font-normal text-ink-3"><T>{hint}</T></span>}</span>
      {children}
    </label>
  );
}

export function Consent({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-bg-2 p-4 text-sm leading-relaxed">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--teal)]" required />
      <span>
        <T>{"KIMO Travel Agency may keep my details to contact me about this request, as explained in the"}</T>{" "}
        <Link href="/privacy" className="font-semibold underline underline-offset-2"><T>{"privacy notice"}</T></Link><T>{". I can ask to see or delete them at any time."}</T> </span>
    </label>
  );
}

function whatsappText(e: Enquiry) {
  return [`Hello KIMO Travel Agency — ${e.kind} request`, e.purpose && `Purpose: ${e.purpose}`, e.destination && `Destination: ${e.destination}`,
    e.travel_month && `When: ${e.travel_month}`, `Name: ${e.name}`, e.message].filter(Boolean).join("\n");
}

/** Parkinson's law — shrink the task: remember the visitor's own name, phone and email on this device only,
 *  so the next form is already filled. Shown openly with a one-tap "Clear". Nothing extra is sent anywhere. */
type Me = { name: string; phone: string; email: string };
const ME = "kimo-me";
export function useMe(fill: (m: Me) => void) {
  const [had, setHad] = useState(false);
  useEffect(() => {
    try { const m = JSON.parse(localStorage.getItem(ME) || "null") as Me | null; if (m?.name || m?.phone) { fill(m); setHad(true); } } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const forget = () => {
    let prev: Me | null = null;
    try { prev = JSON.parse(localStorage.getItem(ME) || "null"); localStorage.removeItem(ME); } catch {}
    fill({ name: "", phone: "", email: "" }); setHad(false);
    island("Your details were removed from this device", "info", prev ? () => { try { localStorage.setItem(ME, JSON.stringify(prev)); } catch {} fill(prev!); setHad(true); } : undefined);
  };
  return { had, forget };
}
export function MeNote({ me }: { me: { had: boolean; forget: () => void } }) {
  if (!me.had) return null;
  return <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-3"><T>{"Filled in from your last message on this device."}</T> <button type="button" onClick={me.forget} className="font-semibold text-ink-2 underline underline-offset-2"><T>{"Clear"}</T></button></p>;
}
/** Postel's + Miller's laws: accept 07…, 2507… or +2507… and show it in easy chunks: +250 788 123 456. */
export function tidyPhone(v: string) {
  let d = v.replace(/[^\d+]/g, "");
  if (/^0?7\d/.test(d)) d = "+250" + d.replace(/^0/, "");
  else if (/^2507/.test(d)) d = "+" + d;
  if (!d.startsWith("+250")) return v;
  const r = d.slice(4, 13);
  return ("+250 " + r.replace(/(\d{3})(?=\d)/g, "$1 ")).trimEnd();
}
/** Phone fields start with Rwanda's +250 so people type only their own number. */
export const phoneStart = (v: string, set: (s: string) => void) => () => { if (!v) set("+250 "); };

/** Submit + states shared by every form. */
export function useEnquiry() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");
  const [last, setLast] = useState<Enquiry | null>(null);
  const [shake, setShake] = useState(0);

  async function submit(e: Enquiry) {
    setLast(e);
    setState("sending");
    const r = await sendEnquiry(e);
    if (r.ok) {
      setRef(r.ref); setState("done"); haptic("success");
      try { if (e.name && e.phone) localStorage.setItem(ME, JSON.stringify({ name: e.name, phone: e.phone, email: e.email ?? "" })); } catch {}
    }
    else { setError(r.error); setState("error"); setShake((s) => s + 1); haptic("error"); }
  }

  const fallback = last && company.whatsapp
    ? `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(whatsappText(last))}`
    : null;

  return { state, ref, error, submit, fallback, shake, reset: () => setState("idle") };
}

export function ErrorNote({ error, fallback, shake }: { error: string; fallback: string | null; shake: number }) {
  return (
    <div key={shake} className="shake rounded-2xl border border-[#C2412D59] bg-[#C2412D14] p-4 text-sm" role="alert">
      <p className="font-semibold"><T>{error}</T></p>
      <p className="mt-1 text-ink-2">
        {fallback ? <a href={fallback} className="font-semibold underline"><T>{"Send it on WhatsApp instead"}</T></a> : <><T>{"Or reach us on the"}</T> <Link href="/contact" className="font-semibold underline"><T>{"contact page"}</T></Link>.</>}
      </p>
    </div>
  );
}

export function Done({ refCode, title = "Request received.", children }: { refCode: string; title?: string; children?: ReactNode }) {
  return (
    <div className="text-center" style={{ animation: "pop .6s cubic-bezier(.3,1.5,.5,1) both" }}>
      <div className="relative mx-auto grid size-28 place-items-center">
        {/* the boarding-pass stamp */}
        <div className="stamp grid size-28 place-items-center rounded-full border-[3px] border-dashed border-[var(--gold)] text-[var(--gold)]">
          <div className="grid size-[5.6rem] place-items-center rounded-full border-2 border-[var(--gold)] text-center leading-none">
            <span className="text-[10px] font-bold tracking-[.2em]">KIMO</span>
            <Icon name="check" size={26} strokeWidth={2.8} />
            <span className="tnum font-mono text-[9px] font-semibold tracking-[.08em]">{refCode}</span>
          </div>
        </div>
        {[[-58, -40], [56, -46], [-64, 22], [62, 30], [0, -66], [-26, 60], [30, 62], [70, -6]].map(([x, y], i) => (
          <span key={i} aria-hidden className="spark" style={{ ["--x" as string]: `${x}px`, ["--y" as string]: `${y}px`, background: i % 2 ? "var(--gold)" : "var(--teal)" }} />
        ))}
      </div>
      <h3 className="mt-5 text-2xl font-semibold tracking-tight"><SplitTitle text={title} /></h3>
      <p className="mt-2 text-ink-2"><T>{"Your reference"}</T></p>
      <p className="mt-1 flex items-center justify-center gap-1"><span className="tnum font-mono text-2xl font-semibold tracking-[0.12em]"><T>{refCode}</T></span><CopyButton text={refCode} label="Copy reference" /></p>
      <div className="mt-4 text-ink-2">{children ?? <T>{"An advisor will contact you, usually within one working day."}</T>}</div>
      <p className="mt-4 text-sm"><Link href={`/track?ref=${encodeURIComponent(refCode)}`} className="font-semibold text-teal-ink underline underline-offset-2"><T>{"Track this request"}</T></Link></p>
    </div>
  );
}
