"use client";
import { useState } from "react";
import { T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { relocateDocs } from "@/content/pathways";
import { APP_OPEN, APP_STATUS_TEXT, type Application, type AppKind } from "@/lib/applications";

const NEED: Record<AppKind, string[]> = {
  "job-rw": ["CV and a cover letter", "National ID", "Diplomas or certificates the employer asks for", "A phone number the employer can reach"],
  "job-abroad": ["Valid passport (6+ months left)", "CV and a cover letter", "The job contract from the employer", "Police clearance (criminal record certificate)", "Medical certificate, for some countries"],
  "study-abroad": ["Valid passport", "Admission letter from the school", "Proof of money or a sponsor letter", "Diplomas and transcripts", "An English or French test, if the school asks"],
  "live-abroad": relocateDocs.slice(0, 6),
};

const KIND_LABEL: Record<AppKind, string> = {
  "job-rw": "Jobs & gigs in Rwanda",
  "job-abroad": "Jobs abroad",
  "study-abroad": "Study abroad",
  "live-abroad": "Go or live abroad",
};

// One formatter for every row: making a new Intl formatter inside the row cost time on each redraw.
const fmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const day = (iso: string) => fmt.format(new Date(iso));
const appProgress = (s: string): { steps: string[]; current: number } => {
  if (s === "withdrawn") return { steps: ["Submitted", "Withdrawn"], current: 1 };
  if (s === "rejected") return { steps: ["Submitted", "In review", "Not selected"], current: 2 };
  if (s === "not_served") return { steps: ["Submitted", "In review", "Offered", "Not served"], current: 3 };
  const cur = s === "submitted" ? 0 : s === "contacted" || s === "in_progress" ? 1 : s === "offer" ? 2 : s === "served" ? 3 : 0;
  return { steps: ["Submitted", "In review", "Offered", "Served"], current: cur };
};

function Row({ app, onWithdraw, onRestore, onRemove }: {
  app: Application; onWithdraw: (id: string) => void; onRestore: (id: string) => void; onRemove: (id: string) => void;
}) {
  return (
    <li className="pt-app-row">
      <div className="min-w-0">
        <p className="pt-app-h">{app.title}</p>
        <p className="pt-app-sub">
          {app.employer}{app.city ? ` · ${app.city}` : ""} · <T>{"Applied"}</T> {day(app.appliedAt)}
        </p>
        <span className="pt-status mt-1" data-s={APP_OPEN.includes(app.status) ? "submitted" : "withdrawn"}>
          <Icon name={app.status === "submitted" ? "check" : app.status === "withdrawn" || app.status === "rejected" ? "x" : "clock"} size={11} />
          <T>{APP_STATUS_TEXT[app.status] ?? app.status}</T>
        </span>
        <div className="pt-appprog" style={{ marginTop: "0.5rem", gridTemplateColumns: `repeat(${appProgress(app.status).steps.length}, 1fr)` }}>
          {appProgress(app.status).steps.map((s, n) => {
            const prog = appProgress(app.status);
            return (
              <span key={s} data-on={n <= prog.current || undefined} data-now={n === prog.current || undefined} data-terminal={n === prog.steps.length - 1 && (app.status === "rejected" || app.status === "withdrawn" || app.status === "not_served") || undefined} data-violet={app.status === "not_served" && n === prog.steps.length - 1 || undefined}><i /><T>{s}</T></span>
            );
          })}
        </div>
      </div>
      <div className="pt-app-acts">
        {app.url && <a href={app.url} target="_blank" rel="noopener" className="pt-mini"><T>{"Posting"}</T></a>}
        {["submitted", "contacted", "in_progress", "offer"].includes(app.status) &&
          <button type="button" className="pt-mini" data-haptic onClick={() => onWithdraw(app.id)}><T>{"Withdraw"}</T></button>
        }
        {(app.status === "rejected" || app.status === "withdrawn") &&
          <button type="button" className="pt-mini" data-haptic onClick={() => onRestore(app.id)}><T>{"Submit again"}</T></button>
        }
        <button type="button" className="pt-mini pt-mini-danger" data-haptic onClick={() => onRemove(app.id)}><T>{"Delete"}</T></button>
      </div>
    </li>
  );
}

/** My applications: the ones made here in Rwanda, and the ones abroad, with what each one still needs. */
export function ApplicationsRoom({ apps, onWithdraw, onRestore, onRemove, onBrowse, onAbroad, onPlan, onExplore }: {
  apps: Application[];
  onWithdraw: (id: string) => void;
  onRestore: (id: string) => void;
  onRemove: (id: string) => void;
  onBrowse: () => void;
  onAbroad: () => void;
  onPlan: (forWhat: string) => void;
  onExplore: (tab?: string) => void;
}) {
  const [tab, setTab] = useState<AppKind>("job-abroad");
  const rw = apps.filter((a) => a.kind === "job-rw");
  const abroad = apps.filter((a) => a.kind !== "job-rw");
  const shown = apps.filter((a) => a.kind === tab);
  const live = apps.filter((a) => ["submitted", "contacted", "in_progress", "offer"].includes(a.status)).length;
  const served = apps.filter((a) => a.status === "served").length;

  const tabs: AppKind[] = ["job-abroad", "study-abroad", "live-abroad"];

  return (
    <section className="pt-glass pt-card pt-rooms lg:col-span-2">
      <div className="pt-roomhead">
        <span className="pt-roomic"><Icon name="doc" size={20} /></span>
        <div className="min-w-0">
          <h2 className="pt-h"><T>{"My applications"}</T></h2>
          <p className="pt-sub"><T>{"Every job and gig you applied for, in Rwanda and abroad. See what each one needs and what you can do next."}</T></p>
        </div>
      </div>

      <div className="pt-stats">
        <div className="pt-stat"><b className="tnum">{live}</b><span><T>{"still open"}</T></span></div>
        <div className="pt-stat"><b className="tnum">{served}</b><span><T>{"served"}</T></span></div>
        <div className="pt-stat"><b className="tnum">{rw.length}</b><span><T>{"in Rwanda"}</T></span></div>
        <div className="pt-stat"><b className="tnum">{abroad.length}</b><span><T>{"abroad"}</T></span></div>
      </div>

      <div className="pt-subcard">
        <div className="pt-roomsub">
          <div className="min-w-0">
            <h3 className="pt-roomh3"><T>{"Jobs & gigs in Rwanda"}</T></h3>
            <p className="pt-sub"><T>{"You applied here in your account. Withdraw or delete any of them at any time."}</T></p>
          </div>
          <button type="button" className="pt-roommore" data-haptic onClick={onBrowse}><T>{"Find a job"}</T><Icon name="arrow" size={14} /></button>
        </div>
        {rw.length === 0 ? (
          <div className="pt-empty pt-empty-mini">
            <Icon name="work" size={22} />
            <p className="pt-sub text-center"><T>{"No application yet. Open Jobs & gigs in Rwanda and apply in one tap."}</T></p>
            <button type="button" className="pt-btn pt-btn-sm mt-1" data-haptic onClick={onBrowse}><T>{"Open jobs in Rwanda"}</T></button>
          </div>
        ) : (
          <ul className="pt-apps">{rw.map((a) => <Row key={a.id} app={a} onWithdraw={onWithdraw} onRestore={onRestore} onRemove={onRemove} />)}</ul>
        )}
      </div>

      <div className="pt-subcard">
        <div className="pt-roomsub">
          <div className="min-w-0">
            <h3 className="pt-roomh3"><T>{"Abroad applications"}</T></h3>
            <p className="pt-sub"><T>{"Jobs, study and long stays outside Rwanda — each with the papers it needs."}</T></p>
          </div>
          <button type="button" className="pt-roommore" data-haptic onClick={onAbroad}><T>{"Explore abroad"}</T><Icon name="arrow" size={14} /></button>
        </div>

        <div className="pt-abroad-tabs">
          {tabs.map((k) => (
            <button key={k} type="button" className="pt-abroad-tab" aria-pressed={tab === k} onClick={() => setTab(k)} data-haptic>
              <span className="pt-abroad-tab-h"><T>{KIND_LABEL[k]}</T></span>
              <span className="tnum">{apps.filter((a) => a.kind === k).length}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <div className="pt-empty pt-empty-mini">
            <Icon name={tab === "study-abroad" ? "study" : tab === "live-abroad" ? "home" : "globe"} size={22} />
            <p className="pt-sub text-center">
              {tab === "job-abroad" ? <T>{"No job application abroad yet."}</T> : tab === "study-abroad" ? <T>{"No study application abroad yet."}</T> : <T>{"No move-abroad application yet."}</T>}
            </p>
            <button type="button" className="pt-btn pt-btn-sm mt-1" data-haptic onClick={() => tab === "job-abroad" ? onAbroad() : tab === "study-abroad" ? onExplore("study") : onExplore("live")}>
              <T>{tab === "job-abroad" ? "See jobs abroad" : tab === "study-abroad" ? "Study abroad" : "Live abroad"}</T>
              <Icon name="arrow" size={14} />
            </button>
          </div>
        ) : (
          <ul className="pt-apps">{shown.map((a) => <Row key={a.id} app={a} onWithdraw={onWithdraw} onRestore={onRestore} onRemove={onRemove} />)}</ul>
        )}

        <div className="pt-req">
          <p className="pt-tl"><T>{"What this application needs"}</T></p>
          <ul className="grid gap-1">
            {NEED[tab].map((n) => (
              <li key={n}><Icon name="check" size={13} /><span><T>{n}</T></span></li>
            ))}
          </ul>
          <p className="pt-reqnote"><T>{"The embassy or the employer decides. We check your file and tell you plainly if something is missing."}</T></p>
        </div>
      </div>

      {apps.length > 0 && (
        <p className="pt-roomnote"><Icon name="shield" size={12} /><T>{"These applications are saved in your account. They follow you on every device you sign in on."}</T></p>
      )}
    </section>
  );
}
