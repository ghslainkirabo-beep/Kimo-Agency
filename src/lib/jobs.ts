"use client";
import { useEffect, useState } from "react";
import { seedJobs } from "@/content/jobs";

export type Job = {
  id: string; title: string; employer: string; region: "rwanda" | "abroad"; country_code: string; city: string | null;
  category: string | null; kind: string; summary: string | null; requirements: string | null; salary_label: string | null;
  apply_url: string | null; apply_email: string | null; deadline: string; created_at: string; posted_by: string; checked_by: string | null; published?: boolean;
};

/** Uploaded job photos saved in the job text ("Photos: url; url."). */
export function jobPhotos(requirements?: string | null): string[] {
  if (!requirements) return [];
  const m = requirements.match(/Photos:\s*(.+)$/);
  if (!m) return [];
  return m[1].split(";").map((s) => s.trim().replace(/\.$/, "")).filter((s) => /^https?:\/\//.test(s));
}

/** Open jobs first (soonest deadline first), closed jobs after (most recently closed first). */
export function sortJobs(list: Job[], now = Date.now()) {
  const open = list.filter((j) => +new Date(j.deadline) > now).sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline));
  const closed = list.filter((j) => +new Date(j.deadline) <= now).sort((a, b) => +new Date(b.deadline) - +new Date(a.deadline));
  return { open, closed, all: [...open, ...closed] };
}

/** Plain words for the time left: "3 days 4 h left", "5 h 12 min left", "Closed 2 days ago". */
export function timeLeft(deadline: string, now = Date.now()) {
  const ms = +new Date(deadline) - now, a = Math.abs(ms);
  const d = Math.floor(a / 864e5), h = Math.floor((a % 864e5) / 36e5), m = Math.floor((a % 36e5) / 6e4);
  const span = d > 0 ? `${d} day${d === 1 ? "" : "s"}${d < 7 && h ? ` ${h} h` : ""}` : h > 0 ? `${h} h ${m} min` : `${m} min`;
  return { open: ms > 0, soon: ms > 0 && ms < 3 * 864e5, text: ms > 0 ? span : span, ms };
}

// The rows staff add are kept for a minute, so the account and the jobs page do not ask again
// for the same list when someone moves between them.
const liveRows: Partial<Record<"rwanda" | "abroad", { rows: Job[]; at: number }>> = {};
const LIVE_FOR = 60_000;

/** Published jobs for one region: the jobs KIMO writes in the code, plus the rows staff add.
 *  Rows named "SAMPLE · …" are preview rows from the first test, so they stay out of the list.
 *  The jobs in the code show at once; the rows from the database join them when they arrive. */
export function useJobs(region: "rwanda" | "abroad") {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    // Show the jobs in the code at once — no wait for the network.
    const kept = liveRows[region];
    setJobs(kept ? [...kept.rows, ...seedJobs(region)] : seedJobs(region));
    if (kept && Date.now() - kept.at < LIVE_FOR) return () => { live = false; };
    // The jobs in the code are already on screen. The database library is big, so it loads
    // when the browser is free; the rows staff add join the list a moment later.
    let timer: number | undefined;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const start = () => {
      import("@/lib/supabase").then(({ supa }) => supa().from("jobs").select("*").eq("region", region).order("deadline", { ascending: true }).limit(200))
        .then(({ data, error: e }) => {
          if (!live) return;
          setError(!!e);
          const rows = ((data as Job[]) ?? []).filter((j) => !/^SAMPLE\s*·/i.test(j.title));
          liveRows[region] = { rows, at: Date.now() };
          setJobs([...rows, ...seedJobs(region)]);
        })
        .catch(() => { if (live) setError(true); });
    };
    if (w.requestIdleCallback) timer = w.requestIdleCallback(start, { timeout: 2500 });
    else timer = window.setTimeout(start, 900);
    return () => {
      live = false;
      if (timer !== undefined) { if (w.cancelIdleCallback) w.cancelIdleCallback(timer); else window.clearTimeout(timer); }
    };
  }, [region]);
  return { jobs, error };
}

/** A clock that ticks once a minute (for countdowns). */
export function useNow(every = 60000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), every); return () => clearInterval(id); }, [every]);
  return now;
}
