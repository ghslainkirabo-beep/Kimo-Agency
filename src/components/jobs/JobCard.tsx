"use client";
import { useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { timeLeft, jobPhotos, type Job } from "@/lib/jobs";
import { jobPhoto } from "@/content/jobs";
import { parseJobDetails, publicEmployer } from "@/lib/jobDetails";
import { JobPhotoCycle } from "./JobPhotoCycle";
import { haptic } from "@/lib/haptics";
import { ApplyNotice } from "./ApplyNotice";
import { JobDetailSheet } from "./JobDetail";
import { BenefitFlags, DocFlags, GenderBadge, JobFlags } from "./JobBits";
import { useApplications } from "@/lib/applications";
import { useAccount } from "@/lib/supabase";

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
  return (
    <article className="jb-card" data-closed={!t.open || undefined} data-soon={t.soon || undefined}>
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
        <h3 className="jb-title">{job.title}</h3>
        <p className="jb-emp">{employer}{job.kind !== "job" ? ` · ${tx(job.kind)}` : ""}</p>
        <JobFlags category={job.category} meta={meta} />
        {!compact && job.summary && <p className="jb-sum">{job.summary}</p>}
        <BenefitFlags benefits={meta.benefits} />
        <DocFlags documents={meta.documents} mandatory={meta.mandatory} />
        <div className="jb-foot">
          <span className="jb-pay">{job.salary_label ? <b>{job.salary_label}</b> : <T>{"Salary on request"}</T>}</span>
          {t.open && applied ? <span className="jb-applied"><Icon name="check" size={14} strokeWidth={2.6} /><T>{"Applied"}</T></span> : t.open ? <button type="button" onClick={() => { haptic("tap"); setDetail(true); }} className="jb-apply"><span><T>{"Apply"}</T></span><Icon name="arrow" size={14} className="-rotate-45" /></button>
            : <span className="jb-closed-tag"><T>{"Closed"}</T></span>}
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
          <p className="jb-by"><Icon name="shield" size={12} /><T>{"Posted by KIMO staff"}</T></p>
          <GenderBadge kind={meta.gender} />
        </div>
      </div>
      {detail && <JobDetailSheet job={job} onClose={() => setDetail(false)} onApply={() => { setDetail(false); setNotice(true); }} />}
      {notice && <ApplyNotice job={{ title: job.title, employer, city: job.city, countryCode: job.country_code, salary: job.salary_label, deadline: job.deadline, summary: job.summary, requirements: job.requirements, kind: job.kind, region: job.region, category: job.category }} onClose={() => setNotice(false)} onApply={(extra) => apps.add({ kind: job.region === "rwanda" ? "job-rw" : "job-abroad", ref: job.id, title: job.title, employer, countryCode: job.country_code, city: job.city, salary: job.salary_label, deadline: job.deadline, url: job.apply_url, coverLetter: extra.coverLetter ?? null })} signedIn={!!user} />}
    </article>
  );
}
