"use client";
import { useState, type FormEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { supa } from "@/lib/supabase";
import { haptic } from "@/lib/haptics";
import { tidyPhone } from "@/components/forms";

/** Send a plan from inside the account. The form lives here, so the person never leaves the account. */
export function InsidePlan({ userId, email, profileName, purpose = "work", destination = "", onDone, onSent, onPrivacy }: {
  userId: string; email?: string; profileName?: string; purpose?: string; destination?: string; onDone?: () => void; onSent?: () => void; onPrivacy?: () => void;
}) {
  const tx = useT();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [refCode, setRefCode] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim();
    const phone = tidyPhone(String(f.get("phone") || "").trim());
    const purpose = String(f.get("purpose") || "work");
    const message = String(f.get("message") || "").trim();
    if (name.length < 2) { setError(tx("Please write your full name.")); haptic("error"); return; }
    if (phone.replace(/\D/g, "").length < 9) { setError(tx("Please write a phone number we can reach.")); haptic("error"); return; }
    if (message.length < 10) { setError(tx("Tell us a little more, in one or two sentences.")); haptic("error"); return; }
    setState("sending"); setError("");
    const ref = `KIMO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const { error: err } = await supa().from("enquiries").insert({
      ref, user_id: userId, source: "account", name: name.slice(0, 120), email: email || null, phone: phone.slice(0, 40),
      kind: "plan", purpose, destination: String(f.get("destination") || "").slice(0, 80) || null,
      travel_month: String(f.get("when") || "").slice(0, 7) || null,
      message: message.slice(0, 2000), consent_at: new Date().toISOString(),
    });
    if (err) { setState("error"); setError(tx("Could not send. Check your connection and try again.")); haptic("error"); return; }
    setRefCode(ref); setState("done"); haptic("success");
    try { localStorage.setItem("kimo-me", JSON.stringify({ name, phone, email: email ?? "" })); } catch {}
    onSent?.();
  };

  if (state === "done") {
    return (
      <div className="pt-inside-done" role="status">
        <span className="pt-inside-stamp"><Icon name="check" size={26} strokeWidth={2.6} /></span>
        <p className="pt-inside-h"><T>{"Plan sent. We have it."}</T></p>
        <p className="pt-sub"><T vars={{ r: refCode }}>{"Your reference is {r}. An advisor replies here in Messages and on your phone, usually within one working day."}</T></p>
        <button type="button" className="pt-btn pt-btn-sm mt-2" data-haptic onClick={onDone}><T>{"Back"}</T></button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="pt-inside-form">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="pt-f"><span><T>{"Full name"}</T></span>
          <input name="name" defaultValue={profileName || ""} className="pt-in" autoComplete="name" /></label>
        <label className="pt-f"><span><T>{"Phone (WhatsApp)"}</T></span>
          <input name="phone" className="pt-in" type="tel" autoComplete="tel" placeholder="+250 …" /></label>
        <label className="pt-f"><span><T>{"I want to"}</T></span>
          <select name="purpose" className="pt-in" defaultValue={purpose}>
            <option value="job-rw">{tx("A job in Rwanda")}</option>
            <option value="work">{tx("Work abroad")}</option>
            <option value="study">{tx("Study abroad")}</option>
            <option value="live">{tx("Live abroad")}</option>
            <option value="visit">{tx("Get a visa")}</option>
            <option value="travel">{tx("Travel or vacation")}</option>
          </select></label>
        <label className="pt-f"><span><T>{"Country (if you know it)"}</T></span>
          <input name="destination" className="pt-in" defaultValue={destination} placeholder={tx("e.g. Germany")} /></label>
        <label className="pt-f sm:col-span-2"><span><T>{"When do you want to go?"}</T></span>
          <input name="when" type="month" className="pt-in" /></label>
        <label className="pt-f sm:col-span-2"><span><T>{"Tell us your plan"}</T></span>
          <textarea name="message" rows={3} className="pt-in" placeholder={tx("e.g. I want a checked job in a hotel in Germany from March. I have a passport and 3 years of experience.")} /></label>
      </div>
      <label className="mt-3 flex items-start gap-2 text-[14px] text-white/80">
        <input type="checkbox" required className="mt-1" />
        <span><T>{"I agree that KIMO keeps my details to contact me about this plan, as in the"}</T>{" "}
          <button type="button" className="underline" onClick={onPrivacy}><T>{"privacy notice"}</T></button>.</span>
      </label>
      {error && <p role="alert" className="pt-inside-err"><Icon name="x" size={14} /><span>{error}</span></p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className="pt-btn" disabled={state === "sending"} data-haptic>
          {state === "sending" ? <T>{"Sending…"}</T> : <><T>{"Send my plan"}</T><Icon name="arrow" size={16} /></>}
        </button>
        <button type="button" className="pt-btn pt-btn-ghost" data-haptic onClick={onDone}><T>{"Not now"}</T></button>
      </div>
    </form>
  );
}
