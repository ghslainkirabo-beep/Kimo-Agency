"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadGsap } from "@/lib/gsap";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { sendEnquiry } from "@/lib/enquiry";
import { timeLeft } from "@/lib/jobs";
import { useJobs, type Job } from "@/lib/jobs";
import { useAccount, supa } from "@/lib/supabase";

/** The job facts the apply sheet shows at the top. */
export type ApplyJob = {
  title: string; employer: string; city?: string | null; countryCode?: string;
  salary?: string | null; deadline?: string | null;
  requirements?: string | null; kind?: string; region?: string;
};

const START_OPTS = ["Right away", "In 2 weeks", "In a month"] as const;
const CV_OPTS = ["Yes, I can send it", "I don't have it", "No, help me write one"] as const;
const SEND_STEPS = ["Saving your answers…", "Checking the job is still open…", "Sending it to KIMO staff…"] as const;
const STEP_META = [
  { key: "you", icon: "users", label: "You" },
  { key: "fit", icon: "work", label: "Fit" },
  { key: "review", icon: "check", label: "Review" },
] as const;

const onlyDigits = (v: string) => v.replace(/\D/g, "");

/** A compact, structured apply flow: You → Fit → Review → Sent. Pops in front with GSAP. */
export function ApplyNotice({ job, onClose, onApply, signedIn = false }: {
  job: ApplyJob; onClose: () => void; onApply?: (extra: { coverLetter?: string }) => void; signedIn?: boolean;
}) {
  const tx = useT();
  const user = useAccount();
  const cardRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  const paneRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  const [step, setStep] = useState(0); // 0 You · 1 Fit · 2 Review
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [why, setWhy] = useState("");
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");
  const [extraSkills, setExtraSkills] = useState("");
  const [education, setEducation] = useState<string>("");
  const [languages, setLanguages] = useState("");
  const [relocate, setRelocate] = useState<string>("");
  const [start, setStart] = useState<string>("");
  const [cv, setCv] = useState<string>("");
  const [cvFile, setCvFile] = useState("");
  const [cvUrl, setCvUrl] = useState("");
  const [hasCv, setHasCv] = useState(false);
  const [hasDiploma, setHasDiploma] = useState(false);
  const [hasCertificate, setHasCertificate] = useState(false);
  const [hasId, setHasId] = useState(false);
  const [docFiles, setDocFiles] = useState<Record<string, string>>({});
  const [docUrls, setDocUrls] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<"form" | "sending" | "done" | "error">("form");
  const [sendIdx, setSendIdx] = useState(0);
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const t = timeLeft(job.deadline ?? "", Date.now());

  // Upload a chosen file to Supabase Storage and return its public link.
  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `applications/${Date.now()}-${Math.random().toString(36).slice(2)}-${safe}`;
      const { error } = await supa().storage.from("application-files").upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (error) return null;
      const { data } = supa().storage.from("application-files").getPublicUrl(path);
      return data?.publicUrl ?? null;
    } catch {
      return null;
    }
  };

  // Similar jobs for the aside panel.
  const region = (job.region === "abroad" ? "abroad" : "rwanda") as "rwanda" | "abroad";
  const { jobs: allJobs } = useJobs(region);
  const similar = useMemo(() => {
    const cur = `${job.title}||${job.employer}||${job.city ?? ""}`;
    return (allJobs ?? [])
      .filter((j) => `${j.title}||${j.employer}||${j.city ?? ""}` !== cur)
      .filter((j) => +new Date(j.deadline) > Date.now())
      .slice(0, 5);
  }, [allJobs, job.title, job.employer, job.city]);

  // Signed-in people get the details saved in their account. Guests get the last form on this device.
  useEffect(() => {
    if (!signedIn) {
      try {
        const m = JSON.parse(localStorage.getItem("kimo-me") || "null") as { name?: string; phone?: string; email?: string } | null;
        if (m?.name) setName(m.name);
        if (m?.phone) setPhone(m.phone);
        if (m?.email) setEmail(m.email);
      } catch {}
      return;
    }
    if (!user?.id) return;
    if (user.email) setEmail(user.email);
    try {
      const c = JSON.parse(localStorage.getItem("kimo-profile-cache") || "null") as { id?: string; p?: { full_name?: string; phone?: string } } | null;
      if (c?.id === user.id && c.p) {
        if (c.p.full_name) setName(c.p.full_name);
        if (c.p.phone) setPhone(c.p.phone);
      }
      const d = JSON.parse(localStorage.getItem(`kimo-profile-docs-${user.id}`) || "[]") as { kind?: string; name?: string }[];
      if (Array.isArray(d)) {
        const kinds = d.map((x) => (x.kind || "").toLowerCase());
        if (kinds.some((k) => k === "cv")) { setCv("Yes, I can send it"); setHasCv(true); }
        if (kinds.some((k) => k === "diploma")) setHasDiploma(true);
        if (kinds.some((k) => k === "certificate")) setHasCertificate(true);
      }
    } catch {}
    // The account is the truth: use the name and phone saved in the profile.
    let live = true;
    supa().from("jobseeker_profiles").select("full_name,phone").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (!live || !data) return;
      if (data.full_name) setName(data.full_name);
      if (data.phone) setPhone(data.phone);
    });
    return () => { live = false; };
  }, [signedIn, user]);

  // Mount motion: front-popping card with prominent GSAP. Same calm look, richer motion.
  useEffect(() => {
    const card = cardRef.current, scrim = scrimRef.current, aside = asideRef.current;
    if (!card) return;
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ctx: { revert: () => void } | undefined;
    let dead = false;
    loadGsap().then(({ gsap }) => {
      if (dead || calm) return;
      ctx = gsap.context(() => {
        gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" });
        gsap.fromTo(card, { opacity: 0, y: 36, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.5)", clearProps: "opacity,transform" });
        gsap.fromTo(card.querySelectorAll("[data-step]"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.09, delay: 0.22, ease: "power2.out", clearProps: "opacity,transform" });
        if (aside) gsap.fromTo(aside, { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.6, delay: 0.3, ease: "power3.out", clearProps: "opacity,transform" });
        const seal = card.querySelector("[data-seal]");
        const glow = card.querySelector("[data-glow]");
        if (seal) gsap.to(seal, { rotate: 360, duration: 24, ease: "none", repeat: -1 });
        if (glow) gsap.fromTo(glow, { scale: 0.5, opacity: 0.9 }, { scale: 2.1, opacity: 0, duration: 2.6, ease: "power1.out", repeat: -1, repeatDelay: 0.4 });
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

  // Step transition: slide + fade the pane in on every step change.
  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) return;
    let dead = false;
    loadGsap().then(({ gsap }) => {
      if (dead) return;
      gsap.fromTo(pane, { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.3, ease: "power3.out", clearProps: "opacity,transform" });
      gsap.fromTo(pane.querySelectorAll("[data-field]"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, delay: 0.1, ease: "power2.out", clearProps: "opacity,transform" });
      const side = pane.querySelector(".an-fit-side");
      if (side) gsap.fromTo(side, { opacity: 0, x: 24, scale: 0.96 }, { opacity: 1, x: 0, scale: 1, duration: 0.5, delay: 0.18, ease: "back.out(1.4)", clearProps: "opacity,transform" });
      const tags = pane.querySelectorAll(".an-fit-tag");
      if (tags.length) gsap.fromTo(tags, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.3, stagger: 0.04, delay: 0.3, ease: "back.out(2)", clearProps: "opacity,transform" });
    });
    return () => { dead = true; };
  }, [step]);

  // Animate the success seal when the application is sent.
  useEffect(() => {
    if (phase !== "done") return;
    const card = cardRef.current;
    if (!card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) return;
    let dead = false;
    loadGsap().then(({ gsap }) => {
      if (dead) return;
      const seal = card.querySelector("[data-seal]");
      const glow = card.querySelector("[data-glow]");
      if (seal) gsap.to(seal, { rotate: 360, duration: 24, ease: "none", repeat: -1 });
      if (glow) gsap.fromTo(glow, { scale: 0.5, opacity: 0.9 }, { scale: 2.1, opacity: 0, duration: 2.6, ease: "power1.out", repeat: -1, repeatDelay: 0.4 });
    });
    return () => { dead = true; };
  }, [phase]);

  const exit = (after: () => void) => {
    const card = cardRef.current;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { after(); return; }
    loadGsap().then(({ gsap }) => {
      gsap.to(card, { opacity: 0, y: 18, scale: 0.97, duration: 0.24, ease: "power2.in" });
      if (scrimRef.current) gsap.to(scrimRef.current, { opacity: 0, duration: 0.24, onComplete: after });
      else after();
    });
  };

  const cvOk = cv === "No, help me write one" || cv === "I don't have it" || (cv === "Yes, I can send it" && cvFile !== "");
  const canNext = step === 0
    ? name.trim().length >= 2 && onlyDigits(phone).length >= 7
    : step === 1
      ? why.trim().length >= 2 && start !== "" && cv !== "" && cvOk
      : consent;

  const next = () => {
    if (!canNext) return;
    haptic("tick");
    setStep((s) => Math.min(s + 1, 2));
  };
  const back = () => { if (step > 0) { haptic("tap"); setStep((s) => s - 1); } };

  const shareUrl = typeof window !== "undefined" ? window.location.origin + "/jobs" : "https://kimotravelagency.com/jobs";
  const shareText = `Check this job: ${job.title} at ${job.employer} — KIMO Travel Agency`;
  const share = (platform: string) => {
    haptic("tap");
    const u = encodeURIComponent(shareUrl);
    const txt = encodeURIComponent(shareText);
    const links: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      x: `https://twitter.com/intent/tweet?text=${txt}&url=${u}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      whatsapp: `https://wa.me/?text=${txt}%20${u}`,
      telegram: `https://t.me/share/url?url=${u}&text=${txt}`,
    };
    if (platform === "copy") {
      navigator.clipboard?.writeText(`${shareText} ${shareUrl}`).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); });
      return;
    }
    window.open(links[platform], "_blank", "noopener,noreferrer,width=620,height=520");
  };

  const submit = async () => {
    if (!canNext || phase === "sending") return;
    haptic("tap");
    setPhase("sending");
    setSendIdx(0);
    const tick = window.setInterval(() => setSendIdx((i) => Math.min(i + 1, SEND_STEPS.length - 1)), 650);
    const started = Date.now();
    const docs = [hasCv && "CV", hasDiploma && "Diploma", hasCertificate && "Certificate", hasId && "ID/passport"].filter(Boolean).join(", ");
    const fileNames = Object.entries(docFiles).map(([k, v]) => `${k}: ${v}${docUrls[k] ? ` (${docUrls[k]})` : ""}`).join("; ");
    const note = [
      `Name: ${name.trim()}. Phone: ${phone.trim()}. Email: ${email.trim() || "—"}.`,
      `Start: ${start}. CV: ${cv}${cvFile ? ` (${cvFile}${cvUrl ? ` — ${cvUrl}` : ""})` : ""}.`,
      docs ? `Documents: ${docs}.` : "",
      fileNames ? `Attached files: ${fileNames}.` : "",
      skills.trim() ? `Skills: ${skills.trim()}.` : "",
      experience.trim() ? `Experience: ${experience.trim()}.` : "",
      extraSkills.trim() ? `Additional skills: ${extraSkills.trim()}.` : "",
      education ? `Education: ${education}.` : "",
      languages.trim() ? `Languages: ${languages.trim()}.` : "",
      relocate ? `Can relocate/travel: ${relocate}.` : "",
      why.trim() ? `Why fits: ${why.trim()}` : "",
    ].filter(Boolean).join(" ");

    if (signedIn) {
      onApply?.({ coverLetter: note });
      await new Promise((r) => setTimeout(r, Math.max(0, 900 - (Date.now() - started))));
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
      details: { job: job.title, employer: job.employer, start, cv, cvFile, cvUrl, docs, files: JSON.stringify(docFiles), fileUrls: JSON.stringify(docUrls) },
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

  return (
    <div className="an-wrap" role="dialog" aria-modal="true" aria-label={tx("Apply for this job")}>
      <button ref={scrimRef} type="button" className="an-scrim" aria-label={tx("Close")} onClick={() => exit(onClose)} />
      <div ref={cardRef} className="an-card an-wide an-pro">
        <button type="button" className="an-x" aria-label={tx("Close")} onClick={() => exit(onClose)}><Icon name="x" size={16} /></button>

        <div className="an-layout">
          {/* ── Main column: the apply form ── */}
          <div className="an-main">
            {/* Job header */}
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
                {/* Step indicator */}
                <ol className="an-prog" data-step aria-label={tx("Apply steps")}>
                  {STEP_META.map((s, i) => (
                    <li key={s.key} data-on={i <= step || undefined} data-now={i === step || undefined}>
                      <span className="an-prog-dot">
                        {i < step ? <Icon name="check" size={12} strokeWidth={3} /> : <Icon name={s.icon} size={12} />}
                      </span>
                      <span className="an-prog-l"><T>{s.label}</T></span>
                    </li>
                  ))}
                </ol>
                <p className="an-count" data-step><T vars={{ n: step + 1 }}>{"Step {n} of 3"}</T></p>

                <div ref={paneRef} key={step} className="an-pane an-pane-pro">
                  {step === 0 && (
                    <section className="an-section" data-field>
                      <header className="an-section-h">
                        <span className="an-section-ic"><Icon name="users" size={15} /></span>
                        <div>
                          <h3 className="an-section-t"><T>{"Your details"}</T></h3>
                          <p className="an-section-sub"><T>{"How KIMO reaches you about this job."}</T></p>
                        </div>
                      </header>
                      <label className="an-field" data-field>
                        <span className="an-label"><Icon name="users" size={12} /><T>{"Full name"}</T></span>
                        <input className="an-in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={tx("Your name")} />
                      </label>
                      <label className="an-field" data-field>
                        <span className="an-label"><Icon name="phone" size={12} /><T>{"Phone or WhatsApp"}</T></span>
                        <input className="an-in" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" placeholder="+250 7__ ___ ___" />
                      </label>
                      <label className="an-field" data-field>
                        <span className="an-label"><Icon name="mail" size={12} /><T>{"Email (optional)"}</T></span>
                        <input className="an-in" value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="name@email.com" />
                      </label>
                      {signedIn && (
                        <p className="an-hint" data-field><Icon name="check" size={13} /><T>{"This application is saved in your KIMO account."}</T></p>
                      )}
                    </section>
                  )}

                  {step === 1 && (
                    <section className="an-section" data-field>
                      <header className="an-section-h">
                        <span className="an-section-ic"><Icon name="work" size={15} /></span>
                        <div>
                          <h3 className="an-section-t"><T>{"Your fit"}</T></h3>
                          <p className="an-section-sub"><T>{"Two short questions. The employer reads them with your CV."}</T></p>
                        </div>
                      </header>

                      {job.requirements && (
                        <div className="an-reqbox" data-field>
                          <p className="an-label"><T>{"What this job asks for"}</T></p>
                          <p className="an-reqtext">{job.requirements}</p>
                        </div>
                      )}

                      <div className="an-fit-grid" data-field>
                        <div className="an-fit-main">
                          <label className="an-field" data-field>
                            <span className="an-label"><Icon name="work" size={12} /><T>{"Why are you a good fit for this job?"}</T></span>
                            <textarea className="an-in an-area" rows={5} value={why} onChange={(e) => setWhy(e.target.value)} placeholder={tx("Your experience, skills or what you can do")} />
                          </label>
                        </div>
                        <aside className="an-fit-side" data-field>
                          <p className="an-fit-side-h"><T>{"Your profile"}</T></p>
                          <div className="an-fit-group" data-field>
                            <span className="an-label"><Icon name="work" size={12} /><T>{"Skills"}</T></span>
                            <input className="an-in" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder={tx("e.g. customer service, driving, cooking")} />
                            <div className="an-fit-tags">{skills.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (<span key={s} className="an-fit-tag">{s}</span>))}</div>
                          </div>
                          <div className="an-fit-group" data-field>
                            <span className="an-label"><Icon name="doc" size={12} /><T>{"Experience"}</T></span>
                            <input className="an-in" value={experience} onChange={(e) => setExperience(e.target.value)} placeholder={tx("e.g. 2 years in sales, hotel reception")} />
                            <div className="an-fit-tags">{experience.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (<span key={s} className="an-fit-tag an-fit-tag-exp">{s}</span>))}</div>
                          </div>
                          <div className="an-fit-group" data-field>
                            <span className="an-label"><Icon name="check" size={12} /><T>{"Additional skills"}</T></span>
                            <input className="an-in" value={extraSkills} onChange={(e) => setExtraSkills(e.target.value)} placeholder={tx("Languages, tools, licences")} />
                            <div className="an-fit-tags">{extraSkills.split(",").map((s) => s.trim()).filter(Boolean).map((s) => (<span key={s} className="an-fit-tag an-fit-tag-add">{s}</span>))}</div>
                          </div>
                          <p className="an-fit-hint"><Icon name="shield" size={12} /><T>{"Separate items with a comma. They are sent with your application."}</T></p>
                        </aside>
                      </div>

                      <div className="an-field" data-field>
                        <span className="an-label"><T>{"When can you start?"}</T></span>
                        <div className="an-chips" role="radiogroup" aria-label={tx("When can you start?")}>
                          {START_OPTS.map((o) => (
                            <button key={o} type="button" role="radio" aria-checked={start === o} className="an-chip" data-on={start === o || undefined} onClick={() => { haptic("tick"); setStart(o); }}>
                              <T>{o}</T>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="an-field" data-field>
                        <span className="an-label"><T>{"Do you have a CV?"}</T></span>
                        <div className="an-chips" role="radiogroup" aria-label={tx("Do you have a CV?")}>
                          {CV_OPTS.map((o) => (
                            <button key={o} type="button" role="radio" aria-checked={cv === o} className="an-chip" data-on={cv === o || undefined} onClick={() => { haptic("tick"); setCv(o); if (o !== "Yes, I can send it") setCvFile(""); }}>
                              <T>{o}</T>
                            </button>
                          ))}
                        </div>
                      </div>

                      {cv === "Yes, I can send it" && (
                        <div className="an-field an-upload" data-field>
                          <span className="an-label"><T>{"Attach your CV (required)"}</T></span>
                          <input type="file" accept=".pdf,.doc,.docx" className="an-file" onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) { setCvFile(f.name); setHasCv(true); haptic("tick"); const u = await uploadFile(f); if (u) setCvUrl(u); }
                          }} />
                          {cvFile && <p className="an-hint"><Icon name="check" size={13} />{cvFile}{cvUrl ? " · uploaded" : " · uploading…"}</p>}
                          {cvUrl && <p className="an-hint"><a href={cvUrl} target="_blank" rel="noopener" className="underline">{tx("Open the file")}</a></p>}
                          {!cvFile && <p className="an-hint"><Icon name="shield" size={13} /><T>{"PDF or Word. Max a few MB."}</T></p>}
                        </div>
                      )}

                      {cv === "I don't have it" && (
                        <div className="an-help" data-field>
                          <p className="an-help-h"><T>{"No CV? That's fine."}</T></p>
                          <p className="an-help-p"><T>{"You can still apply. KIMO keeps your details and helps you prepare a CV later if the employer asks for one."}</T></p>
                        </div>
                      )}

                      {cv === "No, help me write one" && (
                        <div className="an-help" data-field>
                          <p className="an-help-h"><T>{"No CV? KIMO helps you build one."}</T></p>
                          <p className="an-help-p"><T>{"Tell us your work, studies and skills. We draft a simple CV and send it back to you. You can still apply now; we add the CV before the employer sees it."}</T></p>
                          <a className="an-help-link" href="/portal/jobseeker#profile" onClick={() => haptic("tap")}><Icon name="doc" size={14} /><T>{"Open my profile to add a CV"}</T></a>
                        </div>
                      )}

                      {/* Documents the posting may need. Prefilled from the account profile when available. */}
                      <div className="an-field" data-field>
                        <span className="an-label"><T>{"Documents you can send (optional)"}</T></span>
                        <div className="an-docs">
                          {[
                            { key: "cv", label: "CV / resume", on: hasCv, set: setHasCv },
                            { key: "diploma", label: "Diploma", on: hasDiploma, set: setHasDiploma },
                            { key: "certificate", label: "Certificate", on: hasCertificate, set: setHasCertificate },
                            { key: "id", label: "ID or passport", on: hasId, set: setHasId },
                          ].map((d) => (
                            <div key={d.key} className="an-doc-wrap" data-field>
                              <button type="button" className="an-doc" data-on={d.on || undefined} onClick={() => { haptic("tick"); d.set(!d.on); }}>
                                <span className="an-doc-check">{d.on ? <Icon name="check" size={12} strokeWidth={3} /> : null}</span>
                                <T>{d.label}</T>
                                {signedIn && d.on && <span className="an-doc-tag"><T>{"in your profile"}</T></span>}
                              </button>
                              {d.on && (
                                <input type="file" className="an-file an-file-sm" onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  if (f) { setDocFiles((prev) => ({ ...prev, [d.key]: f.name })); haptic("tick"); const u = await uploadFile(f); if (u) setDocUrls((prev) => ({ ...prev, [d.key]: u })); }
                                }} />
                              )}
                              {d.on && docFiles[d.key] && <p className="an-file-name">{docFiles[d.key]}{docUrls[d.key] ? " · uploaded" : ""}</p>}
                              {d.on && docUrls[d.key] && <p className="an-file-name"><a href={docUrls[d.key]} target="_blank" rel="noopener" className="underline">{tx("Open the file")}</a></p>}
                            </div>
                          ))}
                        </div>
                        <p className="an-hint"><Icon name="shield" size={13} /><T>{"Tick the ones you have. Missing ones are fine — KIMO helps you prepare them."}</T></p>
                      </div>

                      {/* More about you: compact, optional details that help the employer decide. */}
                      <div className="an-field" data-field>
                        <span className="an-label"><Icon name="doc" size={12} /><T>{"Education level"}</T></span>
                        <div className="an-chips" role="radiogroup" aria-label={tx("Education level")}>
                          {["Primary", "Secondary", "Vocational", "Bachelor", "Master", "Other"].map((o) => (
                            <button key={o} type="button" role="radio" aria-checked={education === o} className="an-chip" data-on={education === o || undefined} onClick={() => { haptic("tick"); setEducation(o); }}>
                              <T>{o}</T>
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="an-field" data-field>
                        <span className="an-label"><Icon name="users" size={12} /><T>{"Languages you speak"}</T></span>
                        <input className="an-in" value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder={tx("e.g. Kinyarwanda, English, French")} />
                      </label>

                      <div className="an-field" data-field>
                        <span className="an-label"><Icon name="arrow" size={12} /><T>{"Can you relocate or travel for this job?"}</T></span>
                        <div className="an-chips" role="radiogroup" aria-label={tx("Can you relocate or travel for this job?")}>
                          {["Yes", "No", "Maybe"].map((o) => (
                            <button key={o} type="button" role="radio" aria-checked={relocate === o} className="an-chip" data-on={relocate === o || undefined} onClick={() => { haptic("tick"); setRelocate(o); }}>
                              <T>{o}</T>
                            </button>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}

                  {step === 2 && (
                    <section className="an-section" data-field>
                      <header className="an-section-h">
                        <span className="an-section-ic"><Icon name="check" size={15} /></span>
                        <div>
                          <h3 className="an-section-t"><T>{"Review & send"}</T></h3>
                          <p className="an-section-sub"><T>{"Check your answers, then send."}</T></p>
                        </div>
                      </header>
                      <dl className="an-review">
                        <div><dt><T>{"Job"}</T></dt><dd>{job.title} · {job.employer}</dd></div>
                        {!signedIn && <div><dt><T>{"Name"}</T></dt><dd>{name}</dd></div>}
                        {!signedIn && <div><dt><T>{"Phone"}</T></dt><dd>{phone}{email ? ` · ${email}` : ""}</dd></div>}
                        <div><dt><T>{"Start"}</T></dt><dd>{start}</dd></div>
                        <div><dt><T>{"CV"}</T></dt><dd>{cv}{cvFile ? ` — ${cvFile}` : ""}</dd></div>
                        <div><dt><T>{"Documents"}</T></dt><dd>{[hasCv && "CV", hasDiploma && "Diploma", hasCertificate && "Certificate", hasId && "ID/passport"].filter(Boolean).join(", ") || "—"}</dd></div>
                        {Object.keys(docFiles).length > 0 && <div><dt><T>{"Files"}</T></dt><dd>{Object.values(docFiles).join(", ")}</dd></div>}
                        <div><dt><T>{"Why fits"}</T></dt><dd>{why.trim()}</dd></div>
                        {skills.trim() && <div><dt><T>{"Skills"}</T></dt><dd>{skills.trim()}</dd></div>}
                        {experience.trim() && <div><dt><T>{"Experience"}</T></dt><dd>{experience.trim()}</dd></div>}
                        {extraSkills.trim() && <div><dt><T>{"Additional skills"}</T></dt><dd>{extraSkills.trim()}</dd></div>}
                        {education && <div><dt><T>{"Education"}</T></dt><dd>{education}</dd></div>}
                        {languages.trim() && <div><dt><T>{"Languages"}</T></dt><dd>{languages.trim()}</dd></div>}
                        {relocate && <div><dt><T>{"Relocate/travel"}</T></dt><dd>{relocate}</dd></div>}
                      </dl>
                      <label className="an-checkline" data-field>
                        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                        <span><T>{"KIMO Travel Agency may keep my details to contact me about this job, as in the"}</T>{" "}<Link href="/privacy" className="underline"><T>{"privacy notice"}</T></Link>.</span>
                      </label>
                      <p className="an-note" data-field><Icon name="shield" size={15} /><T>{"You pay nothing to apply. KIMO never asks for money to reserve a job."}</T></p>
                    </section>
                  )}
                </div>

                <div className="an-acts" data-step>
                  {step > 0
                    ? <button type="button" className="an-btn an-ghost" onClick={back}><T>{"Back"}</T></button>
                    : <button type="button" className="an-btn an-ghost" onClick={() => exit(onClose)}><T>{"Cancel"}</T></button>}
                  {step < 2
                    ? <button ref={btnRef} type="button" className="an-btn an-btn-main an-btn-shine" disabled={!canNext} onClick={next}><T>{"Continue"}</T><Icon name="arrow" size={16} /></button>
                    : <button ref={btnRef} type="button" className="an-btn an-btn-main an-btn-shine" disabled={!canNext} onClick={submit}><T>{"Send my application"}</T><Icon name="arrow" size={16} /></button>}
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
                    ? <a href="/portal/jobseeker#applications" className="an-btn an-btn-main" onClick={(e) => { e.preventDefault(); window.location.hash = "applications"; exit(onClose); }}><T>{"Go to my applications"}</T><Icon name="arrow" size={16} /></a>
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

          {/* ── Aside column: share + similar jobs (compact) ── */}
          <aside ref={asideRef} className="an-aside">
            <div className="an-share">
              <p className="an-aside-h"><T>{"Share this job"}</T></p>
              <p className="an-aside-sub"><T>{"Send it to a friend who may fit."}</T></p>
              <div className="an-share-row">
                <button type="button" className="an-share-btn an-share-fb" onClick={() => share("facebook")} aria-label={tx("Share on Facebook")}><span>f</span></button>
                <button type="button" className="an-share-btn an-share-x" onClick={() => share("x")} aria-label={tx("Share on X")}><span>𝕏</span></button>
                <button type="button" className="an-share-btn an-share-li" onClick={() => share("linkedin")} aria-label={tx("Share on LinkedIn")}><span>in</span></button>
                <button type="button" className="an-share-btn an-share-wa" onClick={() => share("whatsapp")} aria-label={tx("Share on WhatsApp")}><Icon name="chat" size={14} /></button>
                <button type="button" className="an-share-btn an-share-tg" onClick={() => share("telegram")} aria-label={tx("Share on Telegram")}><span>tg</span></button>
                <button type="button" className="an-share-btn an-share-cp" onClick={() => share("copy")} aria-label={tx("Copy link")}>{copied ? <Icon name="check" size={14} /> : <Icon name="share" size={14} />}</button>
              </div>
            </div>

            <div className="an-similar">
              <p className="an-aside-h"><T>{"Similar jobs"}</T></p>
              {similar.length === 0 ? (
                <p className="an-aside-sub"><T>{"No other open jobs right now."}</T></p>
              ) : (
                <ul className="an-sim-list">
                  {similar.map((j) => (
                    <li key={j.id} className="an-sim-item">
                      <div className="an-sim-top">
                        <b>{j.title}</b>
                        <span>{j.salary_label || <T>{"Salary on request"}</T>}</span>
                      </div>
                      <p>{j.employer}{j.city ? ` · ${j.city}` : ""}</p>
                      <p className="an-sim-time"><Icon name="clock" size={11} />{timeLeft(j.deadline, Date.now()).text}</p>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/jobs" className="an-sim-more" onClick={() => exit(() => {})}><T>{"See all jobs"}</T><Icon name="arrow" size={13} /></Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
