"use client";
import { useMemo, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { timeLeft, sortJobs, type Job } from "@/lib/jobs";
import { jobPhoto } from "@/content/jobs";
import { ApplyNotice } from "@/components/jobs/ApplyNotice";
import { parseJobDetails, publicEmployer } from "@/lib/jobDetails";
import { BenefitFlags, DocFlags, GenderBadge, JobFlags } from "@/components/jobs/JobBits";

/** One checked job: a medium card with a photo, the facts, the pay and Apply. */
export function JobTile({ job, now, done, onOpenApply }: { job: Job; now: number; done: boolean; onOpenApply: (job: Job) => void }) {
  const tx = useT();
  const t = timeLeft(job.deadline, now);
  const kind = job.kind === "internship" ? "Internship" : job.kind === "contract" ? "Gig" : job.kind === "volunteer" ? "Volunteer" : "Job";
  const meta = parseJobDetails(job.requirements);
  const employer = publicEmployer(job);
  return (
    <article className="pt-job" data-open={t.open || undefined}>
      <div className="pt-job-media">
        {/* eslint-disable-next-line @next/next/no-img-element -- small job photo */}
        <img src={`/jobs/job-${jobPhoto(job.title, job.category)}.webp`} alt="" loading="lazy" decoding="async" />
        <span className="pt-job-flag">
          <span className={`fi fi-${job.country_code} rounded-[2px]`} />
          {job.city ? `${job.city}` : job.country_code.toUpperCase()}
        </span>
        {t.open && t.soon && <span className="pt-job-hot"><T>{"Urgent"}</T></span>}
      </div>
      <div className="pt-job-main">
        <div className="pt-job-top">
          <h3 className="pt-job-h">{job.title}</h3>
          <span className="pt-job-time" data-soon={(t.open && t.soon) || undefined}>
            <Icon name="clock" size={12} />
            {t.open ? <T vars={{ t: t.text }}>{"{t} left"}</T> : <T>{"Closed"}</T>}
          </span>
        </div>
        <p className="pt-job-sub">{employer}</p>
        <div className="pt-job-chips">
          <span className="pt-job-chip pt-job-chip-kind"><T>{kind}</T></span>
          {job.category && <span className="pt-job-chip">{job.category}</span>}
          {job.city && <span className="pt-job-chip">{job.city}</span>}
        </div>
        <JobFlags category={job.category} meta={meta} />
        <BenefitFlags benefits={meta.benefits} />
        <DocFlags documents={meta.documents} mandatory={meta.mandatory} />
        {job.summary && <p className="pt-job-sum">{job.summary}</p>}
        {job.requirements && (
          <details className="pt-job-more">
            <summary><T>{"What this job needs"}</T></summary>
            <p>{job.requirements}</p>
          </details>
        )}
        <div className="pt-job-foot">
          <span className="pt-job-pay">{job.salary_label || <T>{"Salary on request"}</T>}</span>
          {done ? (
            <span className="pt-done"><Icon name="check" size={14} /><T>{"Applied"}</T></span>
          ) : t.open ? (
            <button type="button" className="pt-btn pt-btn-sm" data-haptic onClick={() => onOpenApply(job)}>
              <T>{"Apply"}</T><Icon name="arrow" size={14} />
            </button>
          ) : (
            <span className="pt-badge"><T>{"Closed"}</T></span>
          )}
        </div>
        <div className="jb-end">
          <p className="pt-job-by"><Icon name="shield" size={12} /><T>{"Posted by KIMO staff"}</T></p>
          <GenderBadge kind={meta.gender} />
        </div>
      </div>
    </article>
  );
}

/** Every open job and gig in Rwanda, inside the account. Apply here; track it in My applications. */
export function JobsRoom({ jobs, now, applied, onApply, onPlan }: { jobs: Job[] | null; now: number; applied: (ref: string) => boolean; onApply: (job: Job, extra?: { coverLetter?: string }) => void; onPlan: (forWhat: string) => void }) {
  const tx = useT();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | "job" | "gig" | "internship">("all");
  const [applying, setApplying] = useState<Job | null>(null);

  const found = useMemo(() => {
    const list = (jobs ?? []).filter((j) => {
      if (tab === "job" && j.kind !== "job") return false;
      if (tab === "gig" && !(j.kind === "contract" || j.kind === "volunteer")) return false;
      if (tab === "internship" && j.kind !== "internship") return false;
      if (!q) return true;
      return `${j.title} ${j.employer} ${j.category ?? ""} ${j.city ?? ""}`.toLowerCase().includes(q.toLowerCase());
    });
    return sortJobs(list, now).all;
  }, [jobs, q, tab, now]);
  const open = found.filter((j) => +new Date(j.deadline) > now).length;

  return (
    <section className="pt-glass pt-card pt-rooms lg:col-span-2">
      <div className="pt-roomhead">
        <span className="pt-roomic"><Icon name="work" size={20} /></span>
        <div className="min-w-0">
          <h2 className="pt-h"><T>{"Jobs & gigs in Rwanda"}</T></h2>
          <p className="pt-sub"><T>{"Every checked job, internship and gig in one room. Apply here and track it in My applications."}</T></p>
        </div>
      </div>

      <div className="pt-roomtools">
        <label className="pt-searchline">
          <Icon name="search" size={16} />
          <span className="sr-only"><T>{"Search jobs"}</T></span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search by job, employer or city")} className="pt-in" />
        </label>
        <div className="pt-tabs" role="tablist">
          {([["all", "All"], ["job", "Jobs"], ["gig", "Gigs"], ["internship", "Internships"]] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className="pt-tab" onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <p className="pt-roomcount"><b className="tnum">{open}</b> <T>{"open now"}</T> · <span className="tnum">{found.length - open}</span> <T>{"closed"}</T></p>
      </div>

      {applying && (
        <ApplyNotice job={{ title: applying.title, employer: publicEmployer(applying), city: applying.city, countryCode: applying.country_code, salary: applying.salary_label, deadline: applying.deadline, summary: applying.summary, requirements: applying.requirements, kind: applying.kind, region: applying.region, category: applying.category }} signedIn={true} onClose={() => setApplying(null)} onApply={(extra) => { onApply(applying, extra); }} />
      )}
      {jobs === null ? (
        <div className="pt-jobs">{[0, 1, 2, 3].map((i) => <div key={i} className="pt-job pt-job-skel" />)}</div>
      ) : found.length === 0 ? (
        <div className="pt-empty">
          <Icon name="work" size={26} />
          <p className="pt-empty-h"><T>{q ? "No listing matches your search." : "No open jobs right now."}</T></p>
          <p className="pt-sub"><T>{"Our staff post a job only after the employer confirms it. Check again soon, or tell us the work you want."}</T></p>
          <button type="button" className="pt-btn mt-2" data-haptic onClick={() => onPlan("job-rw")}><T>{"Tell us the work I want"}</T><Icon name="arrow" size={16} /></button>
        </div>
      ) : (
        <div className="pt-jobs">{found.map((j) => <JobTile key={j.id} job={j} now={now} done={applied(j.id)} onOpenApply={(job) => setApplying(job)} />)}</div>
      )}
    </section>
  );
}
