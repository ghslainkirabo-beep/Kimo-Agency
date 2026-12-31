"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadGsap } from "@/lib/gsap";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { sendEnquiry } from "@/lib/enquiry";
import { timeLeft, useJobs } from "@/lib/jobs";
import { parseJobDetails } from "@/lib/jobDetails";
import { evaluateProfile, profileReadyForApply, fullNameOk, phoneOk, urlOk } from "@/lib/profileRules";
import { useAccount, supa } from "@/lib/supabase";
import { company } from "@/content/site";

/** The job facts the apply sheet shows at the top. */
export type ApplyJob = {
  title: string; employer: string; city?: string | null; countryCode?: string;
  salary?: string | null; deadline?: string | null; summary?: string | null;
  requirements?: string | null; kind?: string; region?: string; category?: string | null;
};

const START_OPTS = ["Right away", "In 2 weeks", "In a month"] as const;
const SEND_STEPS = ["Saving your answers…", "Checking the job is still open…", "Sending it to KIMO staff…"] as const;
const STEP_LABELS = ["Profile", "Documents", "Review", "Submitted"] as const;
const maskPhone = (v: string) => {
  const s = v.trim();
  if (s.length <= 6) return s;
  return `${s.slice(0, 6)}••• •••`;
};
/** The profile document kind a listing document can use, or null when it must be uploaded. */
const kindForDoc = (name: string): string | null => {
  if (/cv|resume|résumé/i.test(name)) return "CV";
  if (/cert/i.test(name)) return "Certificate";
  if (/dipl|degree|licen/i.test(name)) return "Diploma";
  return null;
};
const docIcon = (name: string) => /cv|resume|résumé/i.test(name) ? "doc" : /photo|passport|id|work/i.test(name) ? "users" : /cert|diploma|degree|licen/i.test(name) ? "shield" : "doc";

type Attached = { name: string; url?: string; from: "profile" | "upload" };
type SavedDoc = { id?: string; kind?: string; name?: string; url?: string };

/** The apply sheet: Profile → Documents → Review → Submitted, or the eligibility hold. Pops in front with GSAP. */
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
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  const [step, setStep] = useState(0); // 0 Profile · 1 Documents · 2 Review
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [profileExp, setProfileExp] = useState("");
  const [profileScore, setProfileScore] = useState(0);
  const [profileCanApply, setProfileCanApply] = useState(false);
  const [profileMissing, setProfileMissing] = useState<string[]>([]);
  const [profileCv, setProfileCv] = useState(false);
  const [profileGender, setProfileGender] = useState("");
  const [profileEducation, setProfileEducation] = useState("");
  const [start, setStart] = useState<string>("");
  const [attached, setAttached] = useState<Record<string, Attached>>({});
  const [savedDocs, setSavedDocs] = useState<SavedDoc[]>([]);
  const [docPick, setDocPick] = useState("");
  const [docErr, setDocErr] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<"form" | "sending" | "done" | "error">("form");
  const [sendIdx, setSendIdx] = useState(0);
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [now, setNow] = useState(0);

