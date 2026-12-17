"use client";
import { useEffect, useRef, useState } from "react";
import { loadGsap } from "@/lib/gsap";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { sendEnquiry } from "@/lib/enquiry";
import { timeLeft } from "@/lib/jobs";

/** The job facts the apply sheet shows at the top. */
export type ApplyJob = {
  title: string; employer: string; city?: string | null; countryCode?: string;
  salary?: string | null; deadline?: string | null;
};

const START_OPTS = ["Right away", "In 2 weeks", "In a month"] as const;
const CV_OPTS = ["Yes, I can send it", "No, help me write one"] as const;
const SEND_STEPS = ["Saving your answers…", "Checking the job is still open…", "Sending it to KIMO staff…"] as const;

const onlyDigits = (v: string) => v.replace(/\D/g, "");

/** A short, calm multi-step apply flow: You → Fit → Review → Sent, then a live progress track. */
export function ApplyNotice({ job, onClose, onApply, signedIn = false }: {
  job: ApplyJob; onClose: () => void; onApply?: (extra: { coverLetter?: string }) => void; signedIn?: boolean;
}) {
  const tx = useT();
  const cardRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  const [step, setStep] = useState(0); // 0 You · 1 Fit · 2 Review
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [why, setWhy] = useState("");
  const [start, setStart] = useState<string>("");
  const [cv, setCv] = useState<string>("");
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<"form" | "sending" | "done" | "error">("form");
  const [sendIdx, setSendIdx] = useState(0);
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");
  const t = timeLeft(job.deadline ?? "", Date.now());

  // Remembered details from the last form on this device, and the email of a signed-in account.
  useEffect(() => {
    try {
      const m = JSON.parse(localStorage.getItem("kimo-me") || "null") as { name?: string; phone?: string; email?: string } | null;
      if (m?.name) setName(m.name);
      if (m?.phone) setPhone(m.phone);
      if (m?.email) setEmail(m.email);
    } catch {}
  }, []);

  // Mount motion: soft glass, gold seal, GSAP. Same calm look as before.
  useEffect(() => {
    const card = cardRef.current, scrim = scrimRef.current;
    if (!card) return;
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ctx: { revert: () => void } | undefined;
    let dead = false;
    loadGsap().then(({ gsap }) => {
      if (dead || calm) return;
      ctx = gsap.context(() => {
        gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: "power2.out" });
        gsap.fromTo(card, { opacity: 0, y: 34, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.62, ease: "power3.out", clearProps: "opacity,transform" });
        gsap.fromTo(card.querySelectorAll("[data-step]"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, delay: 0.18, ease: "power2.out", clearProps: "opacity,transform" });
        gsap.to(card.querySelector("[data-seal]"), { rotate: 360, duration: 26, ease: "none", repeat: -1 });
        gsap.fromTo(card.querySelector("[data-glow]"), { scale: 0.6, opacity: 0.85 }, { scale: 1.9, opacity: 0, duration: 2.4, ease: "power1.out", repeat: -1, repeatDelay: 0.5 });
      }, card);
    });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => {
      dead = true;
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = before;
      ctx?.revert();
    };
  }, []);

  const exit = (after: () => void) => {
    const card = cardRef.current;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { after(); return; }
    loadGsap().then(({ gsap }) => {
      gsap.to(card, { opacity: 0, y: 18, scale: 0.97, duration: 0.24, ease: "power2.in" });
      if (scrimRef.current) gsap.to(scrimRef.current, { opacity: 0, duration: 0.24, onComplete: after });
      else after();
    });
  };

  const canNext = step === 0
    ? name.trim().length >= 2 && onlyDigits(phone).length >= 7
    : step === 1
      ? why.trim().length >= 2 && start !== "" && cv !== ""
      : consent;

  const next = () => {
    if (!canNext) return;
    haptic("tick");
    setStep((s) => Math.min(s + 1, 2));
  };
  const back = () => { if (step > 0) { haptic("tap"); setStep((s) => s - 1); } };

  const submit = async () => {
    if (!canNext || phase === "sending") return;
    haptic("tap");
    setPhase("sending");
    setSendIdx(0);
    const tick = window.setInterval(() => setSendIdx((i) => Math.min(i + 1, SEND_STEPS.length - 1)), 650);
    const started = Date.now();
    const note = [
      `Start: ${start}. CV: ${cv}.`,
      why.trim() ? `Why fits: ${why.trim()}` : "",
    ].filter(Boolean).join(" ");

    if (signedIn) {
      onApply?.({ coverLetter: note });
      await new Promise((r) => setTimeout(r, Math.max(0, 1500 - (Date.now() - started))));
      window.clearInterval(tick);
      setPhase("done");
      haptic("success");
      return;
    }

    const r = await sendEnquiry({
      kind: "plan",
      purpose: "work",
      destination: job.countryCode ? job.countryCode.toUpperCase() : undefined,
      travel_month: start,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      contact_via: email.trim() ? "email" : "whatsapp",
      message: `Job application: ${job.title} at ${job.employer}${job.city ? `, ${job.city}` : ""}. ${note}`,
      details: { job: job.title, employer: job.employer, start, cv },
      consent,
    });
    await new Promise((r2) => setTimeout(r2, Math.max(0, 1500 - (Date.now() - started))));
    window.clearInterval(tick);
    if (r.ok) {
      setRef(r.ref);
      setPhase("done");
      haptic("success");
      try { localStorage.setItem("kimo-me", JSON.stringify({ name: name.trim(), phone: phone.trim(), email: email.trim() })); } catch {}
    } else {
      setError(r.error);
      setPhase("error");
      haptic("error");
    }
  };

  const stepTitles = ["You", "Fit", "Review"];

  return (
    <div className="an-wrap" role="dialog" aria-modal="true" aria-label={tx("Apply for this job")}>
      <button ref={scrimRef} type="button" className="an-scrim" aria-label={tx("Close")} onClick={() => exit(onClose)} />
      <div ref={cardRef} className="an-card">
        <button type="button" className="an-x" aria-label={tx("Close")} onClick={() => exit(onClose)}><Icon name="x" size={16} /></button>

        {/* Job header: the card the person just pressed, kept in view through every step. */}
        <div className="an-job" data-step>
          <p className="an-eyebrow"><T>{"KIMO · Apply"}</T></p>
          <h2 className="an-h">{job.title}</h2>
          <p className="an-for">
            {job.employer}{job.city ? ` · ${job.city}` : ""}{job.countryCode ? `, ${job.countryCode.toUpperCase()}` : ""}
            {job.salary ? ` · ${job.salary}` : ""}
          </p>
          {t.open && <p className="an-deadline"><Icon name="clock" size={13} /><T vars={{ t: t.text }}>{"{t} left to apply"}</T></p>}
        </div>

        {phase === "form" && (
          <>
            <ol className="an-prog" data-step aria-label={tx("Apply steps")}>
              {stepTitles.map((s, i) => (
                <li key={s} data-on={i <= step || undefined} data-now={i === step || undefined}>
                  <span className="an-prog-dot">{i < step ? <Icon name="check" size={12} strokeWidth={3} /> : i + 1}</span>
                  <span className="an-prog-l"><T>{s}</T></span>
                </li>
              ))}
            </ol>
            <p className="an-count" data-step><T vars={{ n: step + 1 }}>{"Step {n} of 3"}</T></p>

            <div key={step} className="an-pane">
              {step === 0 && (
                <>
                  <p className="an-p"><T>{"First, how KIMO can reach you about this job."}</T></p>
                  <label className="an-field">
                    <span className="an-label"><T>{"Full name"}</T></span>
                    <input className="an-in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={tx("Your name")} />
                  </label>
                  <label className="an-field">
                    <span className="an-label"><T>{"Phone or WhatsApp"}</T></span>
                    <input className="an-in" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" placeholder="+250 7__ ___ ___" />
                  </label>
                  <label className="an-field">
                    <span className="an-label"><T>{"Email (optional)"}</T></span>
                    <input className="an-in" value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="name@email.com" />
                  </label>
                  {signedIn && <p className="an-hint"><Icon name="check" size={13} /><T>{"This application is saved in your KIMO account."}</T></p>}
                </>
              )}

              {step === 1 && (
                <>
                  <p className="an-p"><T>{"Two short questions. The employer reads your answers with your CV."}</T></p>
                  <label className="an-field">
                    <span className="an-label"><T>{"Why are you a good fit for this job?"}</T></span>
                    <textarea className="an-in an-area" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder={tx("Your experience, skills or what you can do")} />
                  </label>
                  <div className="an-field">
                    <span className="an-label"><T>{"When can you start?"}</T></span>
                    <div className="an-chips" role="radiogroup" aria-label={tx("When can you start?")}>
                      {START_OPTS.map((o) => (
                        <button key={o} type="button" role="radio" aria-checked={start === o} className="an-chip" data-on={start === o || undefined} onClick={() => { haptic("tick"); setStart(o); }}>
                          <T>{o}</T>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="an-field">
                    <span className="an-label"><T>{"Do you have a CV?"}</T></span>
                    <div className="an-chips" role="radiogroup" aria-label={tx("Do you have a CV?")}>
                      {CV_OPTS.map((o) => (
                        <button key={o} type="button" role="radio" aria-checked={cv === o} className="an-chip" data-on={cv === o || undefined} onClick={() => { haptic("tick"); setCv(o); }}>
                          <T>{o}</T>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <p className="an-p"><T>{"Check your answers, then send."}</T></p>
                  <dl className="an-review">
                    <div><dt><T>{"Job"}</T></dt><dd>{job.title} · {job.employer}</dd></div>
                    {!signedIn && <div><dt><T>{"Name"}</T></dt><dd>{name}</dd></div>}
                    {!signedIn && <div><dt><T>{"Phone"}</T></dt><dd>{phone}{email ? ` · ${email}` : ""}</dd></div>}
                    <div><dt><T>{"Start"}</T></dt><dd>{start}</dd></div>
                    <div><dt><T>{"CV"}</T></dt><dd>{cv}</dd></div>
                    <div><dt><T>{"Why fits"}</T></dt><dd>{why.trim()}</dd></div>
                  </dl>
                  <label className="an-checkline">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span><T>{"KIMO Travel Agency may keep my details to contact me about this job, as in the"}</T>{" "}<Link href="/privacy" className="underline"><T>{"privacy notice"}</T></Link>.</span>
                  </label>
                  <p className="an-note"><Icon name="shield" size={15} /><T>{"You pay nothing to apply. KIMO never asks for money to reserve a job."}</T></p>
                </>
              )}
            </div>

            <div className="an-acts" data-step>
              {step > 0
                ? <button type="button" className="an-btn an-ghost" onClick={back}><T>{"Back"}</T></button>
                : <button type="button" className="an-btn an-ghost" onClick={() => exit(onClose)}><T>{"Cancel"}</T></button>}
              {step < 2
                ? <button type="button" className="an-btn an-btn-main" disabled={!canNext} onClick={next}><T>{"Continue"}</T><Icon name="arrow" size={16} /></button>
                : <button type="button" className="an-btn an-btn-main" disabled={!canNext} onClick={submit}><T>{"Send my application"}</T><Icon name="arrow" size={16} /></button>}
            </div>
          </>
        )}

        {phase === "sending" && (
          <div className="an-send" role="status" aria-live="polite">
            <div className="an-spin" aria-hidden><span /></div>
            <p className="an-send-h"><T>{"Sending your application…"}</T></p>
            <div className="an-bar" aria-hidden><span style={{ width: `${((sendIdx + 1) / SEND_STEPS.length) * 100}%` }} /></div>
            <ul className="an-send-list">
              {SEND_STEPS.map((s, i) => (
                <li key={s} data-on={i <= sendIdx || undefined} data-now={i === sendIdx || undefined}>
                  <span>{i < sendIdx ? <Icon name="check" size={11} strokeWidth={3} /> : i + 1}</span>
                  <T>{s}</T>
                </li>
              ))}
            </ul>
          </div>
        )}

        {phase === "error" && (
          <div className="an-err" role="alert">
            <p className="an-send-h"><T>{error || "Could not send right now."}</T></p>
            <div className="an-acts">
              <button type="button" className="an-btn an-btn-main" onClick={() => setPhase("form")}><T>{"Try again"}</T></button>
              <button type="button" className="an-btn an-ghost" onClick={() => exit(onClose)}><T>{"Close"}</T></button>
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="an-done">
            <div className="an-seal" aria-hidden>
              <span className="an-glow" data-glow />
              <svg viewBox="0 0 100 100" data-seal>
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 7" strokeLinecap="round" />
              </svg>
              <Icon name="check" size={26} strokeWidth={2.6} />
            </div>
            <h2 className="an-h"><T>{"Application sent."}</T></h2>
            <p className="an-p">
              {signedIn
                ? <T>{"It is saved in your account. You can follow each step in My applications."}</T>
                : <T>{"Keep your reference. Use it with your phone number to follow every step."}</T>}
            </p>
            {!signedIn && ref && (
              <p className="an-ref"><span><T>{"Your reference"}</T></span><b>{ref}</b></p>
            )}

            <ol className="an-track" aria-label={tx("Application progress")}>
              <li data-on data-done>
                <span className="an-track-dot"><Icon name="check" size={12} strokeWidth={3} /></span>
                <div><b><T>{"Application sent"}</T></b><p><T>{"Done now."}</T></p></div>
              </li>
              <li data-on data-now>
                <span className="an-track-dot"><span className="an-pulse" /></span>
                <div><b><T>{"KIMO staff review"}</T></b><p><T>{"Our team reads your application and checks the job. We read every one, one by one."}</T></p></div>
              </li>
              <li>
                <span className="an-track-dot">3</span>
                <div><b><T>{"Employer decides"}</T></b><p><T>{"The employer or school reads the short list and answers."}</T></p></div>
              </li>
              <li>
                <span className="an-track-dot">4</span>
                <div><b><T>{"You get the answer"}</T></b><p>{signedIn ? <T>{"We reply in your account Messages."}</T> : <T>{"We call or message you on the phone you gave."}</T>}</p></div>
              </li>
            </ol>

            <div className="an-acts">
              {signedIn
                ? <Link href="/portal/jobseeker" className="an-btn an-btn-main" onClick={() => exit(() => {})}><T>{"Go to my applications"}</T><Icon name="arrow" size={16} /></Link>
                : <Link href={`/track?ref=${encodeURIComponent(ref)}`} className="an-btn an-btn-main" onClick={() => exit(() => {})}><T>{"Track this request"}</T><Icon name="arrow" size={16} /></Link>}
              <button type="button" className="an-btn an-ghost" onClick={() => exit(onClose)}><T>{"Close"}</T></button>
            </div>
            {!signedIn && (
              <p className="an-note"><Icon name="shield" size={15} />
                <span><T>{"Want every step in one place?"}</T>{" "}<Link href="/join" className="underline"><T>{"Create a free account"}</T></Link></span>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
