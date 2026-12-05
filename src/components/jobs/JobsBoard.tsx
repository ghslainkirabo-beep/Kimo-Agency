"use client";
import { useMemo, useState } from "react";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { sortJobs, useJobs, useNow } from "@/lib/jobs";
import { JobCard } from "./JobCard";

/** Every job for one region: open ones first with the time left, closed ones after. */
export function JobsBoard({ region, limit, compact = false }: { region: "rwanda" | "abroad"; limit?: number; compact?: boolean }) {
  const tx = useT();
  const { jobs, error } = useJobs(region);
  const now = useNow();
  const [q, setQ] = useState("");
  const [showClosed, setShowClosed] = useState(!compact);
  const { open, closed } = useMemo(() => {
    const f = (jobs ?? []).filter((j) => !q || `${j.title} ${j.employer} ${j.category ?? ""} ${j.city ?? ""}`.toLowerCase().includes(q.toLowerCase()));
    return sortJobs(f, now);
  }, [jobs, q, now]);
  const shown = [...open, ...(showClosed ? closed : [])].slice(0, limit ?? 999);

  if (jobs === null) return <div className="jb-grid">{[0, 1, 2].map((i) => <div key={i} className="jb-card jb-skel" />)}</div>;
  return (
    <div>
      {!compact && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label className="relative min-w-[16rem] flex-1">
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--lv-muted)]" />
            <span className="sr-only"><T>{"Search jobs"}</T></span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search by job, employer or city")} className="lv-input pl-11" />
          </label>
          <span className="jb-count"><b className="tnum">{open.length}</b> <T>{"open"}</T> · <span className="tnum">{closed.length}</span> <T>{"closed"}</T></span>
        </div>
      )}
      {shown.length === 0 ? (
        <div className="jb-empty">
          <Icon name="work" size={26} />
          <p className="font-display text-lg font-bold">{error ? <T>{"Jobs could not load. Please try again."}</T> : q ? <T>{"No job matches your search."}</T> : <T>{"No open jobs right now."}</T>}</p>
          <p className="text-sm text-[var(--lv-muted)]"><T>{"Our staff post checked jobs here as soon as employers confirm them. Send your plan and we will tell you when one fits."}</T></p>
          <Link href="/plan?for=work" className="lv-btn mt-2"><T>{"Tell me when a job fits"}</T></Link>
        </div>
      ) : (
        <div className="jb-grid">{shown.map((j) => <JobCard key={j.id} job={j} now={now} compact={compact} />)}</div>
      )}
      {!compact && closed.length > 0 && (
        <button type="button" onClick={() => setShowClosed(!showClosed)} className="lv-btn-outline mt-5">{showClosed ? <T>{"Hide closed jobs"}</T> : <T vars={{ n: closed.length }}>{"Show {n} closed jobs"}</T>}</button>
      )}
    </div>
  );
}
