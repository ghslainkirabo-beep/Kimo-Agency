"use client";
import { useMemo, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { destinations } from "@/content/site";
import { scholarships, relocate } from "@/content/pathways";
import { sortJobs } from "@/lib/jobs";
import type { Job } from "@/lib/jobs";
import { JobTile } from "./JobsRoom";
import { ApplyNotice } from "@/components/jobs/ApplyNotice";

/** Abroad: every service that takes a person from Kigali to another country, with real numbers. Every card stays inside the account. */
export function AbroadRoom({ jobs, now, applied, onApply, onExplore, onPlan }: { jobs: Job[] | null; now: number; applied: (ref: string) => boolean; onApply: (job: Job, extra?: { coverLetter?: string }) => void; onExplore: (tab?: string) => void; onPlan: (forWhat: string) => void }) {
  const [applying, setApplying] = useState<Job | null>(null);
  const workCountries = destinations.filter((d) => d.for.includes("work")).length;
  const studyCountries = destinations.filter((d) => d.for.includes("study")).length;
  const openAbroad = (jobs ?? []).filter((j) => +new Date(j.deadline) > now).length;

  const services = [
    { id: "work", icon: "work", title: "Work abroad", text: "Work permits and job contracts we check with the employer.", metric: `${workCountries} countries`, tab: "world" },
    { id: "jobs", icon: "globe", title: "Jobs abroad", text: "Checked jobs, open ones first. Apply here and track every one.", metric: `${openAbroad} open now`, tab: "world" },
    { id: "study", icon: "study", title: "Study abroad", text: "Admission, scholarships and the student visa, step by step.", metric: `${studyCountries} countries · ${scholarships.length} scholarships`, tab: "study" },
    { id: "live", icon: "home", title: "Live or relocate abroad", text: "Residence routes, papers and the official page for each country.", metric: `${relocate.length} country guides`, tab: "live" },
    { id: "travel", icon: "umbrella", title: "Vacations abroad", text: "Flights, visas and trips with a written price before you pay.", metric: `${destinations.length} destinations`, tab: "travel" },
    { id: "docs", icon: "visa", title: "Visas & documents", text: "The exact papers a country asks for, checked twice.", metric: "Checklist per country", tab: "docs" },
  ] as const;

  return (
    <section className="pt-glass pt-card pt-rooms lg:col-span-2">
      <div className="pt-roomhead">
        <span className="pt-roomic"><Icon name="plane" size={20} /></span>
        <div className="min-w-0">
          <h2 className="pt-h"><T>{"Abroad"}</T></h2>
          <p className="pt-sub"><T>{"Work, study, live and travel outside Rwanda — all in one place, with a written price."}</T></p>
        </div>
      </div>

      <div className="pt-stats">
        <div className="pt-stat"><b className="tnum">{destinations.length}</b><span><T>{"countries we serve"}</T></span></div>
        <div className="pt-stat"><b className="tnum">{workCountries}</b><span><T>{"for work"}</T></span></div>
        <div className="pt-stat"><b className="tnum">{scholarships.length}</b><span><T>{"scholarships tracked"}</T></span></div>
        <div className="pt-stat"><b className="tnum">{openAbroad}</b><span><T>{"open jobs abroad"}</T></span></div>
      </div>

      <div className="pt-svcs">
        {services.map((s) => (
          <button key={s.id} type="button" onClick={() => s.id === "jobs" ? document.getElementById("pt-abroad-jobs")?.scrollIntoView({ behavior: "smooth", block: "start" }) : onExplore(s.tab)} className="pt-svc" data-haptic>
            <span className="pt-svc-ic"><Icon name={s.icon} size={18} /></span>
            <span className="pt-svc-h"><T>{s.title}</T></span>
            <span className="pt-svc-p"><T>{s.text}</T></span>
            <span className="pt-svc-m">{s.metric}</span>
          </button>
        ))}
      </div>

      <div className="pt-roomsub" id="pt-abroad-jobs">
        <h3 className="pt-roomh3"><T>{"Open jobs abroad"}</T></h3>
        <button type="button" className="pt-roommore" data-haptic onClick={() => onPlan("work")}><T>{"Start my work plan"}</T><Icon name="arrow" size={14} /></button>
      </div>
      {jobs === null ? (
        <div className="pt-jobs">{[0, 1].map((i) => <div key={i} className="pt-job pt-job-skel" />)}</div>
      ) : jobs.length === 0 ? (
        <div className="pt-empty">
          <Icon name="globe" size={26} />
          <p className="pt-empty-h"><T>{"No open jobs abroad right now."}</T></p>
          <p className="pt-sub"><T>{"We post a job abroad only after the employer confirms it. Tell us the country you want and we write to you when one fits."}</T></p>
          <button type="button" className="pt-btn mt-2" data-haptic onClick={() => onPlan("work")}><T>{"Start my work plan"}</T><Icon name="arrow" size={16} /></button>
        </div>
      ) : (
        <div className="pt-jobs">{jobs.map((j) => <JobTile key={j.id} job={j} now={now} done={applied(j.id)} onOpenApply={(job) => setApplying(job)} />)}</div>
      )}
      {applying && (
        <ApplyNotice job={{ title: applying.title, employer: applying.employer, city: applying.city, countryCode: applying.country_code, salary: applying.salary_label, deadline: applying.deadline, summary: applying.summary, requirements: applying.requirements, kind: applying.kind, region: applying.region, category: applying.category }} signedIn={true} onClose={() => setApplying(null)} onApply={(extra) => { onApply(applying, extra); }} />
      )}
    </section>
  );
}
