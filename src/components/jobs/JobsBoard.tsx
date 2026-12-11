"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { sortJobs, useJobs, useNow } from "@/lib/jobs";
import { haptic } from "@/lib/haptics";
import { JobCard } from "./JobCard";

/** How many jobs one screen shows, before the page numbers take over. */
const PER_PAGE = 18;

/** Every job for one region: open ones first with the time left, closed ones after.
 *  Eighteen a screen, with 1 2 3 and arrows to move between the pages. */
export function JobsBoard({ region, limit, compact = false }: { region: "rwanda" | "abroad"; limit?: number; compact?: boolean }) {
  const tx = useT();
  const { jobs, error } = useJobs(region);
  const now = useNow();
  const [q, setQ] = useState("");
  const [showClosed, setShowClosed] = useState(!compact);
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const { open, closed } = useMemo(() => {
    const f = (jobs ?? []).filter((j) => !q || `${j.title} ${j.employer} ${j.category ?? ""} ${j.city ?? ""}`.toLowerCase().includes(q.toLowerCase()));
    return sortJobs(f, now);
  }, [jobs, q, now]);

  const all = useMemo(() => [...open, ...(showClosed ? closed : [])].slice(0, limit ?? 9999), [open, closed, showClosed, limit]);
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const current = Math.min(page, pages);
  const shown = all.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  useEffect(() => { setPage(1); }, [q, showClosed]);

  const goPage = (n: number) => {
    const next = Math.min(Math.max(n, 1), pages);
    if (next === current) return;
    setPage(next);
    haptic("tick");
    const el = topRef.current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 92, behavior: "smooth" });
  };

  if (jobs === null) return <div className="jb-grid">{[0, 1, 2].map((i) => <div key={i} className="jb-card jb-skel" />)}</div>;
  return (
    <div ref={topRef}>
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
        <>
          <div className="jb-grid">{shown.map((j) => <JobCard key={j.id} job={j} now={now} compact={compact} />)}</div>
          {pages > 1 && (
            <nav className="jb-pager" aria-label={tx("Job pages")}>
              <button type="button" className="jb-page-arrow" disabled={current === 1} onClick={() => goPage(current - 1)} aria-label={tx("Previous page")}>‹</button>
              {pages <= 7 ? Array.from({ length: pages }, (_, i) => i + 1) : pageWindow(current, pages).map((n, i) => n === 0
                ? <span key={`gap-${i}`} className="jb-page-gap" aria-hidden>…</span>
                : <button key={n} type="button" className="jb-page" aria-current={n === current ? "page" : undefined} onClick={() => goPage(n)}>{n}</button>
              )}
              <button type="button" className="jb-page-arrow" disabled={current === pages} onClick={() => goPage(current + 1)} aria-label={tx("Next page")}>›</button>
              <span className="jb-page-note tnum">{current} / {pages}</span>
            </nav>
          )}
        </>
      )}
      {!compact && closed.length > 0 && (
        <button type="button" onClick={() => setShowClosed(!showClosed)} className="lv-btn-outline mt-5">{showClosed ? <T>{"Hide closed jobs"}</T> : <T vars={{ n: closed.length }}>{"Show {n} closed jobs"}</T>}</button>
      )}
    </div>
  );
}

/** A short run of page numbers around the open page (0 marks a gap). */
function pageWindow(page: number, pages: number) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: number[] = [1];
  const from = Math.max(2, page - 1), to = Math.min(pages - 1, page + 1);
  if (from > 2) out.push(0);
  for (let n = from; n <= to; n++) out.push(n);
  if (to < pages - 1) out.push(0);
  out.push(pages);
  return out;
}
