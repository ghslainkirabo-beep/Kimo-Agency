"use client";
import { useEffect, useState } from "react";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { haptic } from "@/lib/haptics";
import { supa, useAccount } from "@/lib/supabase";
import { DAY, toCsv, useStaffData } from "./data";
import { Overview } from "./Overview";
import { ActivityLog, Clients as Jobseekers, Enquiries, Jobs, Reviews, Team } from "./Views";
import { Applications } from "./ApplicationsRoom";
import { PostingStudio } from "./PostingStudio";
import { CvStudio } from "./CvStudio";
import { Clients } from "./Clients";
import { DataCenter, Pipeline, Tasks } from "./Pipeline";
import { CommandBar, Radar, Tools } from "./Radar";

// KIMO staff dashboard (5 Dec 2026, after the CarePath reference video the user sent):
// sidebar workspace, greeting with today's summary, bento of live cards. Real data only, read with each
// staff member's own rights; every change lands in the activity log.

const NAV = [
  { id: "overview", label: "Overview", icon: "home" },
  { id: "radar", label: "Radar", icon: "globe" },
  { id: "clients", label: "Clients", icon: "users" },
  { id: "cases", label: "Cases", icon: "map" },
  { id: "tasks", label: "Follow-ups", icon: "check" },
  { id: "enquiries", label: "Enquiries", icon: "chat" },
  { id: "applications", label: "Applications", icon: "doc" },
  { id: "jobs", label: "Jobs", icon: "work" },
  { id: "posting", label: "Posting studio", icon: "spark" },
  { id: "cvstudio", label: "CV Studio", icon: "doc" },
  { id: "jobseekers", label: "Jobseekers", icon: "study" },
  { id: "reviews", label: "Reviews", icon: "heart" },
] as const;
const MANAGE = [
  { id: "tools", label: "Tools", icon: "doc" },
  { id: "data", label: "Data", icon: "lock" },
  { id: "activity", label: "Activity", icon: "clock" },
  { id: "team", label: "Team", icon: "shield" },
] as const;

