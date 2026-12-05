"use client";
import { useEffect, useState, type FormEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa } from "@/lib/supabase";
import { DAY, ago, toCsv, type StaffData } from "./data";
import { SERVICES, svc } from "./lifecycle";
import { Setup, TaskList, useWrite } from "./Clients";

/** Every open case on its lifecycle step, one service at a time (Rwanda, abroad or both). */
export function Pipeline({ d, open }: { d: StaffData; open: (view: string, id?: number) => void }) {
  const tx = useT();
  const [service, setService] = useState("study");
  const [region, setRegion] = useState<"all" | "rwanda" | "abroad">("all");
  const [mine, setMine] = useState(false);
  if (!d.crm) return <Setup />;
  const sv = svc(service);
  const cases = d.cases.filter((k) => k.service === service && k.status === "open" && (region === "all" || k.region === region) && (!mine || k.assigned_to === d.me?.full_name));
  const name = (id: number) => d.clients.find((c) => c.id === id)?.name ?? "—";
  const now = Date.now(); // eslint-disable-line react-hooks/purity
  return (
    <div className="grid gap-4">
      <div className="sd-svc" role="tablist">
        {SERVICES.map((s) => { const n = d.cases.filter((k) => k.service === s.id && k.status === "open").length; return (
          <button key={s.id} role="tab" aria-selected={service === s.id} onClick={() => { setService(s.id); haptic("tick"); }}><span><T>{s.label}</T></span><b className="tnum">{n}</b></button>
        ); })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="sd-seg !mb-0">{(["all", "rwanda", "abroad"] as const).map((r) => <button key={r} aria-selected={region === r} onClick={() => setRegion(r)}><T>{r === "all" ? "All" : r === "rwanda" ? "In Rwanda" : "Abroad"}</T></button>)}</div>
        <label className="flex items-center gap-1.5 text-[12.5px] text-[var(--sd-mute)]"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /><T>{"Only mine"}</T></label>
        <p className="ml-auto text-[12.5px] text-[var(--sd-mute)]"><T vars={{ n: cases.length }}>{"{n} open"}</T></p>
      </div>
      <div className="sd-board" style={{ ["--n" as string]: sv.steps.length }}>
        {sv.steps.map((step, i) => {
          const here = cases.filter((k) => k.stage === i);
          return (
            <section key={step} className="sd-col">
              <header><span className="tnum">{i + 1}</span><b><T>{step}</T></b><em className="tnum">{here.length}</em></header>
              {here.map((k) => {
                const stale = now - +new Date(k.updated_at) > 7 * DAY;
                const docs = d.docs.filter((x) => x.case_id === k.id);
                const missing = docs.filter((x) => x.status === "needed" || x.status === "expired").length;
                return (
                  <button key={k.id} className="sd-tile" onClick={() => open("clients", k.client_id)}>
                    <b>{name(k.client_id)}</b>
                    <small>{k.destination ?? (k.region === "rwanda" ? tx("Rwanda") : "")}{k.assigned_to ? ` · ${k.assigned_to}` : ""}</small>
                    <span className="flex flex-wrap gap-1">
                      {missing > 0 && <i className="sd-tag" data-c="b"><T vars={{ n: missing }}>{"{n} docs missing"}</T></i>}
                      {stale && <i className="sd-tag" data-c="c"><T vars={{ t: ago(k.updated_at, now) }}>{"quiet {t}"}</T></i>}
                      {k.due_on && <i className="sd-tag"><T vars={{ d: new Date(k.due_on).toLocaleDateString(undefined, { day: "numeric", month: "short" }) }}>{"by {d}"}</T></i>}
                    </span>
                  </button>
                );
              })}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** Follow-ups for everyone: late first, then today, then later. */
export function Tasks({ d, reload }: { d: StaffData; reload: () => void }) {
  const [who, setWho] = useState<"mine" | "all">("mine");
  if (!d.crm) return <Setup />;
  const now = Date.now(); // eslint-disable-line react-hooks/purity
  const end = new Date(); end.setHours(23, 59, 59, 999);
  const list = d.tasks.filter((t) => who === "all" || t.assigned_to === d.me?.full_name);
  const late = list.filter((t) => !t.done_at && +new Date(t.due_at) < now);
  const today = list.filter((t) => !t.done_at && +new Date(t.due_at) >= now && +new Date(t.due_at) <= +end);
  const later = list.filter((t) => !t.done_at && +new Date(t.due_at) > +end);
  const done = list.filter((t) => t.done_at && now - +new Date(t.done_at) < 7 * DAY);
  const name = (id: number) => d.clients.find((c) => c.id === id)?.name;
  return (
    <div className="grid gap-4">
      <div className="sd-seg !mb-0 w-fit">{(["mine", "all"] as const).map((w) => <button key={w} aria-selected={who === w} onClick={() => setWho(w)}><T>{w === "mine" ? "Mine" : "Everyone"}</T></button>)}</div>
      {([["Late", late], ["Today", today], ["Later", later], ["Done this week", done]] as const).map(([h, l]) => (
        <section key={h} className="sd-card"><header className="sd-card-h"><h2><T>{h}</T> <span className="sd-chip tnum" data-s={h === "Late" && l.length ? "lost" : undefined}>{l.length}</span></h2></header>
          <TaskList tasks={[...l]} reload={reload} now={now} showClient={name} /></section>
      ))}
    </div>
  );
}

const TABLES = [
  { id: "enquiries", what: "Website forms: plan my journey, contact, fare requests", personal: true, keep: "2 years after the last contact" },
  { id: "clients", what: "Customers, employers and partners we serve", personal: true, keep: "5 years after the last case closes" },
  { id: "cases", what: "Each service a client gets, on its lifecycle step", personal: false, keep: "with the client" },
  { id: "case_notes", what: "Calls, WhatsApp, meetings and step changes", personal: true, keep: "with the client" },
  { id: "case_docs", what: "Which documents are needed, seen or verified (status only, no files)", personal: false, keep: "with the client" },
  { id: "tasks", what: "Follow-ups for staff", personal: false, keep: "1 year" },
  { id: "data_requests", what: "Requests to see, fix or erase personal data", personal: true, keep: "5 years (proof we answered)" },
  { id: "jobs", what: "Job posts (Rwanda and abroad), two-person checked", personal: false, keep: "always (closed jobs stay filed)" },
  { id: "jobseeker_profiles", what: "Accounts jobseekers fill in themselves (read only for staff)", personal: true, keep: "until the person deletes their account" },
  { id: "reviews", what: "Client reviews, shown only once approved", personal: true, keep: "while published" },
  { id: "activity", what: "Who did what and when. Written by the database, cannot be edited", personal: false, keep: "always" },
] as const;

/** Data: what we keep, how much, export, and the data-rights requests (Law 058/2021). */
export function DataCenter({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const { run, err, busy } = useWrite(reload);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [adding, setAdding] = useState(false);
  const admin = d.me?.role === "admin" || d.me?.role === "manager";
  useEffect(() => {
    if (!d.crm) return;
    supa().rpc("staff_table_counts").then(({ data }) => { if (data) setCounts(Object.fromEntries((data as { tbl: string; n: number }[]).map((r) => [r.tbl, Number(r.n)]))); });
  }, [d.crm, d.clients.length, d.enquiries.length]);
  /** Everything we keep about one person, for a "see my data" request. */
  const exportClient = (id: number) => {
    const c = d.clients.find((x) => x.id === id); if (!c) return;
    const cs = d.cases.filter((k) => k.client_id === id);
    const rows = [
      ...Object.entries(c).map(([k, v]) => ({ section: "client", field: k, value: Array.isArray(v) ? v.join(", ") : v })),
      ...cs.map((k) => ({ section: "case", field: k.service, value: `step ${k.stage + 1} · ${k.status} · ${k.destination ?? ""}` })),
      ...d.docs.filter((x) => cs.some((k) => k.id === x.case_id)).map((x) => ({ section: "document", field: x.name, value: x.status })),
      ...d.notes.filter((n) => n.client_id === id).map((n) => ({ section: "timeline", field: n.at, value: n.body })),
    ];
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `kimo-client-${id}.csv` }).click(); URL.revokeObjectURL(url); haptic("success");
  };
  const local: Record<string, unknown[]> = { enquiries: d.enquiries, clients: d.clients, cases: d.cases, case_notes: d.notes, case_docs: d.docs, tasks: d.tasks, data_requests: d.requests, jobs: d.jobs, jobseeker_profiles: d.profiles, reviews: d.reviews, activity: d.activity };
  const exp = (id: string) => {
    const rows = (local[id] ?? []) as Record<string, unknown>[];
    const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `kimo-${id}-${new Date().toISOString().slice(0, 10)}.csv` }).click(); URL.revokeObjectURL(url); haptic("success");
  };
  const now = Date.now(); // eslint-disable-line react-hooks/purity
  const addReq = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) || "").trim() || null;
    if (await run(supa().from("data_requests").insert({ name: s("name"), contact: s("contact"), kind: s("kind"), detail: s("detail"), client_id: Number(s("client")) || null }))) setAdding(false);
  };
  return (
    <div className="grid gap-4">
      {!d.crm && <Setup />}
      <section className="sd-card">
        <header className="sd-card-h"><h2><T>{"What we keep"}</T></h2><span className="sd-chip"><T>{"Supabase · protected by row-level security"}</T></span></header>
        <div className="sd-tablewrap"><table className="sd-table">
          <thead><tr><th><T>{"Table"}</T></th><th><T>{"What it holds"}</T></th><th className="text-right"><T>{"Rows"}</T></th><th><T>{"Keep for"}</T></th><th /></tr></thead>
          <tbody>{TABLES.map((t) => (
            <tr key={t.id}><td><code>{t.id}</code>{t.personal && <span className="sd-tag ml-1.5" data-c="b"><T>{"personal"}</T></span>}</td><td><T>{t.what}</T></td>
              <td className="tnum text-right">{counts?.[t.id] ?? (local[t.id]?.length ?? "—")}</td><td className="text-[var(--sd-mute)]"><T>{t.keep}</T></td>
              <td className="text-right">{admin && <button className="sd-link" onClick={() => exp(t.id)}><Icon name="download" size={12} />CSV</button>}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="mt-3 text-[12.5px] text-[var(--sd-mute)]"><T>{"Exports are for admins and managers only and contain personal data: keep them on the office PC, never in WhatsApp or email. Nothing is deleted from the website; erasing a person is done from their client card by an admin and is logged."}</T></p>
      </section>

      <section className="sd-card">
        <header className="sd-card-h"><h2><T>{"Data-rights requests"}</T> <span className="sd-chip tnum">{d.requests.filter((r) => r.status === "open").length}</span></h2>
          <button className="sd-link" onClick={() => setAdding(!adding)}><T>{adding ? "Cancel" : "Log a request"}</T></button></header>
        <p className="mb-3 text-[12.5px] text-[var(--sd-mute)]"><T>{"Anyone can ask to see, correct or erase their data, or to stop being contacted. Answer within 30 days."}</T></p>
        {err && <p role="alert" className="sd-note sd-note-err mb-2">{err}</p>}
        {adding && <form onSubmit={addReq} className="sd-form mb-3">
          <label className="sd-f"><span><T>{"Name"}</T> *</span><input name="name" required minLength={2} /></label>
          <label className="sd-f"><span><T>{"Phone or email"}</T></span><input name="contact" /></label>
          <label className="sd-f"><span><T>{"They want to"}</T></span><select name="kind">{[["access", "See their data"], ["correct", "Correct their data"], ["erase", "Erase their data"], ["stop-contact", "Stop being contacted"]].map(([v, l]) => <option key={v} value={v}>{tx(l)}</option>)}</select></label>
          <label className="sd-f"><span><T>{"Client (if known)"}</T></span><select name="client" defaultValue=""><option value="">—</option>{d.clients.filter((c) => !c.erased_at).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="sd-f sm:col-span-2"><span><T>{"Details"}</T></span><textarea name="detail" rows={2} /></label>
          <div className="sm:col-span-2"><button className="sd-btn sd-btn-blue" disabled={busy}><T>{"Save"}</T></button></div>
        </form>}
        {d.requests.length === 0 ? <p className="sd-empty"><T>{"No request yet."}</T></p> : (
          <ul className="sd-rows">{d.requests.map((r) => {
            const late = r.status === "open" && +new Date(r.due_at) < now;
            return (
              <li key={r.id}><div className="sd-jobrow">
                <span className="sd-dot" data-s={r.status === "open" ? "new" : "closed"} />
                <span className="min-w-0 flex-1"><b>{r.name}</b><small><T>{r.kind === "access" ? "See their data" : r.kind === "correct" ? "Correct their data" : r.kind === "erase" ? "Erase their data" : "Stop being contacted"}</T>{r.detail ? ` · ${r.detail}` : ""}{r.handled_by ? ` · ${r.handled_by}` : ""}</small></span>
                <span className="sd-when tnum" data-soon={late || undefined}>{r.status === "open" ? <T vars={{ d: new Date(r.due_at).toLocaleDateString() }}>{"answer by {d}"}</T> : <T>{r.status === "done" ? "Answered" : "Refused"}</T>}</span>
                {r.status === "open" && <>
                  {r.client_id && <button className="sd-btn" onClick={() => exportClient(r.client_id!)}><Icon name="download" size={13} /><T>{"Their data"}</T></button>}
                  <button className="sd-btn sd-btn-blue" disabled={busy} onClick={() => run(supa().from("data_requests").update({ status: "done" }).eq("id", r.id))}><T>{"Mark answered"}</T></button>
                </>}
              </div></li>
            );
          })}</ul>
        )}
      </section>
    </div>
  );
}
