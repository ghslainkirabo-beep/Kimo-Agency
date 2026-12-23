"use client";
import { useMemo, useState } from "react";
import { T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { SERVICES } from "./lifecycle";
import { DAY, PURPOSE, STATUS, ago, type Enquiry, type StaffData } from "./data";
import { seedJobs } from "@/content/jobs";

/** Count up once (hice.ai style). */
function Num({ n, suffix = "" }: { n: number; suffix?: string }) {
  return <span className="sd-num tnum" style={{ ["--n" as string]: n }} data-suffix={suffix}>{n}{suffix}</span>;
}

const gate = (s: Enquiry["status"]) => STATUS.findIndex((x) => x.id === s) + 1;

export function Overview({ d, days, open }: { d: StaffData; days: number; open: (view: string, id?: number) => void }) {
  const now = Date.now(); // eslint-disable-line react-hooks/purity -- a dashboard reads the clock when it renders
  const from = now - days * DAY;
  const inRange = d.enquiries.filter((e) => +new Date(e.created_at) >= from);
  const prev = d.enquiries.filter((e) => +new Date(e.created_at) >= from - days * DAY && +new Date(e.created_at) < from);
  const waiting = d.enquiries.filter((e) => e.status === "new").sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
  const late = waiting.filter((e) => now - +new Date(e.created_at) > DAY);
  const mine = d.me ? d.enquiries.filter((e) => e.assigned_to === d.me!.full_name && !["closed", "served", "not-served"].includes(e.status)) : [];
  const groups = useMemo(() => {
    const g = new Map<string, Enquiry[]>();
    d.enquiries.filter((e) => !["closed", "served", "not-served"].includes(e.status)).forEach((e) => { const k = e.purpose ?? e.kind; g.set(k, [...(g.get(k) ?? []), e]); });
    return [...g.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [d.enquiries]);
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  // flow
  const nNew = d.enquiries.filter((e) => e.status === "new").length;
  const nWork = d.enquiries.filter((e) => e.status === "contacted" || e.status === "in-progress" || e.status === "offer").length;
  const nClosed = inRange.filter((e) => e.status === "closed" || e.status === "served" || e.status === "not-served").length;
  const flowMax = Math.max(1, nNew, nWork, nClosed);

  // jobs gauge: the jobs jobseekers see = the KIMO list in the code + the database rows (SAMPLE rows hidden on the site)
  const allJobs = [...seedJobs("rwanda", now), ...seedJobs("abroad", now), ...d.jobs.filter((j) => !/^SAMPLE\s*·/i.test(j.title))];
  const open3 = allJobs.filter((j) => j.published && +new Date(j.deadline) > now);
  const soon = open3.filter((j) => +new Date(j.deadline) - now < 3 * DAY);
  const ok = open3.length - soon.length;
  const closedR = allJobs.filter((j) => +new Date(j.deadline) <= now && +new Date(j.deadline) >= from);
  const drafts = d.jobs.filter((j) => !j.published && !/^SAMPLE\s*·/i.test(j.title));
  const gTotal = Math.max(1, ok + soon.length + closedR.length);

  // received per day
  const series = useMemo(() => {
    const n = Math.min(days, 30);
    return Array.from({ length: n }, (_, i) => {
      const start = new Date(now - (n - 1 - i) * DAY); start.setHours(0, 0, 0, 0);
      const end = +start + DAY;
      return { day: start, n: d.enquiries.filter((e) => +new Date(e.created_at) >= +start && +new Date(e.created_at) < end).length };
    });
  }, [d.enquiries, days, now]);
  const sMax = Math.max(1, ...series.map((s) => s.n));
  const pts = series.map((s, i) => [i / Math.max(1, series.length - 1) * 100, 38 - s.n / sMax * 32] as const);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
  const [hover, setHover] = useState<number | null>(null);
  const change = prev.length ? Math.round((inRange.length - prev.length) / prev.length * 100) : null;

  // replied rate
  const replied = inRange.filter((e) => e.status !== "new").length;
  const rate = inRange.length ? Math.round(replied / inRange.length * 100) : 0;

  const first = waiting[0];
  return (
    <div className="sd-bento">
      {/* my queue */}
      <section className="sd-card sd-queue" style={{ ["--i" as string]: 0 }}>
        <header className="sd-card-h"><h2><T>{"Waiting for a reply"}</T></h2><button onClick={() => open("enquiries")} className="sd-link"><T>{"View all"}</T><Icon name="arrow" size={13} /></button></header>
        {first ? (
          <button className="sd-hero" onClick={() => { open("enquiries", first.id); haptic("tap"); }}>
            <span className="sd-hero-rail"><span>{waiting.length > 1 ? `+${waiting.length - 1}` : "1"}</span></span>
            <span className="sd-hero-in">
              <span className="flex items-start justify-between gap-2"><span><b>{first.name}</b><small>{PURPOSE[first.purpose ?? first.kind] ?? first.kind}{first.destination ? ` · ${first.destination}` : ""}</small></span>{late.includes(first) && <span className="sd-urgent"><T>{"Late"}</T></span>}</span>
              <span className="sd-gates" aria-label={`${gate(first.status)} / ${STATUS.length}`}>{STATUS.map((s, i) => <i key={s.id} data-on={i < gate(first.status) || undefined} />)}</span>
              <span className="flex justify-between text-[11.5px] text-[var(--sd-mute)]"><span>{first.ref ?? `#${first.id}`}</span><span><T vars={{ t: ago(first.created_at, now) }}>{"waiting {t}"}</T></span></span>
            </span>
          </button>
        ) : <p className="sd-empty"><T>{"Nobody is waiting. Every enquiry has an answer."}</T></p>}
        <div className="sd-row"><span><Icon name="users" size={15} /><T>{"Assigned to you"}</T></span><b className="tnum">{mine.length}</b></div>
        <ul className="sd-groups">
          {groups.map(([k, list]) => (
            <li key={k}>
              <button onClick={() => { setOpenGroup(openGroup === k ? null : k); haptic("tick"); }} aria-expanded={openGroup === k}>
                <Icon name="arrow" size={12} className="sd-chev" /><span><T>{PURPOSE[k] ?? k}</T></span><b className="tnum">{list.length}</b>
              </button>
              {openGroup === k && <ul className="sd-sub">{list.slice(0, 6).map((e) => <li key={e.id}><button onClick={() => open("enquiries", e.id)}><span>{e.name}</span><span className="tnum">{ago(e.created_at, now)}</span></button></li>)}</ul>}
            </li>
          ))}
        </ul>
        {late.length > 0 && (
          <button className="sd-hint" onClick={() => open("enquiries")}><Icon name="clock" size={15} /><span><b><T vars={{ n: late.length }}>{late.length === 1 ? "{n} enquiry waited more than a day" : "{n} enquiries waited more than a day"}</T></b><small><T>{"Reply to these first"}</T></small></span><span className="sd-link"><T>{"Review"}</T></span></button>
        )}
      </section>

      {/* flow */}
      <section className="sd-card sd-flow" style={{ ["--i" as string]: 1 }}>
        <header className="sd-card-h"><h2><T>{"Enquiry flow"}</T></h2><button onClick={() => open("enquiries")} className="sd-link"><T>{"View details"}</T></button></header>
        <p className="sd-big"><Num n={nNew + nWork} /><small><T>{"open enquiries"}</T></small></p>
        <div className="sd-bars">
          {[{ k: "New", n: nNew, c: "a" }, { k: "In progress", n: nWork, c: "b" }, { k: "Closed", n: nClosed, c: "c" }].map((b, i) => (
            <div key={b.k}><span className="sd-bar" data-c={b.c} style={{ ["--h" as string]: `${Math.max(6, b.n / flowMax * 100)}%`, ["--i" as string]: i }}><em className="tnum">{b.n}</em></span><small><T>{b.k}</T></small></div>
          ))}
        </div>
      </section>

      {/* jobs gauge */}
      <section className="sd-card sd-jobs" style={{ ["--i" as string]: 2 }}>
        <header className="sd-card-h"><h2><T>{"Jobs"}</T></h2><button onClick={() => open("jobs")} className="sd-link"><T>{"Manage"}</T></button></header>
        <Gauge parts={[ok / gTotal, soon.length / gTotal, closedR.length / gTotal]} center={open3.length} />
        <p className="sd-legend"><span data-c="a" /><T vars={{ n: ok }}>{"Open {n}"}</T><span data-c="b" /><T vars={{ n: soon.length }}>{"Closing soon {n}"}</T><span data-c="c" /><T vars={{ n: closedR.length }}>{"Closed {n}"}</T></p>
        {drafts.length > 0 && <button onClick={() => open("jobs")} className="sd-pill"><T vars={{ n: drafts.length }}>{drafts.length === 1 ? "{n} draft to check" : "{n} drafts to check"}</T><Icon name="arrow" size={13} /></button>}
      </section>

      {/* received */}
      <section className="sd-card sd-recv" style={{ ["--i" as string]: 3 }}>
        <header className="sd-card-h"><h2><T>{"Enquiries received"}</T></h2></header>
        <div className="sd-line" onPointerLeave={() => setHover(null)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.round((e.clientX - r.left) / r.width * (series.length - 1))); }}>
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden><path d={path} className="sd-path" /></svg>
          {hover !== null && series[hover] && <span className="sd-tip" style={{ left: `${pts[hover][0]}%`, top: `${pts[hover][1] / 40 * 100}%` }}><b className="tnum">{series[hover].n}</b> {series[hover].day.toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>}
        </div>
        <p className="sd-big"><Num n={inRange.length} /><small>{change === null ? <T vars={{ d: days }}>{"in {d} days"}</T> : <span data-up={change >= 0 || undefined} className="sd-delta">{change >= 0 ? "▲" : "▼"} {Math.abs(change)}% <T>{"vs before"}</T></span>}</small></p>
      </section>

      {/* client care: today's follow-ups and every lifecycle */}
      {d.crm && (() => {
        const end = new Date(now); end.setHours(23, 59, 59, 999);
        const due = d.tasks.filter((x) => !x.done_at && +new Date(x.due_at) <= +end && x.assigned_to === d.me?.full_name);
        const openCases = d.cases.filter((k) => k.status === "open");
        const maxN = Math.max(1, ...SERVICES.map((s) => openCases.filter((k) => k.service === s.id).length));
        return (
          <>
            <section className="sd-card sd-fu" style={{ ["--i" as string]: 3 }}>
                <header className="sd-card-h"><h2><T>{"Your follow-ups today"}</T> <span className="sd-chip tnum">{due.length}</span></h2><button onClick={() => open("tasks")} className="sd-link"><T>{"All"}</T><Icon name="arrow" size={13} /></button></header>
                {due.length === 0 ? <p className="sd-empty"><T>{"Nothing due. Plan follow-ups from a client card."}</T></p> : (
                  <ul className="sd-rows">{due.slice(0, 6).map((x) => <li key={x.id}><button onClick={() => x.client_id ? open("clients", x.client_id) : open("tasks")}><span className="sd-dot" data-s={+new Date(x.due_at) < now ? "new" : "contacted"} /><span className="min-w-0 flex-1"><b>{x.title}</b><small>{d.clients.find((c) => c.id === x.client_id)?.name ?? ""}</small></span><span className="sd-when tnum" data-soon={+new Date(x.due_at) < now || undefined}>{new Date(x.due_at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span></button></li>)}</ul>
                )}
            </section>
            <section className="sd-card sd-cs" style={{ ["--i" as string]: 6 }}>
                <header className="sd-card-h"><h2><T>{"Open cases by service"}</T> <span className="sd-chip tnum">{openCases.length}</span></h2><button onClick={() => open("cases")} className="sd-link"><T>{"Board"}</T><Icon name="arrow" size={13} /></button></header>
                <ul className="sd-hbars">{SERVICES.map((s, i) => { const n = openCases.filter((k) => k.service === s.id).length; return (
                  <li key={s.id}><span><T>{s.label}</T></span><i style={{ ["--w" as string]: `${n / maxN * 100}%`, ["--i" as string]: i }} /><b className="tnum">{n}</b></li>
                ); })}</ul>
            </section>
          </>
        );
      })()}

      {/* replied */}
      <section className="sd-card sd-blue" style={{ ["--i" as string]: 4 }}>
        <header className="sd-card-h"><h2><T>{"Answered"}</T></h2></header>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="sd-area" aria-hidden><path d={`${path} L100 40 L0 40 Z`} /></svg>
        <p className="sd-big"><Num n={rate} suffix="%" /><small><T vars={{ a: replied, b: inRange.length }}>{"{a} of {b} have a reply"}</T></small></p>
      </section>
    </div>
  );
}

function Gauge({ parts, center }: { parts: number[]; center: number }) {
  const r = 42, C = Math.PI * r;
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((s, x) => s + x, 0));
  return (
    <div className="sd-gauge">
      <svg viewBox="0 0 100 56" aria-hidden>
        <path d="M8 50a42 42 0 0 1 84 0" className="sd-g-track" />
        {parts.map((p, i) => p <= 0 ? null : <path key={i} d="M8 50a42 42 0 0 1 84 0" className="sd-g-seg" data-c={"abc"[i]} style={{ strokeDasharray: `${Math.max(0, p * C - 3)} ${C}`, strokeDashoffset: -starts[i] * C, ["--i" as string]: i }} />)}
      </svg>
      <span className="sd-g-num"><Num n={center} /><small><T>{"open jobs"}</T></small></span>
    </div>
  );
}
