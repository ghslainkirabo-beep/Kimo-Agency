"use client";
import { useState, type FormEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa } from "@/lib/supabase";
import { destinations } from "@/content/site";
import { timeLeft, type Job } from "@/lib/jobs";
import { svc } from "./lifecycle";
import { PURPOSE, STATUS, ago, type Enquiry, type StaffData } from "./data";

const COUNTRIES = [{ code: "rw", country: "Rwanda" }, ...destinations.map((d) => ({ code: d.code, country: d.country }))];

const PURPOSE_CASE: Record<string, string> = { study: "study", work: "work", visit: "visit", live: "live", travel: "flight", flight: "flight", tour: "tour", fare: "flight" };

export function Enquiries({ d, focus, reload, open }: { d: StaffData; focus?: number; reload: () => void; open: (view: string, id?: number) => void }) {
  const tx = useT();
  const [filter, setFilter] = useState<Enquiry["status"] | "all">("all");
  const [sel, setSel] = useState<number | undefined>(focus);
  const [busy, setBusy] = useState(false);
  const list = d.enquiries.filter((e) => filter === "all" || e.status === filter);
  const e = d.enquiries.find((x) => x.id === sel);
  const save = async (patch: Partial<Enquiry>) => {
    if (!e) return; setBusy(true);
    const { error } = await supa().from("enquiries").update(patch).eq("id", e.id);
    setBusy(false); haptic(error ? "error" : "success"); if (!error) reload();
  };
  return (
    <div className="sd-split">
      <section className="sd-card sd-list">
        <div className="sd-seg" role="tablist">
          {(["all", ...STATUS.map((s) => s.id)] as const).map((s) => (
            <button key={s} role="tab" aria-selected={filter === s} onClick={() => setFilter(s)}>
              <T>{s === "all" ? "All" : STATUS.find((x) => x.id === s)!.label}</T> <span className="tnum">{s === "all" ? d.enquiries.length : d.enquiries.filter((x) => x.status === s).length}</span>
            </button>
          ))}
        </div>
        {list.length === 0 ? <p className="sd-empty"><T>{"Nothing here."}</T></p> : (
          <ul className="sd-rows">
            {list.map((x) => (
              <li key={x.id}><button aria-current={x.id === sel || undefined} onClick={() => { setSel(x.id); haptic("tick"); if (innerWidth < 1024) setTimeout(() => document.querySelector(".sd-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }}>
                <span className="sd-dot" data-s={x.status} />
                <span className="min-w-0 flex-1"><b>{x.name}</b><small>{PURPOSE[x.purpose ?? x.kind] ?? x.kind}{x.destination ? ` · ${x.destination}` : ""}{x.assigned_to ? ` · ${x.assigned_to}` : ""}</small></span>
                <span className="sd-when tnum">{ago(x.created_at)}</span>
              </button></li>
            ))}
          </ul>
        )}
      </section>
      <section className="sd-card sd-detail">
        {!e ? <p className="sd-empty"><T>{"Choose an enquiry to see it here."}</T></p> : (
          <>
            <header className="sd-card-h"><h2>{e.name}</h2><span className="sd-chip">{e.ref ?? `#${e.id}`}</span></header>
            <dl className="sd-dl">
              <div><dt><T>{"Wants"}</T></dt><dd>{PURPOSE[e.purpose ?? e.kind] ?? e.kind}{e.destination ? ` · ${e.destination}` : ""}{e.travel_month ? ` · ${e.travel_month}` : ""}</dd></div>
              <div><dt><T>{"Received"}</T></dt><dd>{new Date(e.created_at).toLocaleString()}</dd></div>
              {e.message && <div><dt><T>{"Message"}</T></dt><dd className="whitespace-pre-wrap">{e.message}</dd></div>}
              {e.details && Object.keys(e.details).length > 0 && <div><dt><T>{"Details"}</T></dt><dd>{Object.entries(e.details).map(([k, v]) => <span key={k} className="block">{k}: {String(v)}</span>)}</dd></div>}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {e.phone && <a className="sd-btn" href={`tel:${e.phone}`}><Icon name="phone" size={15} />{e.phone}</a>}
              {e.phone && <a className="sd-btn" href={`https://wa.me/${e.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener"><Icon name="chat" size={15} />WhatsApp</a>}
              {e.email && <a className="sd-btn" href={`mailto:${e.email}?subject=${encodeURIComponent(`KIMO SAFARIS · ${e.ref ?? ""}`)}`}><Icon name="mail" size={15} />{e.email}</a>}
            </div>
            {d.crm && (() => {
              const linked = d.clients.find((c) => c.enquiry_id === e.id);
              return linked
                ? <button className="sd-btn mt-3" onClick={() => open("clients", linked.id)}><Icon name="users" size={15} /><T>{"Open client card"}</T></button>
                : <button className="sd-btn sd-btn-blue mt-3" disabled={busy} onClick={async () => {
                    setBusy(true);
                    const { data: c, error } = await supa().from("clients").insert({ kind: "customer", name: e.name, phone: e.phone, email: e.email, region: "rwanda", country_code: "rw",
                      owner: e.assigned_to ?? d.me?.full_name ?? null, consent_at: e.created_at, consent_source: "website form", enquiry_id: e.id, note: e.message }).select("id").single();
                    if (!error && c) {
                      const service = PURPOSE_CASE[e.purpose ?? e.kind];
                      if (service) {
                        const sv = svc(service);
                        const { data: k } = await supa().from("cases").insert({ client_id: c.id, service, region: sv.region === "rwanda" ? "rwanda" : "abroad", destination: e.destination, title: `${e.name} · ${sv.label}`, assigned_to: e.assigned_to ?? d.me?.full_name ?? null }).select("id").single();
                        if (k) await supa().from("case_docs").insert(sv.docs.map((name) => ({ case_id: k.id, name })));
                      }
                    }
                    setBusy(false); haptic(error ? "error" : "success"); reload(); if (c) open("clients", c.id);
                  }}><Icon name="users" size={15} /><T>{"Make this a client"}</T></button>;
            })()}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="sd-f"><span><T>{"Status"}</T></span>
                <select disabled={busy} value={e.status} onChange={(ev) => save({ status: ev.target.value as Enquiry["status"] })}>{STATUS.map((s) => <option key={s.id} value={s.id}>{tx(s.label)}</option>)}</select></label>
              <label className="sd-f"><span><T>{"Who has it"}</T></span>
                <select disabled={busy} value={e.assigned_to ?? ""} onChange={(ev) => save({ assigned_to: ev.target.value || null })}><option value="">—</option>{d.team.filter((m) => m.active).map((m) => <option key={m.user_id} value={m.full_name}>{m.full_name}</option>)}</select></label>
            </div>
            <form className="mt-3" onSubmit={(ev: FormEvent<HTMLFormElement>) => { ev.preventDefault(); save({ note: String(new FormData(ev.currentTarget).get("note") || "") || null }); }}>
              <label className="sd-f"><span><T>{"Note for the team"}</T></span><textarea name="note" rows={3} defaultValue={e.note ?? ""} key={e.id} /></label>
              <button className="sd-btn sd-btn-blue mt-2" disabled={busy}><T>{"Save note"}</T></button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export function Jobs({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const now = Date.now(); // eslint-disable-line react-hooks/purity
  const post = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setMsg("");
    const s = (k: string) => String(f.get(k) || "").trim() || null;
    const row = { title: s("title"), employer: s("employer"), region: s("country") === "rw" ? "rwanda" : "abroad", country_code: s("country") ?? "rw", city: s("city"), category: s("category"), kind: s("kind") ?? "job",
      summary: s("summary"), requirements: s("requirements"), salary_label: s("salary"), apply_url: s("apply_url"), apply_email: s("apply_email"),
      deadline: new Date(String(f.get("deadline"))).toISOString(), published: false, posted_by: d.me?.full_name ?? "staff" };
    const { error } = await supa().from("jobs").insert(row);
    setBusy(false);
    if (error) { setMsg(tx("Could not save: ") + error.message); haptic("error"); return; }
    haptic("success"); setAdding(false); setMsg(tx("Saved as a draft. A second staff member checks and publishes it.")); reload();
  };
  const publish = async (j: Job, on: boolean) => { const { error } = await supa().from("jobs").update({ published: on }).eq("id", j.id); haptic(error ? "error" : "success"); if (error) setMsg(error.message); reload(); };
  const groups: [string, Job[]][] = [
    ["Drafts to check", d.jobs.filter((j) => !j.published)],
    ["Open", d.jobs.filter((j) => j.published && +new Date(j.deadline) > now).sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))],
    ["Closed", d.jobs.filter((j) => j.published && +new Date(j.deadline) <= now)],
  ];
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[var(--sd-mute)]"><T>{"A job goes live only when a second staff member publishes it (two-person check)."}</T></p>
        <button className="sd-btn sd-btn-blue" onClick={() => { setAdding(!adding); haptic("tap"); }}><Icon name={adding ? "x" : "spark"} size={15} />{adding ? <T>{"Cancel"}</T> : <T>{"Post a job"}</T>}</button>
      </div>
      {msg && <p role="status" className="sd-note">{msg}</p>}
      {adding && (
        <form onSubmit={post} className="sd-card sd-form">
          <label className="sd-f sm:col-span-2"><span><T>{"Job title"}</T> *</span><input name="title" required minLength={3} maxLength={160} /></label>
          <label className="sd-f"><span><T>{"Employer"}</T> *</span><input name="employer" required minLength={2} maxLength={160} /></label>
          <label className="sd-f"><span><T>{"Country"}</T></span><select name="country" defaultValue="rw">{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{tx(c.country)}</option>)}</select></label>
          <label className="sd-f"><span><T>{"City"}</T></span><input name="city" /></label>
          <label className="sd-f"><span><T>{"Category"}</T></span><input name="category" placeholder={tx("e.g. Finance, IT, Health")} /></label>
          <label className="sd-f"><span><T>{"Type"}</T></span><select name="kind" defaultValue="job">{["job", "internship", "contract", "volunteer"].map((k) => <option key={k} value={k}>{tx(k)}</option>)}</select></label>
          <label className="sd-f"><span><T>{"Closes on"}</T> *</span><input name="deadline" type="datetime-local" required /></label>
          <label className="sd-f"><span><T>{"Salary (optional)"}</T></span><input name="salary" placeholder="RWF 450,000 / month" /></label>
          <label className="sd-f"><span><T>{"Apply link (https://)"}</T></span><input name="apply_url" type="url" pattern="https://.*" /></label>
          <label className="sd-f"><span><T>{"Or apply email"}</T></span><input name="apply_email" type="email" /></label>
          <label className="sd-f sm:col-span-2"><span><T>{"Short summary"}</T></span><textarea name="summary" rows={2} /></label>
          <label className="sd-f sm:col-span-2"><span><T>{"Requirements"}</T></span><textarea name="requirements" rows={3} /></label>
          <div className="sm:col-span-2"><button className="sd-btn sd-btn-blue" disabled={busy}>{busy ? <T>{"Saving…"}</T> : <T>{"Save as draft"}</T>}</button></div>
        </form>
      )}
      {groups.map(([g, list]) => (
        <section key={g} className="sd-card">
          <header className="sd-card-h"><h2><T>{g}</T> <span className="sd-chip tnum">{list.length}</span></h2></header>
          {list.length === 0 ? <p className="sd-empty"><T>{"None."}</T></p> : (
            <ul className="sd-rows">
              {list.map((j) => { const t = timeLeft(j.deadline, now); return (
                <li key={j.id}><div className="sd-jobrow">
                  <span className={`fi fi-${j.country_code} rounded-[2px]`} />
                  <span className="min-w-0 flex-1"><b>{j.title}</b><small>{j.employer}{j.city ? ` · ${j.city}` : ""} · <T vars={{ n: j.posted_by }}>{"by {n}"}</T>{j.checked_by ? <> · <T vars={{ n: j.checked_by }}>{"checked by {n}"}</T></> : null}</small></span>
                  <span className="sd-when tnum" data-soon={t.soon || undefined}>{t.open ? <T vars={{ t: t.text }}>{"{t} left"}</T> : <T>{"Closed"}</T>}</span>
                  {!j.published ? <button className="sd-btn sd-btn-blue" onClick={() => publish(j, true)} disabled={j.posted_by === d.me?.full_name} title={j.posted_by === d.me?.full_name ? tx("Another staff member must publish your job") : ""}><T>{"Publish"}</T></button>
                    : t.open && <button className="sd-btn" onClick={() => publish(j, false)}><T>{"Unpublish"}</T></button>}
                </div></li>
              ); })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

export function Clients({ d }: { d: StaffData }) {
  return (
    <section className="sd-card">
      <header className="sd-card-h"><h2><T>{"Jobseekers"}</T> <span className="sd-chip tnum">{d.profiles.length}</span></h2></header>
      <p className="mb-3 text-[13px] text-[var(--sd-mute)]"><T>{"Read only. Clients change or delete their own profile; their data is used only to help them (Law 058/2021)."}</T></p>
      {d.profiles.length === 0 ? <p className="sd-empty"><T>{"No jobseeker accounts yet."}</T></p> : (
        <ul className="sd-rows">{d.profiles.map((p) => (
          <li key={p.user_id}><div className="sd-jobrow">
            <span className="sd-av">{(p.full_name ?? "?").split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase()}</span>
            <span className="min-w-0 flex-1"><b>{p.full_name ?? "—"}</b><small>{[p.field, p.education, (p.countries ?? []).map((c) => c.toUpperCase()).join(" ")].filter(Boolean).join(" · ")}</small></span>
            {p.phone && <a className="sd-btn" href={`https://wa.me/${p.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener"><Icon name="chat" size={14} />{p.phone}</a>}
          </div></li>
        ))}</ul>
      )}
    </section>
  );
}

export function Reviews({ d, reload }: { d: StaffData; reload: () => void }) {
  const set = async (id: number, status: "approved" | "rejected") => { const { error } = await supa().from("reviews").update({ status }).eq("id", id); haptic(error ? "error" : "success"); reload(); };
  const pending = d.reviews.filter((r) => r.status === "pending");
  return (
    <section className="sd-card">
      <header className="sd-card-h"><h2><T>{"Reviews to check"}</T> <span className="sd-chip tnum">{pending.length}</span></h2></header>
      {pending.length === 0 ? <p className="sd-empty"><T>{"No review is waiting."}</T></p> : (
        <ul className="grid gap-3">{pending.map((r) => (
          <li key={r.id} className="sd-review">
            <p className="flex items-center justify-between gap-2"><b>{r.name}{r.country ? ` · ${r.country}` : ""}</b><span className="tnum text-[#E2A33A]">{"★".repeat(r.rating)}<span className="text-black/15">{"★".repeat(5 - r.rating)}</span></span></p>
            <p className="mt-1 text-[14px]">{r.body}</p>
            <div className="mt-3 flex gap-2"><button className="sd-btn sd-btn-blue" onClick={() => set(r.id, "approved")}><T>{"Approve"}</T></button><button className="sd-btn" onClick={() => set(r.id, "rejected")}><T>{"Hide"}</T></button></div>
          </li>
        ))}</ul>
      )}
    </section>
  );
}

export function ActivityLog({ d }: { d: StaffData }) {
  return (
    <section className="sd-card">
      <header className="sd-card-h"><h2><T>{"Activity"}</T></h2></header>
      <p className="mb-3 text-[13px] text-[var(--sd-mute)]"><T>{"Written automatically for every staff change. It cannot be edited or deleted."}</T></p>
      {d.activity.length === 0 ? <p className="sd-empty"><T>{"Nothing yet."}</T></p> : (
        <ol className="sd-timeline">{d.activity.map((a) => (
          <li key={a.id}><span className="sd-when tnum">{ago(a.at)}</span><p><b>{a.actor ?? "—"}</b> <T>{a.action}</T>{a.target ? <> · <span>{a.target}</span></> : null}{a.detail ? <small> ({a.detail})</small> : null}</p></li>
        ))}</ol>
      )}
    </section>
  );
}

export function Team({ d }: { d: StaffData }) {
  return (
    <section className="sd-card">
      <header className="sd-card-h"><h2><T>{"Team"}</T> <span className="sd-chip tnum">{d.team.length}</span></h2></header>
      <ul className="sd-rows">{d.team.map((m) => (
        <li key={m.user_id}><div className="sd-jobrow"><span className="sd-av">{m.full_name.split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase()}</span><span className="flex-1"><b>{m.full_name}</b><small><T>{m.role}</T>{m.active ? "" : " · inactive"}</small></span></div></li>
      ))}</ul>
      <p className="mt-3 text-[13px] text-[var(--sd-mute)]"><T>{"New staff are added by an admin in Supabase (table staff). Nobody can add themselves."}</T></p>
    </section>
  );
}