export function StaffDashboard() {
  const tx = useT();
  const user = useAccount();
  const { data: d, state, reload } = useStaffData(user?.id);
  const [view, setView] = useState("overview");
  const [focus, setFocus] = useState<number | undefined>();
  const [days, setDays] = useState(() => {
    if (typeof window === "undefined") return 7;
    const ls = localStorage.getItem("kimo-staff-days");
    return ls ? Number(ls) : 7;
  });
  const [filterSaved, setFilterSaved] = useState(false);
  const cmd = useState(false);
  useEffect(() => { const h = location.hash.slice(1); if (h) setView(h); else if (typeof window !== "undefined") { const ls = localStorage.getItem("kimo-staff-view"); if (ls) setView(ls); } }, []);
  useEffect(() => { if (typeof window !== "undefined") { localStorage.setItem("kimo-staff-view", String(view)); } }, [view]);
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("kimo-staff-days", String(days));
    }
    if (!filterSaved) return;
    const t = window.setTimeout(() => setFilterSaved(false), 2200);
    return () => window.clearTimeout(t);
  }, [days, filterSaved]);
  const changeDays = (next: number) => {
    setDays(next);
    setFilterSaved(true);
    haptic("tick");
  };
  const go = (v: string, id?: number) => { setView(v); setFocus(id); haptic("tick"); history.replaceState(null, "", `#${v}`); window.scrollTo({ top: 0 }); };

  if (user === undefined || (user && state === "loading")) return <div className="sd-stage grid min-h-[100svh] place-items-center"><span className="sd-spin" aria-label={tx("Loading")} /></div>;
  if (!user) return <Gate title="Staff sign in" text="This dashboard is for KIMO staff. Sign in with your staff account." cta={<Link href="/join" className="sd-btn sd-btn-blue"><T>{"Sign in"}</T></Link>} />;
  if (state === "not-staff") return <Gate title="Not a staff account" text="You are signed in, but this account is not on the KIMO staff list. Ask an admin to add you." cta={<Link href="/portal/jobseeker" className="sd-btn"><T>{"Go to my account"}</T></Link>} />;
  if (state === "error" || !d) return <Gate title="Could not load" text="Check the connection and try again." cta={<button className="sd-btn sd-btn-blue" onClick={reload}><T>{"Try again"}</T></button>} />;

  const hour = new Date().getHours();
  const hello = hour < 12 ? "Good morning, {n}" : hour < 18 ? "Good afternoon, {n}" : "Good evening, {n}";
  const first = (d.me?.full_name ?? "").split(/\s+/)[0] || "";
  const can = (id: string) => id === "cvstudio" || id === "posting" || d.isAdmin || d.rights.includes(id === "tasks" ? "followups" : id) || (d.rights.length === 0 && id === "overview");
  const nav = NAV.filter((n) => can(n.id));
  const man = MANAGE.filter((n) => can(n.id));
  const items = [...nav, ...man];
  const waiting = d.enquiries.filter((e) => e.status === "new").length;
  const t0 = Date.now(); // eslint-disable-line react-hooks/purity -- the dashboard reads the clock on each render
  const closing = d.jobs.filter((j) => j.published && +new Date(j.deadline) > t0 && +new Date(j.deadline) - t0 < 7 * DAY).length;
  const radarN = d.docs.filter((x) => x.expires_on && x.status !== "not-needed" && +new Date(x.expires_on) - t0 < 30 * DAY).length + d.cases.filter((k) => k.status === "open" && k.due_on && +new Date(k.due_on) < t0).length;
  const badge: Record<string, number> = { radar: radarN, tasks: d.tasks.filter((x) => !x.done_at && +new Date(x.due_at) < t0 && x.assigned_to === d.me?.full_name).length, data: d.requests.filter((r) => r.status === "open").length, enquiries: waiting, applications: d.applications.filter((a) => a.status === "submitted").length, jobs: d.jobs.filter((j) => !j.published).length, reviews: d.reviews.filter((r) => r.status === "pending").length };
  const exportCsv = () => {
    const from = Date.now() - days * DAY;
    const rows = d.enquiries.filter((e) => +new Date(e.created_at) >= from).map(({ details, ...r }) => ({ ...r, details }));
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `kimo-enquiries-${days}d.csv` }); a.click(); URL.revokeObjectURL(url); haptic("success");
  };
  const title = items.find((n) => n.id === view)?.label ?? "Overview";

  return (
    <div className="sd-stage">
      <aside className="sd-side" style={{ overflowY: "auto", overscrollBehavior: "contain" }}>
        <div className="sd-brand"><LogoMark size={34} /><span><b>KIMO SAFARIS</b><small><T>{"Staff workspace"}</T></small></span></div>
        <button className="sd-search" onClick={() => cmd[1](true)}><Icon name="search" size={15} /><span><T>{"Search"}</T></span><kbd>⌘K</kbd></button>
        <p className="sd-sec"><T>{"Workspace"}</T></p>
        <nav className="sd-nav">{nav.map((n) => <button key={n.id} aria-current={view === n.id ? "page" : undefined} onClick={() => go(n.id)}><Icon name={n.icon} size={17} /><span><T>{n.label}</T></span>{badge[n.id] ? <em className="tnum">{badge[n.id]}</em> : null}</button>)}</nav>
        <p className="sd-sec"><T>{"Manage"}</T></p>
        <nav className="sd-nav">{man.map((n) => <button key={n.id} aria-current={view === n.id ? "page" : undefined} onClick={() => go(n.id)}><Icon name={n.icon} size={17} /><span><T>{n.label}</T></span>{badge[n.id] ? <em className="tnum">{badge[n.id]}</em> : null}</button>)}</nav>
        <div className="sd-me">
          <span className="sd-av">{(d.me?.full_name ?? "?").split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase()}</span>
          <span className="min-w-0 flex-1"><b>{d.me?.full_name}</b><small><T>{d.positions.length ? d.positions.join(" · ") : d.me?.role ?? ""}</T></small></span>
          <button aria-label={tx("Sign out")} onClick={async () => { await supa().auth.signOut(); location.href = "/"; }}><Icon name="arrow" size={15} className="rotate-180" /></button>
        </div>
      </aside>

      <CommandBar d={d} go={go} openState={cmd} />
      <main className="sd-main no-enter">
        <header className="sd-top">
          <div>
            <h1>{view === "overview" ? <T vars={{ n: first }}>{hello}</T> : <T>{title}</T>}</h1>
            {view === "overview" && <p><T vars={{ a: waiting, b: closing }}>{waiting === 1 ? (closing === 1 ? "{a} enquiry needs a reply. {b} job closes this week." : "{a} enquiry needs a reply. {b} jobs close this week.") : (closing === 1 ? "{a} enquiries need a reply. {b} job closes this week." : "{a} enquiries need a reply. {b} jobs close this week.")}</T></p>}
          </div>
          <div className="sd-actions">
            <button className="sd-btn sd-cmd-btn" aria-label={tx("Search")} onClick={() => cmd[1](true)}><Icon name="search" size={15} /></button>
            {view === "overview" && <>
              <label className="sd-select"><Icon name="clock" size={14} /><select value={days} onChange={(e) => changeDays(+e.target.value)} aria-label={tx("Time range")}>{[7, 30, 90].map((n) => <option key={n} value={n}>{tx(`Last ${n} days`)}</option>)}</select></label>
            {filterSaved && <span className="sd-chip" data-c="a" aria-live="polite" role="status"><T>{"Filter saved"}</T></span>}
              <button className="sd-btn" onClick={exportCsv}><Icon name="download" size={14} /><T>{"Export"}</T></button>
            </>}
            {view !== "posting" && <button className="sd-btn sd-btn-dark" onClick={() => go("posting")}><Icon name="spark" size={14} /><T>{"Post a job"}</T></button>}
            <ThemeToggle />
          </div>
        </header>
        <div className="sd-pills" role="tablist">{items.map((n) => <button key={n.id} role="tab" aria-selected={view === n.id} onClick={() => go(n.id)}><T>{n.label}</T>{"badge" in n ? null : null}</button>)}</div>

        <div key={view} className="sd-view">
          {view === "overview" && <Overview d={d} days={days} open={go} />}
          {view === "radar" && <Radar d={d} open={go} />}
          {view === "tools" && <Tools d={d} />}
          {view === "clients" && <Clients key={focus ?? "c"} d={d} focus={focus} reload={reload} />}
          {view === "cases" && <Pipeline d={d} open={go} />}
          {view === "tasks" && <Tasks d={d} reload={reload} />}
          {view === "data" && <DataCenter d={d} reload={reload} />}
          {view === "enquiries" && <Enquiries d={d} focus={focus} reload={reload} open={go} />}
          {view === "applications" && <Applications d={d} reload={reload} />}
          {view === "jobs" && <Jobs d={d} reload={reload} />}
          {view === "posting" && <PostingStudio d={d} reload={reload} />}
          {view === "cvstudio" && <CvStudio />}
          {view === "jobseekers" && <Jobseekers d={d} />}
          {view === "reviews" && <Reviews d={d} reload={reload} />}
          {view === "activity" && <ActivityLog d={d} />}
          {view === "team" && <Team d={d} reload={reload} />}
        </div>
      </main>
    </div>
  );
}

function Gate({ title, text, cta }: { title: string; text: string; cta: React.ReactNode }) {
  return (
    <div className="sd-stage grid min-h-[100svh] place-items-center p-6">
      <div className="sd-card max-w-sm text-center">
        <span className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-[#E8F0FA] text-[#0A63B8]"><Icon name="shield" size={22} /></span>
        <h1 className="text-xl font-bold"><T>{title}</T></h1>
        <p className="mt-2 text-[14px] text-[var(--sd-mute)]"><T>{text}</T></p>
        <div className="mt-5 flex justify-center">{cta}</div>
      </div>
    </div>
  );
}
