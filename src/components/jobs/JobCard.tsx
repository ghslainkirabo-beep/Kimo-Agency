"use client";
import { useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { timeLeft, jobPhotos, type Job } from "@/lib/jobs";
import { jobPhoto } from "@/content/jobs";
import { parseAbroad, parseJobDetails, publicEmployer } from "@/lib/jobDetails";
import { JobPhotoCycle } from "./JobPhotoCycle";
import { RATES, RATES_DATE } from "@/lib/currency";
import { haptic } from "@/lib/haptics";
import { ApplyNotice } from "./ApplyNotice";
import { JobDetailSheet } from "./JobDetail";
import { BenefitFlags, DocFlags, GenderBadge, JobFlags } from "./JobBits";
import { useApplications } from "@/lib/applications";
import { useAccount } from "@/lib/supabase";

const AIRPORTS: Record<string, string> = { Dubai: "DXB", Doha: "DOH", Toronto: "YYZ", Berlin: "BER", Brussels: "BRU", Warsaw: "WAW", Riyadh: "RUH", Rotterdam: "RTM" };

/** Units of each currency for one US dollar. AED, QAR and SAR are pegged to the dollar. */
const PER_USD: Record<string, number> = { AED: 3.6725, QAR: 3.64, SAR: 3.75, USD: RATES.USD, EUR: RATES.EUR };

/** "AED 3,800 a month" or "AED 3,000 – 4,200 a month" in francs; null if the currency is not known. */
function inRwf(label: string | null) {
  const m = label?.match(/^(AED|QAR|SAR|USD|EUR)\s*([\d,]+)(?:\s*[–-]\s*([\d,]+))?(.*)$/);
  if (!m) return null;
  const rwf = (v: string) => (Math.round((Number(v.replace(/,/g, "")) / PER_USD[m[1]] * RATES.RWF) / 10000) * 10000).toLocaleString("en-US");
  return `≈ RWF ${rwf(m[2])}${m[3] ? ` – ${rwf(m[3])}` : ""}${m[4]}`;
}

/** One job: a photo of that work at the top edge, then the facts and the Apply button. */
export function JobCard({ job, now, compact = false }: { job: Job; now: number; compact?: boolean }) {
  const tx = useT();
  const [detail, setDetail] = useState(false);
  const [notice, setNotice] = useState(false);
  const apps = useApplications();
  const user = useAccount();
  const applied = apps.has(job.id);
  const mine = apps.items.find((a) => a.ref === job.id && a.status !== "withdrawn");
  const t = timeLeft(job.deadline, now);
  const photo = jobPhoto(job.title, job.category);
  const uploaded = jobPhotos(job.requirements);
  const meta = parseJobDetails(job.requirements);
  const employer = publicEmployer(job);
  const abroad = job.region === "abroad";
  // Each tile shows only what the posting really says.
  const perk = (re: RegExp) => meta.benefits.find((b) => re.test(b));
  const tiles = [["Housing", perk(/hous|accom|room/i)], ["Flight", perk(/flight|ticket/i)], ["Meals", perk(/meal|food/i)]].filter((x): x is [string, string] => !!x[1]);
  const ex = parseAbroad(job.requirements);
  const [francs, setFrancs] = useState(false);
  const rwf = abroad ? inRwf(job.salary_label) : null;
  const langText = [...meta.requirements, ...meta.skills, ...meta.qualifications].join(" ");
  const languages = ["English", "French", "Arabic", "German"].filter((l) => langText.includes(l));
  const permit = meta.benefits.some((b) => /visa|work permit/i.test(b));
  const otherBenefits = meta.benefits.filter((b) => !tiles.some((x) => x[1] === b) && !/visa|work permit/i.test(b));
  return (
    <article className={abroad ? "jb-card ja-card" : "jb-card"} data-closed={!t.open || undefined} data-soon={t.soon || undefined}>
      <div className="jb-media">
        {uploaded.length ? (
          <JobPhotoCycle srcs={uploaded} />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element -- a small local photo of this kind of work */
          <img src={`/jobs/job-${photo}.webp`} alt="" width={760} height={475} loading="lazy" decoding="async" fetchPriority="low" />
        )}
        <div className="jb-media-top">
          <span className="jb-chip"><span className={`fi fi-${job.country_code} rounded-[2px]`} /> {job.city ? `${job.city}, ` : ""}{job.country_code.toUpperCase()}</span>
          <span className="jb-time" aria-label={tx(t.open ? "Time left" : "Closed")}>
            <Icon name="clock" size={13} />{t.open ? <T vars={{ t: t.text }}>{"{t} left"}</T> : <T vars={{ t: t.text }}>{"Closed {t} ago"}</T>}
          </span>
        </div>
      </div>
      <div className="jb-body">
        {abroad && (
          <div className="ja-route">
            <span className="ja-track">KGL <i aria-hidden>✈</i> {(job.city && AIRPORTS[job.city]) || job.city || job.country_code.toUpperCase()}</span>
            {(permit || ex.length || meta.employment.length > 0) && <span className="ja-contract">{[permit ? tx("Work permit") : "", ex.length || null, ...meta.employment].filter(Boolean).join(" · ")}</span>}
          </div>
        )}
        <h3 className="jb-title">{job.title}</h3>
        <p className="jb-emp">{employer}{job.kind !== "job" && job.kind !== "abroad" ? ` · ${tx(job.kind)}` : ""}</p>
        <JobFlags category={job.category} meta={abroad ? { ...meta, employment: [] } : meta} />
        {!compact && job.summary && <p className="jb-sum">{job.summary}</p>}
        {abroad && (tiles.length > 0 || languages.length > 0) && (
          <dl className="ja-tiles">
            {tiles.map(([label, value]) => <div key={label}><dt><T>{label}</T></dt><dd title={value}><T>{"Included"}</T></dd></div>)}
            {languages.length > 0 && <div><dt><T>{"Language"}</T></dt><dd>{languages.map((l) => tx(l)).join(", ")}{ex.level ? ` · ${tx(ex.level)}` : ""}</dd></div>}
          </dl>
        )}
        <BenefitFlags benefits={abroad ? otherBenefits : meta.benefits} />
        <DocFlags documents={meta.documents} mandatory={meta.mandatory} />
        {abroad && (ex.hours || ex.daysOff || ex.costs) && (
          <dl className="ja-terms">
            {([["Working hours", ex.hours], ["Days off", ex.daysOff], ["Costs to applicant", ex.costs]] as const).filter((r) => r[1]).map(([k, v]) => <div key={k}><dt><T>{k}</T></dt><dd>{v}</dd></div>)}
          </dl>
        )}
        <div className="jb-foot">
          <span className="jb-pay">{job.salary_label ? <b>{francs && rwf ? rwf : abroad ? job.salary_label.replace(/\d{4,}/g, (n) => Number(n).toLocaleString("en-US")) : job.salary_label}</b> : <T>{"Salary on request"}</T>}
            {abroad && job.salary_label && ex.period && <small>{tx(ex.period)}</small>}
            {rwf && !francs && <small>{rwf}</small>}
            {rwf && <span className="ja-cur">{[false, true].map((v) => <button key={String(v)} type="button" aria-pressed={francs === v} title={`${RATES_DATE}`} onClick={() => setFrancs(v)}>{v ? "RWF" : job.salary_label!.slice(0, 3)}</button>)}</span>}
          </span>
          <span className="ja-actions">
          {abroad && <button type="button" className="ja-share" aria-label={tx("Share")} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${job.title}${job.city ? `, ${job.city}` : ""}${job.salary_label ? ` · ${job.salary_label}` : ""}\n${location.origin}/jobs`)}`, "_blank", "noopener")}><T>{"Share"}</T></button>}
          {t.open && applied ? <span className="jb-applied"><Icon name="check" size={14} strokeWidth={2.6} /><T>{"Applied"}</T></span> : t.open ? <button type="button" onClick={() => { haptic("tap"); setDetail(true); }} className="jb-apply"><span><T>{"Apply"}</T></span><Icon name="arrow" size={14} className="-rotate-45" /></button>
            : <span className="jb-closed-tag"><T>{"Closed"}</T></span>}
          </span>
        </div>
        {t.open && applied && mine && (
          <div className="jb-progress" aria-label={tx("Application progress")}>
            {(["Submitted", "In review", "Offer sent"] as const).map((label, n) => {
              const at = mine.status === "submitted" ? 0 : mine.status === "contacted" || mine.status === "in_progress" ? 1 : 2;
              return <span key={label} data-on={n <= at || undefined} data-now={n === at || undefined}><i /><T>{label}</T></span>;
            })}
          </div>
        )}
        <div className="jb-end">
          <p className="jb-by"><Icon name="shield" size={12} /><T>{abroad && ex.confirmed === "yes" ? "Employer confirmed" : "Posted by KIMO staff"}</T></p>
          {abroad && <span className="ja-safe"><T>{"Never pay to reserve"}</T></span>}
          <GenderBadge kind={meta.gender} />
        </div>
      </div>
      {detail && <JobDetailSheet job={job} onClose={() => setDetail(false)} onApply={() => { setDetail(false); setNotice(true); }} />}
      {notice && <ApplyNotice job={{ title: job.title, employer, city: job.city, countryCode: job.country_code, salary: job.salary_label, deadline: job.deadline, summary: job.summary, requirements: job.requirements, kind: job.kind, region: job.region, category: job.category }} onClose={() => setNotice(false)} onApply={(extra) => apps.add({ kind: job.region === "rwanda" ? "job-rw" : "job-abroad", ref: job.id, title: job.title, employer, countryCode: job.country_code, city: job.city, salary: job.salary_label, deadline: job.deadline, url: job.apply_url, coverLetter: extra.coverLetter ?? null })} signedIn={!!user} />}
    </article>
  );
}