useEffect(() => {
  setNow(Date.now());

  const interval = window.setInterval(() => {
    setNow(Date.now());
  }, 60_000);

  return () => window.clearInterval(interval);
}, []);
 const t = timeLeft(job.deadline ?? "", now);
  const info = useMemo(() => parseJobDetails(job.requirements), [job.requirements]);

  // A gender requirement holds the listing: KIMO checks it before taking applications.
  const held = info.gender !== "everyone";
  const genderRule = info.gender === "female" ? "Female only" : "Male only";

  // Gender mismatch: the job is for a specific gender and the signed-in user's profile says otherwise.
  const genderMismatch = signedIn && !!profileGender && info.gender !== "everyone" &&
    ((info.gender === "female" && profileGender !== "female") ||
     (info.gender === "male" && profileGender !== "male"));
  const genderMismatchMsg = info.gender === "female"
    ? tx("This job is for female applicants only. Your profile says you are male, so you cannot apply.")
    : tx("This job is for male applicants only. Your profile says you are female, so you cannot apply.");

  // Education/qualification mismatch: the job asks for a diploma or degree the profile does not have.
  const eduLevel = (s: string) => /doctor|phd/i.test(s) ? 5 : /master/i.test(s) ? 4 : /bachelor/i.test(s) ? 3 : /diploma|a1/i.test(s) ? 2 : /secondary|high school/i.test(s) ? 1 : 0;
  const jobQualText = (info.qualifications || []).join(" ").toLowerCase();
  const requiresDiploma = /diploma/i.test(jobQualText);
  const requiresBachelor = /bachelor|degree/i.test(jobQualText);
  const userEduLevel = eduLevel(profileEducation);
  const eduMismatch = signedIn && profileEducation && (
    (requiresBachelor && userEduLevel < 3) ||
    (requiresDiploma && !requiresBachelor && userEduLevel < 2)
  );
  const eduMismatchMsg = requiresBachelor
    ? tx("This job requires a Bachelor's degree. Your profile shows a lower education level, so you cannot apply.")
    : tx("This job requires a diploma. Your profile does not show one, so you cannot apply.");
  // A CV is always required to apply. The job can ask for more documents.
  const requiredDocs = useMemo(() => Array.from(new Set(["CV", ...info.mandatory])), [info.mandatory]);
  const requestedDocs = useMemo(() => {
    const list = Array.from(new Set([...info.documents, ...info.mandatory]));
    return list.length ? list : ["CV"];
  }, [info.documents, info.mandatory]);
  const requestedKey = requestedDocs.join("|");

  // Saved profile documents fill the matching document slots.
  useEffect(() => {
    if (!savedDocs.length) return;
    setAttached((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const d of requestedDocs) {
        if (next[d]) continue;
        const kind = kindForDoc(d);
        if (!kind) continue;
        const m = savedDocs.find((s) => (s.kind || "").toLowerCase() === kind.toLowerCase() && (s.name || s.kind) && urlOk(s.url));
        if (m) {
          next[d] = { name: (m.name || "").trim() || `${m.kind} (KIMO profile)`, from: "profile" };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedDocs, requestedKey]);

  // Upload a chosen file to Supabase Storage and return its public link.
  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `applications/${Date.now()}-${Math.random().toString(36).slice(2)}-${safe}`;
      const { error: upErr } = await supa().storage.from("application-files").upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (upErr) return null;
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
.filter((j) => now > 0 && +new Date(j.deadline) > now)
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
      const c = JSON.parse(localStorage.getItem("kimo-profile-cache") || "null") as { id?: string; p?: { full_name?: string; phone?: string; experience?: string } } | null;
      if (c?.id === user.id && c.p) {
        if (c.p.full_name) setName(c.p.full_name);
        if (c.p.phone) setPhone(c.p.phone);
        if (c.p.experience) setProfileExp(c.p.experience);
        if ((c.p as { gender?: string }).gender) setProfileGender(String((c.p as { gender?: string }).gender));
        if ((c.p as { education?: string }).education) setProfileEducation(String((c.p as { education?: string }).education));
      }
      const d = JSON.parse(localStorage.getItem(`kimo-profile-docs-${user.id}`) || "[]") as SavedDoc[];
      if (Array.isArray(d)) setSavedDocs(d);
    } catch {}
    // The account is the truth: use the name, phone and experience saved in the profile.
    let live = true;
    supa().from("jobseeker_profiles").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (!live || !data) return;
      if (data.full_name) setName(data.full_name);
      if (data.phone) setPhone(data.phone);
      if (data.experience) setProfileExp(data.experience);
      if (data.gender) setProfileGender(String(data.gender));
      if (data.education) setProfileEducation(String(data.education));
      const accountDocs = (data as { details?: { docs?: SavedDoc[] } }).details?.docs;
      if (Array.isArray(accountDocs)) setSavedDocs(accountDocs.filter((d) => urlOk(d.url)));
      const chk = evaluateProfile(data as Record<string, unknown>);
      setProfileScore(chk.score);
      setProfileCv(chk.cv);
      setProfileMissing(chk.missing.map((i) => i.label));
      setProfileCanApply(profileReadyForApply(data as Record<string, unknown>));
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

  // Step transition: jump to the top, then slide + fade the pane in on every step change.
  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    cardRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) return;
    let dead = false;
    loadGsap().then(({ gsap }) => {
      if (dead) return;
      gsap.fromTo(pane, { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.3, ease: "power3.out", clearProps: "opacity,transform" });
      gsap.fromTo(pane.querySelectorAll("[data-field]"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, delay: 0.1, ease: "power2.out", clearProps: "opacity,transform" });
    });
    return () => { dead = true; };
  }, [step, phase]);

  const exit = (after: () => void) => {
    const card = cardRef.current;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { after(); return; }
    loadGsap().then(({ gsap }) => {
      gsap.to(card, { opacity: 0, y: 18, scale: 0.97, duration: 0.24, ease: "power2.in" });
      if (scrimRef.current) gsap.to(scrimRef.current, { opacity: 0, duration: 0.24, onComplete: after });
      else after();
    });
  };

  const nameOk = fullNameOk(name);
  const phoneDigitsOk = phoneOk(phone);
  const emailOk = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const profileReady = nameOk && phoneDigitsOk && emailOk;
  const activeDoc = docPick && !attached[docPick]
    ? docPick
    : (requestedDocs.find((d) => requiredDocs.includes(d) && !attached[d]) ?? requestedDocs.find((d) => !attached[d]) ?? "");
  const readyCount = requestedDocs.filter((d) => !!attached[d]).length;
  const attachedList = requestedDocs.filter((d) => attached[d]).map((d) => ({ doc: d, ...attached[d] }));
  const requiredLeft = requiredDocs.filter((d) => !attached[d]);
  const profileOk = !signedIn || profileCanApply;
  const canNext = step === 0 ? profileReady && profileOk : step === 1 ? requiredLeft.length === 0 : consent;

  const next = () => {
    if (!canNext) return;
    haptic("tick");
    setStep((s) => Math.min(s + 1, 2));
  };
  const back = () => { if (step > 0) { haptic("tap"); setStep((s) => s - 1); } };

  const attachFile = async (docName: string, file: File) => {
    if (!docName) return;
    if (file.size > 10 * 1024 * 1024) { setDocErr(tx("This file is larger than 10 MB.")); haptic("error"); return; }
    if (!(file.type.startsWith("image/") || file.type === "application/pdf") && !/\.(jpe?g|png|gif|webp|bmp|svg|pdf)$/i.test(file.name)) {
      setDocErr(tx("Choose an image or a PDF file.")); haptic("error"); return;
    }
    setDocErr("");
    setAttached((prev) => ({ ...prev, [docName]: { name: file.name, from: "upload" } }));
    setDocPick("");
    haptic("tick");
    const u = await uploadFile(file);
    if (u) setAttached((prev) => (prev[docName] ? { ...prev, [docName]: { ...prev[docName], url: u } } : prev));
    else setDocErr(tx("The file is added, but the upload did not finish. Check your connection."));
  };

  const docHint = (d: string) => {
    if (/cv|resume|résumé/i.test(d)) return tx("Your latest CV or résumé.");
    if (/photo|work sample|portfolio/i.test(d)) return tx("Show examples of your work.");
    if (/passport|id\b|identity/i.test(d)) return tx("A clear photo page of your ID or passport.");
    if (/cert|diploma|degree|licen/i.test(d)) return tx("A clear copy of your certificate.");
    return tx("Upload a clear copy of this document.");
  };

  const metRows: { title: string; sub: string; ok: boolean }[] = [];
  if (info.experience) {
    metRows.push({
      title: `${tx("Experience")}: ${info.experience}`,
      sub: profileExp ? `${tx("Your profile")}: ${profileExp}.` : tx("Add your experience in your KIMO profile."),
      ok: !!profileExp,
    });
  }
  requiredDocs.forEach((d) => {
    metRows.push({ title: d, sub: attached[d] ? tx("Saved in your profile.") : tx("You can add it in the next step."), ok: !!attached[d] });
  });
  if (!metRows.length) {
    metRows.push({ title: signedIn ? tx("Your KIMO profile is ready") : tx("Your details are ready"), sub: tx("KIMO staff will check your application against this listing."), ok: profileReady });
  }

  const place = Array.from(new Set([job.city, info.sector, info.district].filter(Boolean))).join(", ");
  const jobSub = Array.from(new Set([info.workplace || job.category, job.city].filter(Boolean))).join(", ");
  const locationLine = Array.from(new Set([place, region === "abroad" ? job.countryCode?.toUpperCase() : null].filter(Boolean))).join(", ");

  const sections = [
    { label: "Responsibilities", items: info.responsibilities },
    { label: "Requirements", items: info.requirements },
    { label: "Skills", items: info.skills },
    { label: "Qualifications", items: info.qualifications },
    { label: "Requested tips", items: info.tips },
  ].filter((s) => s.items.length > 0);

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

  const waLink = company.whatsapp
    ? `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(`Hello KIMO, I want to request a review of the gender requirement for this job: ${job.title}${job.city ? `, ${job.city}` : ""}.`)}`
    : null;

  const submit = async () => {
    if (!canNext || phase === "sending") return;
    haptic("tap");
    setPhase("sending");
    setSendIdx(0);
    const tick = window.setInterval(() => setSendIdx((i) => Math.min(i + 1, SEND_STEPS.length - 1)), 650);
   
    const docs = attachedList.map((a) => a.doc).join(", ");
    const fileNames = attachedList.map((a) => `${a.doc}: ${a.name}${a.from === "profile" ? " (from KIMO profile)" : ""}${a.url ? ` (${a.url})` : ""}`).join("; ");
    const note = [
      `Name: ${name.trim()}. Phone: ${phone.trim()}. Email: ${email.trim() || "—"}.`,
      `Start: ${start || "Right away"}.`,
      profileExp.trim() ? `Experience: ${profileExp.trim()}.` : "",
      docs ? `Documents: ${docs}.` : "",
      fileNames ? `Attached files: ${fileNames}.` : "",
    ].filter(Boolean).join(" ");

    if (signedIn) {
      onApply?.({ coverLetter: note });
     await new Promise((r) => setTimeout(r, 900));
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
      details: {
        job: job.title, employer: job.employer, start, docs,
        files: JSON.stringify(Object.fromEntries(attachedList.map((a) => [a.doc, a.name]))),
        fileUrls: JSON.stringify(Object.fromEntries(attachedList.filter((a) => a.url).map((a) => [a.doc, a.url]))),
      },
      consent,
    });
   await new Promise((r2) => setTimeout(r2, 1500));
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

  const restricted = genderMismatch || eduMismatch;
  const cur = (held || restricted) ? -1 : phase === "done" || phase === "sending" ? 3 : step;
  const eyebrow = held ? "Eligibility / Review" : ["01 / Profile", "02 / Documents", "03 / Review", "04 / Confirmation"][cur];
  const heading = held
    ? tx("Applications are on hold")
    : phase === "done"
      ? tx("Application submitted")
      : step === 0 ? tx("Apply for this job") : step === 1 ? tx("Add your documents") : tx("Review your application");
  const subtitle = held
    ? tx("KIMO is reviewing a requirement for this listing before accepting applications.")
    : phase === "done"
      ? tx("Your application was sent to KIMO for this role.")
      : step === 0
        ? signedIn && profileReady ? tx("Your saved profile is ready to use. No need to enter your details again.") : tx("Enter your details to apply for this job. They are saved for next time.")
        : step === 1
          ? tx("Use documents from your profile or upload what this role still needs.")
          : tx("Check what will be shared before you send your application.");
  const footHint = step === 0
    ? tx("Nothing is sent yet")
    : step === 1
      ? (requiredLeft.length === 0 ? tx("You can review the next step") : tx("Add the required documents to continue"))
      : tx("Sent only when you submit");

  return (
    <div className="an-wrap" role="dialog" aria-modal="true" aria-label={tx("Apply for this job")}>
      <button ref={scrimRef} type="button" className="an-scrim" aria-label={tx("Close")} onClick={() => exit(onClose)} />
      <div ref={cardRef} className="an-card an-wide an-pro an-v5">
        <button type="button" className="an-x" aria-label={tx("Close")} onClick={() => exit(onClose)}><Icon name="x" size={16} /></button>

        {/* ── Step head ── */}
        <div className="an-v5-top" data-step>
          <p className="an-v5-eyebrow"><T>{eyebrow}</T></p>
          <h2 className="an-v5-h">{heading}</h2>
          <p className="an-v5-sub">{subtitle}</p>
          <ol className="an-v5prog" aria-label={tx("Apply steps")}>
            {STEP_LABELS.map((label, i) => (
              <li key={label} data-done={i < cur || undefined} data-now={i === cur || undefined}>
                {i > 0 && <span className="an-v5chev" aria-hidden>›</span>}
                <span className="an-v5-step">
                  {i < cur ? <Icon name="check" size={11} strokeWidth={3} /> : <span className="an-v5-stepn">{i + 1}</span>}
                  <T>{label}</T>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="an-v5-mid">
          <div className="an-layout an-v5-layout">
            {/* ── Main column ── */}
            <div className="an-main">
              <div ref={paneRef} key={`${step}-${phase}`} className="an-v5-pane">
                {(genderMismatch || eduMismatch) ? (
                  <section className="an-v5card an-v5-hold" data-field>
                    <span className="an-v5-tile an-v5-tile-warn"><Icon name="shield" size={20} /></span>
                    <h3 className="an-v5-h2"><T>{"You cannot apply to this job"}</T></h3>
                    <p className="an-v5-p">{genderMismatch ? genderMismatchMsg : eduMismatchMsg}</p>
                    <div className="an-v5-warn">
                      <Icon name="clock" size={16} />
                      <div>
                        <b><T>{"Application blocked"}</T></b>
                        <span><T>{"Update your KIMO profile to match this listing, or explore other open jobs."}</T></span>
                      </div>
                    </div>
                    <div className="an-v5-holddo">
                      <b><T>{"What you can do"}</T></b>
                      <p><T>{"Complete or update your profile, then try again."}</T></p>
                    </div>
                    <div className="an-v5-acts" style={{ marginTop: ".75rem" }}>
                      <Link href="/portal/jobseeker#profile" className="an-v5btn an-v5btn-p"><T>{"Complete my profile"}</T><Icon name="arrow" size={13} /></Link>
                      <button type="button" className="an-v5btn an-ghost" onClick={() => exit(onClose)}><T>{"Back to jobs"}</T></button>
                    </div>
                  </section>
                ) : held ? (
                  <section className="an-v5card an-v5-hold" data-field>
                    <span className="an-v5-tile an-v5-tile-warn"><Icon name="shield" size={20} /></span>
                    <h3 className="an-v5-h2"><T>{"Listing requirement under review"}</T></h3>
                    <p className="an-v5-p">
                      <T vars={{ g: genderRule }}>{"The employer listed a gender requirement ({g}). KIMO is checking whether it is lawful and necessary for this role."}</T>
                    </p>
                    <div className="an-v5-warn">
                      <Icon name="clock" size={16} />
                      <div>
                        <b><T>{"Applications are paused for everyone"}</T></b>
                        <span><T>{"This is not a rejection based on your profile. Nothing has been sent."}</T></span>
                      </div>
                    </div>
                    <div className="an-v5-holddo">
                      <b><T>{"What you can do"}</T></b>
                      <p><T>{"Request a review for clarification or explore other open jobs."}</T></p>
                    </div>
                  </section>
                ) : (
                  <>
                    {phase === "form" && step === 0 && (
                      <>
                        <section className="an-v5card" data-field>
                          <header className="an-v5-chead">
                            <span className="an-v5-tile"><Icon name="users" size={18} /></span>
                            <div className="an-v5-ctxt">
                              <h3 className="an-v5-ct"><T>{signedIn ? "Your saved profile" : "Your details"}</T></h3>
                              <p className="an-v5-cs"><T>{signedIn ? "These details come from your KIMO account." : "KIMO staff use these details to contact you about this job."}</T></p>
                            </div>
                            {profileReady && <span className="an-v5-pill an-pill-ok"><T>{"Ready to use"}</T></span>}
                            {signedIn && (
                              <span className="an-v5-pill" style={{ background: profileScore >= 85 ? "#16a34a22" : profileScore >= 75 ? "#7aa8c722" : profileScore >= 65 ? "#03203D22" : profileScore >= 50 ? "#7c3aed22" : "#dc262622", color: profileScore >= 85 ? "#16a34a" : profileScore >= 75 ? "#7aa8c7" : profileScore >= 65 ? "#03203D" : profileScore >= 50 ? "#7c3aed" : "#dc2626", fontWeight: 700 }}>
                                {profileScore}% <T>{"profile"}</T>
                              </span>
                            )}
                          </header>
                        {signedIn && !profileOk && (
                            <div className="an-v5-warn" style={{ marginTop: ".5rem" }}>
                              <Icon name="clock" size={16} />
                              <div>
                                <b><T>{"Complete your profile to apply"}</T></b>
                                <span><T vars={{ score: profileScore }}>{"Your profile is {score}%. You need 85% or more and an uploaded CV. Open your profile, fix the items below and save it again."}</T></span>
                                {!profileCv && <span><T>{"CV missing: upload your CV in your profile before you apply."}</T></span>}
                                {profileMissing.length > 0 && <span>{profileMissing.slice(0, 4).map((m, i) => <b key={m}>{i > 0 ? " · " : ""}<T>{m}</T></b>)}</span>}
                              </div>
                              <Link href="/portal/jobseeker#profile" className="an-v5-link"><T>{"Complete my profile"}</T><Icon name="arrow" size={13} /></Link>
                            </div>
                          )}
                          {signedIn && profileReady ? (
                            <>
                              <dl className="an-v5-grid2">
                                <div><dt><T>{"Full name"}</T></dt><dd>{name}</dd></div>
                                <div><dt><T>{"Email"}</T></dt><dd>{email || "—"}</dd></div>
                                <div><dt><T>{"WhatsApp"}</T></dt><dd>{maskPhone(phone)}</dd></div>
                                <div><dt><T>{"Experience"}</T></dt><dd>{profileExp || tx("Not set yet")}</dd></div>
                              </dl>
                              <p className="an-v5-cs" style={{ marginTop: ".4rem" }}><T>{"Profile data fetched from your KIMO account."}</T></p>
                              <Link href="/portal/jobseeker#profile" className="an-v5-link"><T>{"Update my profile"}</T><Icon name="arrow" size={13} /></Link>
                            </>
                          ) : (
                            <div className="an-v5-fields">
                              <label className="an-v5-f"><span><T>{"Full name"}</T></span><input className="an-v5-in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={tx("Your name")} /><span style={{ fontSize: ".72rem", color: nameOk ? "#16a34a" : "#dc2626", marginTop: ".2rem" }}>{nameOk ? tx("Valid name") : tx("Enter your full name")}</span></label>
                              <label className="an-v5-f"><span><T>{"Email (optional)"}</T></span><input className="an-v5-in" value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="name@email.com" /><span style={{ fontSize: ".72rem", color: emailOk ? "#16a34a" : "#dc2626", marginTop: ".2rem" }}>{email.trim() ? (emailOk ? tx("Valid email address") : tx("Enter a valid email address")) : tx("Optional but helps KIMO reach you")}</span></label>
                              <label className="an-v5-f"><span><T>{"Phone or WhatsApp"}</T></span><input className="an-v5-in" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" placeholder="+250 7__ ___ ___" /><span style={{ fontSize: ".72rem", color: phoneDigitsOk ? "#16a34a" : "#dc2626", marginTop: ".2rem" }}>{phoneDigitsOk ? tx("Valid phone") : tx("Enter a valid phone, for example 078… or +250 78…")}</span></label>
                            </div>
                          )}
                        </section>

                        <section className="an-v5card" data-field>
                          <header className="an-v5-chead">
                            <span className="an-v5-tile"><Icon name="shield" size={18} /></span>
                            <div className="an-v5-ctxt">
                              <h3 className="an-v5-ct"><T>{"Basic requirements met"}</T></h3>
                              <p className="an-v5-cs"><T>{signedIn ? "Based on the details in your saved profile." : "Check these before you continue."}</T></p>
                            </div>
                          </header>
                          <div className="an-v5-mets">
                            {metRows.map((r, i) => (
                              <div key={i} className="an-v5-met" data-ok={r.ok || undefined}>
                                <span className="an-v5-met-ic">{r.ok ? <Icon name="check" size={13} strokeWidth={2.8} /> : <Icon name="clock" size={13} />}</span>
                                <div><b>{r.title}</b><span>{r.sub}</span></div>
                              </div>
                            ))}
                          </div>
                        </section>
                      </>
                    )}

                    {phase === "form" && step === 1 && (
                      <>
                        <section className="an-v5card" data-field>
                          <header className="an-v5-chead">
                            <span className="an-v5-tile"><Icon name="doc" size={18} /></span>
                            <div className="an-v5-ctxt">
                              <h3 className="an-v5-ct"><T>{"Documents for this role"}</T></h3>
                              <p className="an-v5-cs"><T>{"Attach the items below to complete the application."}</T></p>
                            </div>
                            <span className="an-v5-pill an-pill-info"><T vars={{ a: readyCount, b: requestedDocs.length }}>{"{a} of {b} ready"}</T></span>
                          </header>
                          <div className="an-v5-docs">
                            {requestedDocs.map((d) => {
                              const a = attached[d];
                              const req = requiredDocs.includes(d);
                              const sel = !a && activeDoc === d;
                              return (
                                <div key={d} className="an-v5-docwrap">
                                  <div className="an-v5-doc" data-sel={sel || undefined}>
                                    <button type="button" className="an-v5-doc-main" disabled={!!a} onClick={() => { setDocPick(d); setShowSaved(false); setDocErr(""); haptic("tick"); }}>
                                      <span className="an-v5-tile an-v5-tile-sm"><Icon name={docIcon(d)} size={16} /></span>
                                      <span className="an-v5-doc-txt">
                                        <b>{d}</b>
                                        <em>{a ? `${a.name} · ${a.from === "profile" ? tx("From your KIMO profile") : tx("Added for this role")}` : docHint(d)}</em>
                                      </span>
                                    </button>
                                    <span className="an-v5-doc-end">
                                      {a ? (
                                        <>
                                          {a.from === "upload" && (
                                            <button type="button" className="an-v5-change" onClick={() => { setAttached((prev) => { const n = { ...prev }; delete n[d]; return n; }); setDocPick(d); setShowSaved(false); setDocErr(""); }}><T>{"Change"}</T></button>
                                          )}
                                          <span className="an-v5-pill an-pill-ok"><T>{"Attached"}</T></span>
                                        </>
                                      ) : req ? <span className="an-v5-pill an-pill-warn"><T>{"Required"}</T></span> : <span className="an-v5-pill an-pill-mut"><T>{"Optional"}</T></span>}
                                    </span>
                                  </div>
                                  {sel && (
                                    <>
                                      <label
                                        className="an-v5-drop"
                                        data-drag={dragOver || undefined}
                                        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                                        onDragLeave={() => setDragOver(false)}
                                        onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) void attachFile(d, f); }}
                                      >
                                        <input type="file" className="sr-only" accept="image/*,.pdf,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void attachFile(d, f); }} />
                                        <Icon name="download" size={20} className="an-v5-upic" />
                                        <span className="an-v5-drop-t"><T>{"Choose files or drag them here"}</T></span>
                                        <span className="an-v5-drop-s"><T>{"Any image or PDF · Up to 10 MB per file"}</T></span>
                                      </label>
                                      {docErr && <p className="an-v5-err" role="alert">{docErr}</p>}
                                      {savedDocs.length > 0 && (
                                        <>
                                          <button type="button" className="an-v5-link an-v5-savedlink" onClick={() => setShowSaved((v) => !v)}><T>{"Choose from saved documents"}</T><Icon name="arrow" size={13} /></button>
                                          {showSaved && (
                                            <div className="an-v5-savedlist">
                                              {savedDocs.map((s, i) => (
                                                <button key={s.id || i} type="button" className="an-v5-saveditem" onClick={() => { setAttached((prev) => ({ ...prev, [d]: { name: (s.name || "").trim() || `${s.kind || "Document"} (KIMO profile)`, from: "profile" } })); setShowSaved(false); setDocPick(""); haptic("tick"); }}>
                                                  <Icon name="doc" size={14} /><span>{s.kind || tx("Document")}{s.name ? ` · ${s.name}` : ""}</span>
                                                </button>
                                              ))}
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </section>

                        <section className="an-v5card" data-field>
                          <header className="an-v5-chead">
                            <span className="an-v5-tile"><Icon name="work" size={18} /></span>
                            <div className="an-v5-ctxt">
                              <h3 className="an-v5-ct"><T>{"Job details"}</T></h3>
                              <p className="an-v5-cs"><T>{"Facts from the job post."}</T></p>
                            </div>
                          </header>

                          {(job.category || info.employment.length > 0 || info.workplace || info.fixedApplicants || info.experience || place || info.benefits.length > 0) && (
                            <dl className="an-v5-facts">
                              {job.category && <div><dt><T>{"Category"}</T></dt><dd>{job.category}</dd></div>}
                              {info.employment.length > 0 && <div><dt><T>{"Job type"}</T></dt><dd>{info.employment.join(", ")}</dd></div>}
                              {info.workplace && <div><dt><T>{"Workplace"}</T></dt><dd>{info.workplace}</dd></div>}
                              {info.fixedApplicants ? <div><dt><T>{"Fixed applicants"}</T></dt><dd>{info.fixedApplicants}</dd></div> : null}
                              {info.experience && <div><dt><T>{"Experience"}</T></dt><dd>{info.experience}</dd></div>}
                              {place && <div><dt><T>{"Location"}</T></dt><dd>{place}</dd></div>}
                              {info.benefits.length > 0 && <div><dt><T>{"Benefits"}</T></dt><dd>{info.benefits.join(", ")}</dd></div>}
                            </dl>
                          )}

                          {job.summary && (
                            <div className="an-v5-req">
                              <b><T>{"About the job"}</T></b>
                              <p className="an-v5-reqt">{job.summary}</p>
                            </div>
                          )}

                          {sections.map((s) => (
                            <div key={s.label} className="an-v5-req">
                              <b><T>{s.label}</T></b>
                              <ul className="an-v5-reqt">
                                {s.items.map((r, i) => <li key={i}>{r}</li>)}
                              </ul>
                            </div>
                          ))}

                          {job.requirements && sections.length === 0 && (
                            <div className="an-v5-req">
                              <b><T>{"Requirements"}</T></b>
                              <p className="an-v5-reqt">{job.requirements}</p>
                            </div>
                          )}
                          {!job.requirements && (
                            <p className="an-v5-cs"><T>{"No extra details were added for this job."}</T></p>
                          )}

                          <div className="an-v5-start">
                            <p className="an-v5-lab"><T>{"When can you start?"}</T></p>
                            <div className="an-v5-chips" role="radiogroup" aria-label={tx("When can you start?")}>
                              {START_OPTS.map((o) => (
                                <button key={o} type="button" role="radio" aria-checked={start === o} className="an-v5-chip" data-on={start === o || undefined} onClick={() => { haptic("tick"); setStart(o); }}><T>{o}</T></button>
                              ))}
                            </div>
                          </div>
                        </section>
                      </>
                    )}

                    {phase === "form" && step === 2 && (
                      <>
                        <section className="an-v5card" data-field>
                          <header className="an-v5-chead">
                            <span className="an-v5-tile"><Icon name="users" size={18} /></span>
                            <div className="an-v5-ctxt">
                              <h3 className="an-v5-ct"><T>{"Profile details"}</T></h3>
                              <p className="an-v5-cs"><T>{signedIn ? "From your KIMO account." : "From this application."}</T></p>
                            </div>
                            {profileReady && <span className="an-v5-pill an-pill-ok"><T>{"Ready"}</T></span>}
                          </header>
                          <dl className="an-v5-grid2">
                            <div><dt><T>{"Applicant"}</T></dt><dd>{name}</dd></div>
                            {signedIn && profileExp
                              ? <div><dt><T>{"Experience"}</T></dt><dd>{profileExp}</dd></div>
                              : <div><dt><T>{"Start"}</T></dt><dd>{start || tx("Right away")}</dd></div>}
                          </dl>
                          <p className="an-v5-contact">{email || tx("No email")} · {maskPhone(phone)}</p>
                        </section>

                        <section className="an-v5card" data-field>
                          <header className="an-v5-chead">
                            <span className="an-v5-tile"><Icon name="doc" size={18} /></span>
                            <div className="an-v5-ctxt">
                              <h3 className="an-v5-ct"><T>{"Attachments"}</T></h3>
                              <p className="an-v5-cs"><T vars={{ n: attachedList.length }}>{attachedList.length === 1 ? "1 file will be included." : "{n} files will be included."}</T></p>
                            </div>
                          </header>
                          {attachedList.length > 0 && (
                            <div className="an-v5-attlist">
                              {attachedList.map((a) => (
                                <div key={a.doc} className="an-v5-att">
                                  <span className="an-v5-tile an-v5-tile-sm"><Icon name={docIcon(a.doc)} size={16} /></span>
                                  <span className="an-v5-att-txt">
                                    <b>{a.name}</b>
                                    <em><T>{a.from === "profile" ? "From saved profile" : "Added for this role"}</T></em>
                                  </span>
                                  <span className="an-v5-pill an-pill-ok"><T>{"Attached"}</T></span>
                                </div>
                              ))}
                            </div>
                          )}
                        </section>

                        <div className="an-v5-info" data-field>
                          <Icon name="lock" size={16} />
                          <div>
                            <b><T>{"Who receives this application?"}</T></b>
                            <p><T>{"KIMO's recruitment team receives your profile details and these files."}</T></p>
                          </div>
                        </div>

                        <label className="an-v5-consent" data-field>
                          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                          <span><T>{"KIMO Travel Agency may keep my details to contact me about this job, as in the"}</T>{" "}<Link href="/privacy" className="underline"><T>{"privacy notice"}</T></Link>.</span>
                        </label>
                      </>
                    )}

                    {phase === "sending" && (
                      <div className="an-send" role="status" aria-live="polite" data-field>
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
                      <div className="an-err" role="alert" data-field>
                        <p className="an-send-h"><T>{error || "Could not send right now."}</T></p>
                        <div className="an-acts">
                          <button type="button" className="an-v5btn an-v5btn-p" onClick={() => setPhase("form")}><T>{"Try again"}</T></button>
                          <button type="button" className="an-v5btn an-ghost" onClick={() => exit(onClose)}><T>{"Close"}</T></button>
                        </div>
                      </div>
                    )}

                    {phase === "done" && (
                      <>
                        <section className="an-v5card an-v5-done" data-field>
                          <span className="an-v5-donetile"><Icon name="check" size={22} strokeWidth={2.6} /></span>
                          <h3 className="an-v5-doneh"><T>{"You're all set."}</T></h3>
                          <p className="an-v5-donep">
                            {job.city
                              ? <T vars={{ t: job.title, c: job.city }}>{"Your application for {t} in {c} is in KIMO's review queue."}</T>
                              : <T vars={{ t: job.title }}>{"Your application for {t} is in KIMO's review queue."}</T>}
                          </p>
                          <div className="an-v5-donefoot">
                            {ref
                              ? <div><span className="an-v5-lab"><T>{"Application reference"}</T></span><b>{ref}</b></div>
                              : signedIn ? <div><span className="an-v5-lab"><T>{"Applicant"}</T></span><b>{name}</b></div> : null}
                            <div><span className="an-v5-lab"><T>{"Current status"}</T></span><b><T>{"Received"}</T></b></div>
                          </div>
                        </section>

                        <section className="an-v5card" data-field>
                          <header className="an-v5-chead">
                            <span className="an-v5-tile"><Icon name="mail" size={18} /></span>
                            <div className="an-v5-ctxt">
                              <h3 className="an-v5-ct"><T>{"What happens next"}</T></h3>
                              <p className="an-v5-cs"><T>{"KIMO will review your application and contact you if more information is needed."}</T></p>
                            </div>
                          </header>
                          <div className="an-v5-info">
                            <span className="an-v5-info-ic" aria-hidden>i</span>
                            <div>
                              <b><T>{"Follow your application"}</T></b>
                              <p><T>{signedIn ? "Open My applications to check for updates." : "Keep your reference and phone number to check for updates."}</T></p>
                            </div>
                          </div>
                        </section>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* ── Aside column: selected job + note + share + similar jobs ── */}
            <aside ref={asideRef} className="an-aside an-v5-aside">
              <div className="an-jobcard">
                <div className="an-jobcard-top">
                  <span className="an-jobcard-ic"><Icon name="work" size={15} /></span>
                  <span className="an-jobcard-eyebrow"><T>{"Selected job"}</T></span>
                  <span className="an-jobcard-pill"><T>{region === "abroad" ? "Abroad" : "Rwanda"}</T></span>
                </div>
                <h3 className="an-jobcard-t">{job.title}</h3>
                {jobSub && <p className="an-jobcard-sub">{jobSub}</p>}
                <div className="an-jobcard-facts">
                  {(locationLine || info.employment.length > 0) && (
                    <p><Icon name="pin" size={14} /><span>{locationLine}{info.employment.length > 0 ? `${locationLine ? " · " : ""}${info.employment.join(", ")}` : ""}</span></p>
                  )}
                  <p><Icon name="work" size={14} /><span>{job.salary || <T>{"Salary on request"}</T>}</span></p>
                  {restricted ? (
                    <p><Icon name="shield" size={14} /><span><T>{"Application blocked"}</T></span></p>
                  ) : held ? (
                    <p><Icon name="clock" size={14} /><span><T>{"Applications paused"}</T></span></p>
                  ) : phase === "done" ? (
                    <p><Icon name="check" size={14} /><span><T>{"Application received"}</T></span></p>
                  ) : t.open ? (
                    <p><Icon name="clock" size={14} /><span><T vars={{ t: t.text }}>{"{t} left to apply"}</T></span></p>
                  ) : (
                    <p><Icon name="clock" size={14} /><span>{t.text}</span></p>
                  )}
                </div>
              </div>

              {restricted ? (
                <div className="an-notecard">
                  <span className="an-v5-info-ic" aria-hidden>i</span>
                  <b><T>{"Profile mismatch"}</T></b>
                  <p><T>{"Update your profile to match this listing's requirements."}</T></p>
                  <Link href="/portal/jobseeker#profile" className="an-notecard-link"><T>{"Complete my profile"}</T><Icon name="arrow" size={13} /></Link>
                </div>
              ) : held ? (
                <div className="an-notecard">
                  <span className="an-v5-info-ic" aria-hidden>i</span>
                  <b><T>{"Questions about this hold?"}</T></b>
                  <p><T>{"KIMO can explain the review. You can still apply for other jobs."}</T></p>
                  <Link href="/contact" className="an-notecard-link"><T>{"Contact KIMO"}</T><Icon name="arrow" size={13} /></Link>
                </div>
              ) : (
                <div className="an-notecard">
                  <Icon name="lock" size={16} />
                  <b><T>{"Your information stays yours"}</T></b>
                  <p><T>{"Only the profile details and documents listed in your review are included with this application."}</T></p>
                </div>
              )}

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
                        <p className="an-sim-time"><Icon name="clock" size={11} />{timeLeft(j.deadline, now).text}</p>
                      </li>
                    ))}
                  </ul>
                )}
                <Link href="/jobs" className="an-sim-more" onClick={() => exit(() => {})}><T>{"See all jobs"}</T><Icon name="arrow" size={13} /></Link>
              </div>
            </aside>
          </div>
        </div>

        {/* ── Footer ── */}
        {!held && (phase === "form" || phase === "done") && (
          <div className="an-v5-foot" data-step>
            {held ? null : phase === "done" ? (
              <>
                <button type="button" className="an-v5btn an-ghost" onClick={() => exit(onClose)}><T>{"Back to jobs"}</T></button>
                <div className="an-v5-foot-r">
                  {signedIn ? (
                    <Link href="/portal/jobseeker#applications" className="an-v5btn an-v5btn-p"><T>{"Track application"}</T><Icon name="arrow" size={15} /></Link>
                  ) : (
                    <Link href={ref ? `/track?ref=${encodeURIComponent(ref)}` : "/track"} className="an-v5btn an-v5btn-p"><T>{"Track application"}</T><Icon name="arrow" size={15} /></Link>
                  )}
                </div>
              </>
            ) : (
              <>
                {step > 0
                  ? <button type="button" className="an-v5btn an-ghost" onClick={back}><T>{"Back"}</T></button>
                  : <button type="button" className="an-v5btn an-ghost" onClick={() => exit(onClose)}><T>{"Back to jobs"}</T></button>}
                <div className="an-v5-foot-r">
                  <span className="an-v5-foot-hint"><T>{footHint}</T></span>
                  {step < 2 ? (
                    <button type="button" className="an-v5btn an-v5btn-p" disabled={!canNext} onClick={next}>
                      <T>{step === 0 ? "Continue to documents" : "Continue to review"}</T><Icon name="arrow" size={15} />
                    </button>
                  ) : (
                    <button type="button" className="an-v5btn an-v5btn-p" disabled={!canNext} onClick={submit}>
                      <T>{"Submit application"}</T><Icon name="arrow" size={15} />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {held && (
          <div className="an-v5-foot" data-step>
            <Link href="/jobs" className="an-v5btn an-ghost"><T>{"Browse other jobs"}</T></Link>
            <div className="an-v5-foot-r">
              {waLink && <a className="an-v5btn an-ghost" href={waLink} target="_blank" rel="noopener noreferrer"><T>{"Request a review"}</T></a>}
              <button type="button" className="an-v5btn an-v5btn-p" disabled><T>{"Submit unavailable"}</T></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
