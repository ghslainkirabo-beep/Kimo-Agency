"use client";
import { useEffect, useRef, useState } from "react";
import { loadGsap } from "@/lib/gsap";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { timeLeft, type Job } from "@/lib/jobs";
import { parseJobDetails, publicEmployer } from "@/lib/jobDetails";
import { useAccount } from "@/lib/supabase";
import { useLocaleRouter } from "@/i18n/client";
import { useJobs } from "@/lib/jobs";
import { useMemo } from "react";

/** Full job facts for the detail sheet. */
export type DetailJob = Job;

function JdList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="jd-section" data-jd>
      <h3 className="jd-h3"><T>{title}</T></h3>
      <ul className="jd-p" style={{ paddingLeft: "1.15rem", listStyle: "disc" }}>
        {items.map((r, i) => <li key={i}>{r}</li>)}
      </ul>
    </div>
  );
}

export function JobDetailSheet({ job, onClose, onApply }: {
  job: DetailJob;
  onClose: () => void;
  onApply: () => void;
}) {
  const tx = useT();
  const router = useLocaleRouter();
  const user = useAccount();
  const cardRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  const [now, setNow] = useState(0);

useEffect(() => {
  setNow(Date.now());

  const interval = window.setInterval(() => {
    setNow(Date.now());
  }, 60_000);

  return () => window.clearInterval(interval);
}, []);
const t = timeLeft(job.deadline, now);
  const info = parseJobDetails(job.requirements);
  const employer = publicEmployer(job);
  const place = Array.from(new Set([job.city, info.sector, info.district, job.country_code ? job.country_code.toUpperCase() : ""].filter(Boolean))).join(", ");
  const docs = Array.from(new Set([...info.documents, ...info.mandatory]));
  const region = (job.region === "abroad" ? "abroad" : "rwanda") as "rwanda" | "abroad";
  const { jobs: allJobs } = useJobs(region);
 const similar = useMemo(() => {
  const cur = `${job.title}||${job.employer}||${job.city ?? ""}`;

  return (allJobs ?? [])
    .filter((j) => `${j.title}||${j.employer}||${j.city ?? ""}` !== cur)
    .filter((j) => now > 0 && +new Date(j.deadline) > now)
    .slice(0, 5);
}, [allJobs, job.title, job.employer, job.city, now]);
  const [copied, setCopied] = useState(false);
  const shareUrl = typeof window !== "undefined" ? window.location.origin + "/jobs" : "https://kimotravelagency.com/jobs";
  const shareText = `Check this job: ${job.title} at ${job.employer} — KIMO Travel Agency`;
  const share = (platform: string) => {
    haptic("tap");
    const u = encodeURIComponent(shareUrl); const txt = encodeURIComponent(shareText);
    const links: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      x: `https://twitter.com/intent/tweet?text=${txt}&url=${u}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      whatsapp: `https://wa.me/?text=${txt}%20${u}`,
      telegram: `https://t.me/share/url?url=${u}&text=${txt}`,
    };
    if (platform === "copy") { navigator.clipboard?.writeText(`${shareText} ${shareUrl}`).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }); return; }
    window.open(links[platform], "_blank", "noopener,noreferrer,width=620,height=520");
  };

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
        if (scrim) gsap.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" });
        gsap.fromTo(card, { opacity: 0, y: 40, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.62, ease: "back.out(1.4)", clearProps: "opacity,transform" });
        gsap.fromTo(card.querySelectorAll("[data-jd]"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, delay: 0.18, ease: "power2.out", clearProps: "opacity,transform" });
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
    let done = false;
    const run = () => { if (done) return; done = true; after(); };
    const timer = window.setTimeout(run, 320);
    loadGsap().then(({ gsap }) => {
      gsap.to(card, { opacity: 0, y: 12, duration: 0.2 });
      if (scrimRef.current) gsap.to(scrimRef.current, { opacity: 0, duration: 0.2, onComplete: run });
      else run();
    }).catch(run);
    // ensure after() fires even if GSAP never completes
    void timer;
  };

  const handleApply = () => {
    haptic("tap");
    if (!user) {
      try { router.push("/join"); } catch (e) { console.error("router.push failed", e); }
      exit(onClose);
      return;
    }
    exit(() => onApply());
  };

  return (
    <div className="an-wrap jd-wrap" role="dialog" aria-modal="true" aria-label={tx("Job details")}>
      <button ref={scrimRef} type="button" className="an-scrim" aria-label={tx("Close")} onClick={() => exit(onClose)} />
      <div ref={cardRef} className="an-card jd-card">
        <button type="button" className="an-x" aria-label={tx("Close")} onClick={() => exit(onClose)}><Icon name="x" size={16} /></button>

        {/* Apply button at the top, like Indeed. */}
        <div className="jd-topbar" data-jd>
          <div className="jd-topinfo">
            <p className="an-eyebrow"><T>{`KIMO · ${job.kind === "internship" ? "Internship" : job.kind === "contract" ? "Gig" : job.kind === "volunteer" ? "Volunteer" : "Job"}`}</T></p>
            <h2 className="an-h">{job.title}</h2>
            <p className="an-for">
              {employer}{job.city ? ` · ${job.city}` : ""}{job.country_code ? `, ${job.country_code.toUpperCase()}` : ""}
              {job.salary_label ? ` · ${job.salary_label}` : ""}
            </p>
            {t.open && <p className="an-deadline"><Icon name="clock" size={13} /><T vars={{ t: t.text }}>{`{t} left to apply`}</T></p>}
          </div>
          <button type="button" className="an-btn an-btn-main jd-applytop" disabled={!t.open} onClick={handleApply}>
            <T>{t.open ? "Apply now" : "Closed"}</T><Icon name="arrow" size={16} />
          </button>
        </div>

        {/* Job details box */}
        <div className="jd-details" data-jd>
          <p className="an-eyebrow"><T>{"Job details"}</T></p>
          <ul className="jd-dl">
            <li><span><T>{"Pay"}</T></span><b>{job.salary_label || <T>{"Pay information not provided"}</T>}</b></li>
            {job.category && <li><span><T>{"Category"}</T></span><b>{job.category}</b></li>}
            <li><span><T>{"Job type"}</T></span><b>{info.employment.length ? info.employment.join(", ") : <T>{job.kind === "internship" ? "Internship" : job.kind === "contract" ? "Contract" : job.kind === "volunteer" ? "Volunteer" : "Full-time"}</T>}</b></li>
            {info.workplace && <li><span><T>{"Workplace"}</T></span><b>{info.workplace}</b></li>}
            {info.fixedApplicants ? <li><span><T>{"Fixed applicants"}</T></span><b>{info.fixedApplicants}</b></li> : null}
            {info.experience && <li><span><T>{"Experience"}</T></span><b>{info.experience}</b></li>}
            {info.benefits.length > 0 && <li><span><T>{"Benefits"}</T></span><b>{info.benefits.join(", ")}</b></li>}
            <li><span><T>{"Gender"}</T></span><b><T>{info.gender === "female" ? "Female only" : info.gender === "male" ? "Male only" : "Everyone"}</T></b></li>
            <li><span><T>{"Location"}</T></span><b>{place}</b></li>
            <li><span><T>{"Remote"}</T></span><b><T>{"On site"}</T></b></li>
            <li><span><T>{"Posted by"}</T></span><b><T>{"KIMO staff"}</T></b></li>
            {job.checked_by && <li><span><T>{"Checked by"}</T></span><b><T>{"KIMO staff"}</T></b></li>}
          </ul>
        </div>

        {!user && (
          <p className="an-hint"><Icon name="shield" size={13} /><T>{"Sign in or create a free account to apply. Your details are saved for next time."}</T></p>
        )}

        {/* Full job description */}
        {job.summary && (
          <div className="jd-section" data-jd>
            <h3 className="jd-h3"><T>{"About the job"}</T></h3>
            <p className="jd-p">{job.summary}</p>
          </div>
        )}

        {info.responsibilities.length > 0 && <JdList title="Responsibilities" items={info.responsibilities} />}
        {info.requirements.length > 0 && <JdList title="Requirements" items={info.requirements} />}
        {info.skills.length > 0 && <JdList title="Skills" items={info.skills} />}
        {info.qualifications.length > 0 && <JdList title="Qualifications" items={info.qualifications} />}
        {info.tips.length > 0 && <JdList title="Requested tips" items={info.tips} />}
        {docs.length > 0 && (
          <div className="jd-section" data-jd>
            <h3 className="jd-h3"><T>{"Documents needed"}</T></h3>
            <ul className="jd-p" style={{ paddingLeft: "1.15rem", listStyle: "disc" }}>
              {docs.map((d) => <li key={d}>{d}{info.mandatory.includes(d) ? ` (${tx("Mandatory")})` : ""}</li>)}
            </ul>
          </div>
        )}
        {job.requirements && info.requirements.length === 0 && info.responsibilities.length === 0 && info.skills.length === 0 && info.qualifications.length === 0 && info.tips.length === 0 && docs.length === 0 && (
          <div className="jd-section" data-jd>
            <h3 className="jd-h3"><T>{"Requirements"}</T></h3>
            <p className="jd-p">{job.requirements}</p>
          </div>
        )}

        {/* Share this job */}
        <div className="jd-share" data-jd>
          <p className="an-aside-h"><T>{"Share this job"}</T></p>
          <div className="an-share-row">
            <button type="button" className="an-share-btn an-share-fb" onClick={() => share("facebook")} aria-label={tx("Share on Facebook")}><span>f</span></button>
            <button type="button" className="an-share-btn an-share-x" onClick={() => share("x")} aria-label={tx("Share on X")}><span>𝕏</span></button>
            <button type="button" className="an-share-btn an-share-li" onClick={() => share("linkedin")} aria-label={tx("Share on LinkedIn")}><span>in</span></button>
            <button type="button" className="an-share-btn an-share-wa" onClick={() => share("whatsapp")} aria-label={tx("Share on WhatsApp")}><Icon name="chat" size={14} /></button>
            <button type="button" className="an-share-btn an-share-tg" onClick={() => share("telegram")} aria-label={tx("Share on Telegram")}><span>tg</span></button>
            <button type="button" className="an-share-btn an-share-cp" onClick={() => share("copy")} aria-label={tx("Copy link")}>{copied ? <Icon name="check" size={14} /> : <Icon name="share" size={14} />}</button>
          </div>
        </div>

        {/* Similar jobs */}
        {similar.length > 0 && (
          <div className="jd-similar" data-jd>
            <p className="an-aside-h"><T>{"Similar jobs"}</T></p>
            <ul className="an-sim-list">
              {similar.map((j) => (
                <li key={j.id} className="an-sim-item">
                  <div className="an-sim-top"><b>{j.title}</b><span>{j.salary_label || <T>{"Salary on request"}</T>}</span></div>
                  <p>{publicEmployer(j)}{j.city ? ` · ${j.city}` : ""}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="an-acts">
          <button type="button" className="an-btn an-ghost" onClick={() => exit(onClose)}><T>{"Close"}</T></button>
          <button type="button" className="an-btn an-btn-main" disabled={!t.open} onClick={handleApply}>
            <T>{t.open ? "Apply now" : "Closed"}</T><Icon name="arrow" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
