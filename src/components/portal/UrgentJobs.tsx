"use client";
import { useEffect, useRef, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { jobPhoto } from "@/content/jobs";
import { timeLeft, type Job } from "@/lib/jobs";

/** Jobs that close today or tomorrow: 2 days or less. */
const URGENT = 2 * 864e5;

/**
 * iPhone-style notifications for the Rwanda jobs that are open right now.
 * Swipe up with two fingers on a touchpad, scroll with the mouse, or use the
 * two small buttons at the lower left. The stack shows on phones and tablets.
 */
export function UrgentJobs({ jobs, now, onOpen, side = false }: { jobs: Job[] | null; now: number; onOpen: () => void; side?: boolean }) {
  const tx = useT();
  const [front, setFront] = useState(0);
  const lock = useRef(0);
  const drag = useRef<{ y: number } | null>(null);
  const stack = useRef<HTMLDivElement>(null);

  const open = (jobs ?? []).filter((j) => +new Date(j.deadline) > now);
  const urgent = open
    .filter((j) => +new Date(j.deadline) - now <= URGENT)
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline));
  // If no job closes in 2 days, show the jobs that close first, with their real time left.
  const list = urgent.length ? urgent : [...open].sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline)).slice(0, 3);
  const len = list.length;

  const step = (d: number) => {
    if (!len) return;
    haptic("tick");
    setFront((f) => (d > 0 ? (f >= len - 1 ? 0 : f + 1) : Math.max(0, f - 1)));
  };

  // The mouse wheel and a two-finger swipe on a touchpad both send wheel events.
  useEffect(() => {
    const el = stack.current;
    if (!el || !len) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      const t = Date.now();
      if (t - lock.current < 340) return;
      lock.current = t;
      haptic("tick");
      const d = e.deltaY > 0 ? 1 : -1;
      setFront((f) => (d > 0 ? (f >= len - 1 ? 0 : f + 1) : Math.max(0, f - 1)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [len]);

  return (
    <section className={`pt-glass pt-card pt-urgent${side ? " pt-urgent-side" : ""}`} aria-label={tx("Urgent jobs in Rwanda")}>
      <div className="pt-urgent-head">
        <p className="pt-urgent-kicker"><i className="pt-urgent-dot" aria-hidden /><T>{"Urgent in Rwanda"}</T></p>
        <h2 className="pt-h">{urgent.length ? <T>{"Open today and tomorrow"}</T> : <T>{"Open now in Rwanda"}</T>}</h2>
        <p className="pt-urgent-sub">
          {urgent.length
            ? <T vars={{ n: urgent.length }}>{"{n} jobs close in 2 days or less."}</T>
            : <T>{"No job closes today or tomorrow. These close first."}</T>}
        </p>
        <button type="button" className="pt-urgent-all" data-haptic onClick={onOpen}><T>{"All jobs"}</T><Icon name="arrow" size={14} /></button>
      </div>

      {len === 0 ? (
        <p className="pt-urgent-empty"><T>{"New jobs land here as soon as our team checks them."}</T></p>
      ) : (
        <>
          <div
            ref={stack}
            className="pt-ustack"
            onPointerDown={(e) => { drag.current = { y: e.clientY }; }}
            onPointerUp={(e) => {
              const d = drag.current;
              drag.current = null;
              if (!d) return;
              const dy = e.clientY - d.y;
              if (dy < -30) step(1);
              else if (dy > 30) step(-1);
            }}
            onPointerCancel={() => { drag.current = null; }}
          >
            {list.map((j, i) => {
              const pos = i - front;
              if (pos > 2 || pos < -1) return null;
              const ms = +new Date(j.deadline) - now;
              const t = timeLeft(j.deadline, now);
              const soon = pos === 0;
              return (
                <article key={j.id} className="pt-unote" data-pos={pos} aria-hidden={!soon || undefined}>
                  <span className="pt-unote-ic" aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element -- small job photo */}
                    <img src={`/jobs/job-${jobPhoto(j.title, j.category)}.webp`} alt="" loading="lazy" decoding="async" />
                  </span>
                  <div className="pt-unote-body">
                    <p className="pt-unote-top">
                      <span className="pt-unote-app">KIMO Jobs</span>
                      <span className="pt-unote-when" data-hot={ms < 12 * 36e5 || undefined}>
                        {ms < 12 * 36e5 ? <T>{"Today"}</T> : ms < 36 * 36e5 ? <T>{"Tomorrow"}</T> : <T vars={{ t: t.text }}>{"{t} left"}</T>}
                      </span>
                    </p>
                    <h3 className="pt-unote-h">{j.title}</h3>
                    <p className="pt-unote-sub">{j.employer}{j.city ? ` · ${j.city}` : ""}</p>
                    <p className="pt-unote-foot">
                      <span className="pt-unote-pay">{j.salary_label || <T>{"Salary on request"}</T>}</span>
                      <button type="button" className="pt-unote-go" data-haptic onClick={onOpen} aria-label={tx("See this job")}>
                        <T>{"Open"}</T><Icon name="arrow" size={12} />
                      </button>
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="pt-uedge">
            <button type="button" className="pt-uedge-btn" onClick={() => step(-1)} disabled={front === 0} aria-label={tx("Previous job")}>
              <Icon name="chevron" size={15} className="pt-uedge-up" />
            </button>
            <button type="button" className="pt-uedge-btn" onClick={() => step(1)} aria-label={tx("Next job")}>
              <Icon name="chevron" size={15} className="pt-uedge-down" />
            </button>
            <span className="pt-uedge-n tnum">{front + 1} / {len}</span>
            <span className="pt-uedge-hint"><T>{"Swipe up"}</T></span>
          </div>
        </>
      )}
    </section>
  );
}
