"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { company } from "@/content/site";
import { sendEnquiry, type Enquiry } from "@/lib/enquiry";
import { Icon } from "./Icon";

export const inputCls =
  "mt-1.5 h-12 w-full rounded-2xl border border-line bg-card px-4 text-[16px] outline-none transition placeholder:text-ink-3 focus:border-[var(--teal)] focus:ring-4 focus:ring-[color-mix(in_oklch,var(--teal)_18%,transparent)]";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}{hint && <span className="ml-1.5 font-normal text-ink-3">{hint}</span>}</span>
      {children}
    </label>
  );
}

export function Consent({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-bg-2 p-4 text-sm leading-relaxed">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--teal)]" required />
      <span>
        KIMO SAFARIS may keep my details to contact me about this request, as explained in the{" "}
        <Link href="/privacy" className="font-semibold underline underline-offset-2">privacy notice</Link>. I can ask to see or delete them at any time.
      </span>
    </label>
  );
}

function whatsappText(e: Enquiry) {
  return [`Hello KIMO SAFARIS — ${e.kind} request`, e.purpose && `Purpose: ${e.purpose}`, e.destination && `Destination: ${e.destination}`,
    e.travel_month && `When: ${e.travel_month}`, `Name: ${e.name}`, e.message].filter(Boolean).join("\n");
}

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
    if (r.ok) { setRef(r.ref); setState("done"); navigator.vibrate?.([12, 60, 12]); }
    else { setError(r.error); setState("error"); setShake((s) => s + 1); navigator.vibrate?.([20, 40, 20, 40, 20]); }
  }

  const fallback = last && company.whatsapp
    ? `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(whatsappText(last))}`
    : null;

  return { state, ref, error, submit, fallback, shake, reset: () => setState("idle") };
}

export function ErrorNote({ error, fallback, shake }: { error: string; fallback: string | null; shake: number }) {
  return (
    <div key={shake} className="shake rounded-2xl border border-[oklch(0.64_0.2_25/0.35)] bg-[oklch(0.64_0.2_25/0.08)] p-4 text-sm" role="alert">
      <p className="font-semibold">{error}</p>
      <p className="mt-1 text-ink-2">
        {fallback ? <a href={fallback} className="font-semibold underline">Send it on WhatsApp instead</a> : <>Or reach us on the <Link href="/contact" className="font-semibold underline">contact page</Link>.</>}
      </p>
    </div>
  );
}

export function Done({ refCode, title = "Request received.", children }: { refCode: string; title?: string; children?: ReactNode }) {
  return (
    <div className="text-center" style={{ animation: "pop .6s cubic-bezier(.3,1.5,.5,1) both" }}>
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-teal text-white"><Icon name="check" size={30} strokeWidth={2.6} /></span>
      <h3 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-ink-2">Your reference</p>
      <p className="tnum mt-1 font-mono text-2xl font-semibold tracking-[0.12em]">{refCode}</p>
      <div className="mt-4 text-ink-2">{children ?? "An advisor will contact you, usually within one working day."}</div>
    </div>
  );
}
