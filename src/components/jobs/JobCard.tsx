"use client";
import { useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { timeLeft, type Job } from "@/lib/jobs";
import { haptic } from "@/lib/haptics";
import { ApplyNotice } from "./ApplyNotice";

export function JobCard({ job, now, compact = false }: { job: Job; now: number; compact?: boolean }) {
  const tx = useT();
  const [notice, setNotice] = useState(false);
  const t = timeLeft(job.deadline, now);
  return (
    <article className="jb-card" data-closed={!t.open || undefined} data-soon={t.soon || undefined}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="jb-chip"><span className={`fi fi-${job.country_code} rounded-[2px]`} /> {job.city ? `${job.city}, ` : ""}{job.country_code.toUpperCase()}</span>
        <span className="jb-time" aria-label={tx(t.open ? "Time left" : "Closed")}>
          <Icon name="clock" size={13} />{t.open ? <T vars={{ t: t.text }}>{"{t} left"}</T> : <T vars={{ t: t.text }}>{"Closed {t} ago"}</T>}
        </span>
      </div>
      <h3 className="jb-title">{job.title}</h3>
      <p className="jb-emp">{job.employer}{job.category ? ` · ${job.category}` : ""}{job.kind !== "job" ? ` · ${tx(job.kind)}` : ""}</p>
      {!compact && job.summary && <p className="jb-sum">{job.summary}</p>}
      <div className="jb-foot">
        <span className="text-[12.5px] text-[var(--lv-muted)]">{job.salary_label ? <b className="text-[var(--lv-fg)]">{job.salary_label}</b> : <T>{"Salary on request"}</T>}</span>
        {t.open ? <button type="button" onClick={() => { haptic("tap"); setNotice(true); }} className="lv-btn lv-btn-sm"><T>{"Apply"}</T><Icon name="arrow" size={14} className="-rotate-45" /></button>
          : <span className="jb-closed-tag"><T>{"Closed"}</T></span>}
      </div>
      <p className="jb-by"><Icon name="shield" size={12} /><T vars={{ n: job.posted_by }}>{"Posted by {n}, KIMO staff"}</T>{job.checked_by ? <> · <T vars={{ n: job.checked_by }}>{"checked by {n}"}</T></> : null}</p>
      {notice && <ApplyNotice job={job.title} onClose={() => setNotice(false)} />}
    </article>
  );
}
