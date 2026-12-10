"use client";
import { Link, T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { destinations } from "@/content/site";
import { scholarships, relocate } from "@/content/pathways";
import type { Job } from "@/lib/jobs";
import { JobTile } from "./JobsRoom";

/** Abroad: every service that takes a person from Kigali to another country, with real numbers. */
export function AbroadRoom({ jobs, now, applied, onApply }: { jobs: Job[] | null; now: number; applied: (ref: string) => boolean; onApply: (job: Job) => void }) {
  const workCountries = destinations.filter((d) => d.for.includes("work")).length;
  const studyCountries = destinations.filter((d) => d.for.includes("study")).length;
  const openAbroad = (jobs ?? []).filter((j) => +new Date(j.deadline) > now).length;

  const services = [
    { id: "work", icon: "work", title: "Work abroad", text: "Work permits and job contracts we check with the employer.", metric: `${workCountries} countries`, href: "/work" },
    { id: "jobs", icon: "globe", title: "Jobs abroad", text: "Checked jobs, open ones first. Apply here and track every one.", metric: `${openAbroad} open now`, href: "/jobs/abroad" },
    { id: "study", icon: "study", title: "Study abroad", text: "Admission, scholarships and the student visa, step by step.", metric: `${studyCountries} countries · ${scholarships.length} scholarships`, href: "/scholarships" },
    { id: "live", icon: "home", title: "Live or relocate abroad", text: "Residence routes, papers and the official page for each country.", metric: `${relocate.length} country guides`, href: "/relocate" },
    { id: "travel", icon: "umbrella", title: "Vacations abroad", text: "Flights, visas and trips with a written price before you pay.", metric: `${destinations.length} destinations`, href: "/travel" },
    { id: "docs", icon: "visa", title: "Visas & documents", text: "The exact papers a country asks for, checked twice.", metric: "Checklist per country", href: "/documents" },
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
          <Link key={s.id} href={s.href} className="pt-svc" data-haptic>
            <span className="pt-svc-ic"><Icon name={s.icon} size={18} /></span>
            <span className="pt-svc-h"><T>{s.title}</T></span>
            <span className="pt-svc-p"><T>{s.text}</T></span>
            <span className="pt-svc-m">{s.metric}</span>
          </Link>
        ))}
      </div>

      <div className="pt-roomsub">
        <h3 className="pt-roomh3"><T>{"Open jobs abroad"}</T></h3>
        <Link href="/jobs/abroad" className="pt-roommore"><T>{"All jobs abroad"}</T><Icon name="arrow" size={14} /></Link>
      </div>
      {jobs === null ? (
        <div className="pt-jobs">{[0, 1].map((i) => <div key={i} className="pt-job pt-job-skel" />)}</div>
      ) : jobs.length === 0 ? (
        <div className="pt-empty">
          <Icon name="globe" size={26} />
          <p className="pt-empty-h"><T>{"No open jobs abroad right now."}</T></p>
          <p className="pt-sub"><T>{"We post a job abroad only after the employer confirms it. Tell us the country you want and we write to you when one fits."}</T></p>
          <Link href="/plan?for=work" className="pt-btn mt-2"><T>{"Start my work plan"}</T><Icon name="arrow" size={16} /></Link>
        </div>
      ) : (
        <div className="pt-jobs">{jobs.map((j) => <JobTile key={j.id} job={j} now={now} done={applied(j.id)} onApply={onApply} />)}</div>
      )}
    </section>
  );
}
