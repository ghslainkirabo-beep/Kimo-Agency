"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa } from "@/lib/supabase";
import { destinations } from "@/content/site";
import { timeLeft, type Job } from "@/lib/jobs";
import { publicEmployer } from "@/lib/jobDetails";
import { seedJobs } from "@/content/jobs";
import { svc } from "./lifecycle";
import { PLAN_STATUSES, planProgress, planStatusLabel, planTime } from "@/lib/planProgress";
import { APP_STATUS, PURPOSE, STATUS, ago, type Enquiry, type StaffData } from "./data";

const COUNTRIES = [{ code: "rw", country: "Rwanda" }, ...destinations.map((d) => ({ code: d.code, country: d.country }))];

const PURPOSE_CASE: Record<string, string> = { study: "study", work: "work", visit: "visit", live: "live", travel: "flight", flight: "flight", tour: "tour", fare: "flight" };
const RIGHT_LABEL: Record<string, string> = { overview: "Overview", radar: "Radar", clients: "Clients", cases: "Cases", followups: "Follow-ups", enquiries: "Enquiries", applications: "Applications", jobs: "Jobs", posting: "Posting studio", jobseekers: "Jobseekers", reviews: "Reviews", tools: "Tools", data: "Data", activity: "Activity", team: "Team", pins: "Device PINs", cvstudio: "CV Studio" };

export function Enquiries({ d, focus, reload, open }: { d: StaffData; focus?: number; reload: () => void; open: (view: string, id?: number) => void }) {
  const tx = useT();
  const [filter, setFilter] = useState<Enquiry["status"] | "all">("all");
  const [sel, setSel] = useState<number | undefined>(focus);
  const [busy, setBusy] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const list = d.enquiries.filter((e) => filter === "all" || e.status === filter);
  const e = d.enquiries.find((x) => x.id === sel);
  const eId = e?.id, eReply = e?.reply;
  useEffect(() => { setReplyDraft(eReply ?? ""); setMsg(null); /* eslint-disable-next-line react-hooks/exhaustive-deps -- only when another enquiry opens */ }, [eId]);
  useEffect(() => { setReplyDraft(eReply ?? ""); }, [eReply]);

  const update = async (patch: Partial<Enquiry>) => {
    if (!e) return false;
    setBusy(true); setMsg(null);
    const { error } = await supa().from("enquiries").update(patch).eq("id", e.id);
    setBusy(false); haptic(error ? "error" : "success");
    if (error) { setMsg({ ok: false, text: error.message }); return false; }
    reload();
    return true;
  };

  // Best effort: tell the client in their account. Clients without an account get a call or WhatsApp message instead.
  const notify = async (title: string, body: string | null) => {
    if (!e?.user_id) return;
    try { await supa().from("notifications").insert({ user_id: e.user_id, kind: "status", title, body, ref: e.ref ?? `#${e.id}` }); } catch { /* keep the save */ }
  };
  const statusTitle = (next: Enquiry["status"]) =>
    next === "served" ? tx("Result: Served") : next === "not-served" ? tx("Result: Not served") : tx("Your request is now: {s}", { s: tx(planStatusLabel(next)) });
  const savedNote = () => e?.user_id ? tx("Saved. The client got a notification.") : tx("Saved. This client has no account, so no notification was sent.");

  const changeStatus = async (next: Enquiry["status"]) => {
    if (!e || next === e.status) return;
    const final = next === "served" || next === "not-served";
    const draft = replyDraft.trim();
    if (final && !draft) {
      setMsg({ ok: false, text: tx("Write your reply to the client first, then choose Served or Not served.") });
      haptic("error"); replyRef.current?.focus(); return;
    }
    const replyChanged = draft !== (e.reply ?? "").trim();
    const patch: Partial<Enquiry> = { status: next };
    if (draft && replyChanged) Object.assign(patch, { reply: draft, replied_at: new Date().toISOString(), replied_by: d.me?.full_name ?? null });
    if (!await update(patch)) return;
    if (draft && replyChanged) await notify(tx("KIMO replied to your request"), draft);
    await notify(statusTitle(next), final ? tx("Open My requests to see the result.") : null);
    setMsg({ ok: true, text: savedNote() });
  };

  const sendReply = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!e) return;
    const final = e.status === "served" || e.status === "not-served";
    const draft = replyDraft.trim();
    if (!draft) {
      setMsg({ ok: false, text: final ? tx("A final result needs a reply. Write the reply and send it.") : tx("Write a reply first.") });
      haptic("error"); replyRef.current?.focus(); return;
    }
    const next: Enquiry["status"] = e.status === "new" ? "contacted" : e.status;
    const patch: Partial<Enquiry> = { reply: draft, replied_at: new Date().toISOString(), replied_by: d.me?.full_name ?? null };
    if (next !== e.status) patch.status = next;
    if (!await update(patch)) return;
    await notify(tx("KIMO replied to your request"), draft);
    if (next !== e.status) await notify(statusTitle(next), null);
    setMsg({ ok: true, text: e.user_id ? tx("Reply sent. The client got a notification.") : tx("Reply saved. This client has no account, so no notification was sent.") });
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
            <ol className="sd-plansteps" aria-label={tx("Progress")}>
              {planProgress(e).steps.map((s, n, all) => (
                <li key={s.key} data-done={s.done || undefined} data-now={s.now || undefined} data-result={n === all.length - 1 ? planProgress(e).final ?? undefined : undefined}>
                  <i /><span><T>{s.label}</T></span>{s.at && <time dateTime={s.at}>{planTime(s.at, true)}</time>}
                </li>
              ))}
            </ol>
            <dl className="sd-dl">
              <div><dt><T>{"Wants"}</T></dt><dd>{PURPOSE[e.purpose ?? e.kind] ?? e.kind}{e.destination ? ` · ${e.destination}` : ""}{e.travel_month ? ` · ${e.travel_month}` : ""}</dd></div>
              <div><dt><T>{"Came from"}</T></dt><dd><T>{e.source === "account" ? "Jobseeker account" : "Website form"}</T></dd></div>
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
                    const { data: c, error } = await supa().from("clients").insert({ kind: "customer", name: e.name, phone: e.phone, email: e.email, region: "rwanda", country_code: "rw", user_id: e.user_id ?? null,
                      owner: e.assigned_to ?? d.me?.full_name ?? null, consent_at: e.created_at, consent_source: e.source === "account" ? "jobseeker account" : "website form", enquiry_id: e.id, note: e.message }).select("id").single();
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
                <select disabled={busy || e.status === "closed"} value={e.status} onChange={(ev) => void changeStatus(ev.target.value as Enquiry["status"])}>
                  {e.status === "closed" && <option value="closed">{tx(planStatusLabel("closed"))}</option>}
                  {PLAN_STATUSES.map((s) => <option key={s.id} value={s.id}>{tx(s.label)}</option>)}
                </select></label>
              <label className="sd-f"><span><T>{"Who has it"}</T></span>
                <select disabled={busy} value={e.assigned_to ?? ""} onChange={(ev) => void update({ assigned_to: ev.target.value || null })}><option value="">—</option>{d.team.filter((m) => m.active).map((m) => <option key={m.user_id} value={m.full_name}>{m.full_name}</option>)}</select></label>
            </div>
            <form className="mt-3" onSubmit={(ev: FormEvent<HTMLFormElement>) => { ev.preventDefault(); void update({ note: String(new FormData(ev.currentTarget).get("note") || "") || null }); }}>
              <label className="sd-f"><span><T>{"Note for the team (only staff see this)"}</T></span><textarea name="note" rows={2} defaultValue={e.note ?? ""} key={e.id} /></label>
              <button className="sd-btn mt-2" disabled={busy}><T>{"Save note"}</T></button>
            </form>
            {e.status === "closed" && <p className="mt-2 text-[12.5px] text-[var(--sd-mute)]"><T>{"The client closed this request. Only open requests can move."}</T></p>}
            <form className="mt-4" onSubmit={(ev) => void sendReply(ev)}>
              <label className="sd-f"><span><T>{"Reply to the client (required before Served or Not served)"}</T></span>
                <textarea ref={replyRef} name="reply" rows={3} value={replyDraft} onChange={(ev) => setReplyDraft(ev.target.value)} key={`${e.id}-reply`} /></label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button className="sd-btn sd-btn-blue" disabled={busy}><Icon name="chat" size={15} /><T>{"Send reply"}</T></button>
                {!e.user_id && <span className="text-[12px] text-[var(--sd-mute)]"><T>{"No account: no notification is sent. Reply by phone or WhatsApp."}</T></span>}
              </div>
            </form>
            {msg && <p role={msg.ok ? "status" : "alert"} className={`${msg.ok ? "sd-note" : "sd-note sd-note-err"} mt-2`}>{msg.text}</p>}
          </>
        )}
      </section>
    </div>
  );
}

function parseApplicationNote(note: string | null): {
  name?: string; phone?: string; email?: string; start?: string; cv?: string; cvFile?: string; cvUrl?: string; docs: string[]; files: { kind: string; name: string; url?: string }[];
  skills?: string; experience?: string; extraSkills?: string; education?: string; languages?: string; relocate?: string; why?: string;
} {
  const out: { name?: string; phone?: string; email?: string; start?: string; cv?: string; cvFile?: string; cvUrl?: string; docs: string[]; files: { kind: string; name: string; url?: string }[]; skills?: string; experience?: string; extraSkills?: string; education?: string; languages?: string; relocate?: string; why?: string } = { docs: [], files: [] };
  if (!note) return out;
  const m = (re: RegExp) => note.match(re);
  const nameM = note.match(/Name: (.*?)\. Phone:/); if (nameM) out.name = nameM[1].trim();
  const phoneM = note.match(/Phone: (.*?)\. Email:/); if (phoneM) out.phone = phoneM[1].trim();
  const emailM = note.match(/Email: (.*?)\. Start:/); if (emailM) { const v = emailM[1].trim(); if (v && v !== "—") out.email = v; }
  const startM = m(/Start: ([^.]*?)\./); if (startM) out.start = startM[1].trim();
  const cvSecM = note.match(/CV: (.*?)\.(?: (?:Documents|Attached files|Skills|Experience|Additional skills|Education|Languages|Can relocate\/travel|Why fits):|$)/);
  if (cvSecM) {
    const raw = cvSecM[1].trim();
    const parenAt = raw.indexOf(" (");
    if (parenAt > 0 && raw.endsWith(")")) {
      out.cv = raw.slice(0, parenAt).trim();
      const inner = raw.slice(parenAt + 2, -1).trim();
      const urlMatch = inner.match(/https?:\/\/\S+/);
      if (urlMatch) { out.cvUrl = urlMatch[0]; out.cvFile = inner.replace(urlMatch[0], "").replace(/\s*—\s*/, "").trim() || undefined; }
      else out.cvFile = inner;
    } else out.cv = raw;
  }
  const docsM = m(/Documents: ([^.]*?)\./); if (docsM) out.docs = docsM[1].split(",").map((s) => s.trim()).filter(Boolean);
  const filesM = m(/Attached files: ([^.]*?)\./); if (filesM) out.files = filesM[1].split(";").map((s) => s.trim()).filter(Boolean).map((s) => {
    const [k, ...r] = s.split(":");
    const rest = r.join(":").trim();
    const urlMatch = rest.match(/https?:\/\/\S+/);
    const url = urlMatch ? urlMatch[0] : undefined;
    const name = url ? rest.replace(url, "").replace(/\(\s*\)/, "").trim() : rest;
    return { kind: (k || "").trim(), name, url };
  });
  const skillsM = m(/Skills: ([^.]*?)\./); if (skillsM) out.skills = skillsM[1].trim();
  const expM = m(/Experience: ([^.]*?)\./); if (expM) out.experience = expM[1].trim();
  const extraM = m(/Additional skills: ([^.]*?)\./); if (extraM) out.extraSkills = extraM[1].trim();
  const eduM = m(/Education: ([^.]*?)\./); if (eduM) out.education = eduM[1].trim();
  const langM = m(/Languages: ([^.]*?)\./); if (langM) out.languages = langM[1].trim();
  const relM = m(/Can relocate\/travel: ([^.]*?)\./); if (relM) out.relocate = relM[1].trim();
  const whyM = note.match(/Why fits: (.*)$/); if (whyM) out.why = whyM[1].trim();
  return out;
}

export function Applications({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const [filter, setFilter] = useState<"all" | "new" | "open" | "closed">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "yesterday" | "week" | "pick">("all");
  const [pickDate, setPickDate] = useState<string>("");
  const [jobFilter, setJobFilter] = useState<string>("all");
  const [sel, setSel] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);

useEffect(() => {
  setNow(Date.now());
  const interval = window.setInterval(() => setNow(Date.now()), 60_000);
  return () => window.clearInterval(interval);
}, []);
  const group = (s: string) => (s === "submitted" ? "new" : s === "contacted" || s === "in_progress" || s === "offer" ? "open" : "closed");
const isToday = (iso: string) =>
  now > 0 && new Date(iso).toDateString() === new Date(now).toDateString();

const isYesterday = (iso: string) => {
  if (!now) return false;
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return new Date(iso).toDateString() === yesterday.toDateString();
};

const isWeek = (iso: string) =>
  now > 0 &&
  now - new Date(iso).getTime() <= 7 * 24 * 60 * 60 * 1000 &&
  now >= new Date(iso).getTime();
  const list = d.applications.filter((a) => {
    if (filter !== "all" && group(a.status) !== filter) return false;
    if (jobFilter !== "all" && a.title !== jobFilter && a.ref !== jobFilter) return false;
    if (dateFilter === "today" && !isToday(a.applied_at)) return false;
    if (dateFilter === "yesterday" && !isYesterday(a.applied_at)) return false;
    if (dateFilter === "week" && !isWeek(a.applied_at)) return false;
    if (dateFilter === "pick" && pickDate && new Date(a.applied_at).toDateString() !== new Date(pickDate).toDateString()) return false;
    return true;
  });
  const a = d.applications.find((x) => x.id === sel);
  const prof = a ? d.profiles.find((p) => p.user_id === a.user_id) : undefined;
  const jobOptions = Array.from(new Set(d.applications.map((x) => x.title))).sort();
  const note = a ? parseApplicationNote(a.cover_letter) : null;
  const st = (id: string) => APP_STATUS.find((x) => x.id === id) ?? APP_STATUS[0];
  const save = async (status: string) => {
    if (!a) return; setBusy(true);
    const { error } = await supa().from("applications").update({ status }).eq("id", a.id);
    setBusy(false); haptic(error ? "error" : "success"); if (!error) reload();
  };
  return (
    <div className="sd-split">
      <section className="sd-card sd-list">
        <div className="sd-seg" role="tablist">
          {((["all", "new", "open", "closed"] as const).map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}>
              <T>{f === "all" ? "All" : f === "new" ? "New" : f === "open" ? "In progress" : "Closed"}</T> <span className="tnum">{f === "all" ? d.applications.length : d.applications.filter((x) => group(x.status) === f).length}</span>
            </button>
          )))}
        </div>
        <div className="sd-appfilters">
          <label className="sd-f sd-appfilter"><span><T>{"Date"}</T></span>
            <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}>
              <option value="all">{tx("All dates")}</option>
              <option value="today">{tx("Today")}</option>
              <option value="yesterday">{tx("Yesterday")}</option>
              <option value="week">{tx("Last 7 days")}</option>
              <option value="pick">{tx("Pick a date")}</option>
            </select>
          </label>
          {dateFilter === "pick" && (
            <label className="sd-f sd-appfilter"><span><T>{"Day"}</T></span>
              <input type="date" value={pickDate} onChange={(e) => setPickDate(e.target.value)} />
            </label>
          )}
          <label className="sd-f sd-appfilter"><span><T>{"Job / position"}</T></span>
            <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)}>
              <option value="all">{tx("All jobs")}</option>
              {jobOptions.map((j) => <option key={j} value={j}>{j}</option>)}
            </select>
          </label>
        </div>
        <p className="sd-appcount"><T vars={{ n: list.length }}>{"{n} applicants"}</T></p>
        {list.length === 0 ? <p className="sd-empty"><T>{"No application here yet."}</T></p> : (
          <ul className="sd-rows">
            {list.map((x) => {
              const p = d.profiles.find((q) => q.user_id === x.user_id);
              const s = st(x.status);
              return (
                <li key={x.id}><button aria-current={x.id === sel || undefined} onClick={() => { setSel(x.id); haptic("tick"); if (innerWidth < 1024) setTimeout(() => document.querySelector(".sd-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }}>
                  <span className="sd-dot" data-s={s.dot} />
                  <span className="min-w-0 flex-1"><b>{x.title}</b><small>{x.employer}{p?.full_name ? ` · ${p.full_name}` : ""} · {tx(s.label)}</small></span>
                  <span className="sd-when tnum">{ago(x.applied_at)}</span>
                </button></li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="sd-card sd-detail">
        {!a ? <p className="sd-empty"><T>{"Choose an application to see it here."}</T></p> : (
          <>
            <header className="sd-card-h"><h2>{a.title}</h2><span className="sd-chip"><T>{st(a.status).label}</T></span></header>
            <dl className="sd-dl">
              <div><dt><T>{"Employer"}</T></dt><dd>{a.employer}</dd></div>
              <div><dt><T>{"Where"}</T></dt><dd>{a.city ? `${a.city}, ` : ""}{a.country_code.toUpperCase()}{a.kind ? ` · ${a.kind}` : ""}</dd></div>
              <div><dt><T>{"Applicant"}</T></dt><dd>{prof?.full_name ?? note?.name ?? "—"}{(prof?.phone || note?.phone) ? ` · ${prof?.phone ?? note?.phone}` : ""}{prof?.field ? ` · ${prof.field}` : ""}{note?.email ? ` · ${note.email}` : ""}</dd></div>
              <div><dt><T>{"Applied"}</T></dt><dd>{new Date(a.applied_at).toLocaleString()}</dd></div>
              {a.salary && <div><dt><T>{"Salary"}</T></dt><dd>{a.salary}</dd></div>}
              {a.deadline && <div><dt><T>{"Deadline"}</T></dt><dd>{new Date(a.deadline).toLocaleString()}</dd></div>}
              {note?.start && <div><dt><T>{"Can start"}</T></dt><dd>{note.start}</dd></div>}
              {note?.cv && <div><dt><T>{"CV"}</T></dt><dd>{note.cv}{note.cvFile ? ` — ${note.cvFile}` : ""}{note.cvUrl ? <> · <a href={note.cvUrl} target="_blank" rel="noopener" className="underline">{tx("Open file")}</a></> : null}</dd></div>}
              {note?.docs && note.docs.length > 0 && <div><dt><T>{"Documents"}</T></dt><dd>{note.docs.join(", ")}</dd></div>}
              {note?.education && <div><dt><T>{"Education"}</T></dt><dd>{note.education}</dd></div>}
              {note?.languages && <div><dt><T>{"Languages"}</T></dt><dd>{note.languages}</dd></div>}
              {note?.relocate && <div><dt><T>{"Can relocate/travel"}</T></dt><dd>{note.relocate}</dd></div>}
              {note?.skills && <div><dt><T>{"Skills"}</T></dt><dd>{note.skills}</dd></div>}
              {note?.experience && <div><dt><T>{"Experience"}</T></dt><dd>{note.experience}</dd></div>}
              {note?.extraSkills && <div><dt><T>{"Additional skills"}</T></dt><dd>{note.extraSkills}</dd></div>}
              {note?.why && <div><dt><T>{"Why fits"}</T></dt><dd className="whitespace-pre-wrap">{note.why}</dd></div>}
              {note?.files && note.files.length > 0 && (
                <div><dt><T>{"Attached files"}</T></dt><dd>
                  <ul className="sd-docs">
                    {note.files.map((f, i) => (
                      <li key={i} className="sd-doc">
                        <Icon name="doc" size={13} />
                        <span className="sd-doc-kind">{f.kind}</span>
                        <span className="sd-doc-name">{f.name}</span>
                        {f.url && <a href={f.url} target="_blank" rel="noopener" className="sd-doc-open">{tx("Open")}</a>}
                      </li>
                    ))}
                  </ul>
                  <p className="sd-docnote"><T>{"Open a file to see the document the applicant sent."}</T></p>
                </dd></div>
              )}
              {a.cover_letter && <div><dt><T>{"Cover letter"}</T></dt><dd className="whitespace-pre-wrap">{a.cover_letter}</dd></div>}
            </dl>
            {a.cover_letter && <details className="sd-raw"><summary><T>{"Full application text"}</T></summary><pre className="whitespace-pre-wrap">{a.cover_letter}</pre></details>}
            <div className="mt-4 flex flex-wrap gap-2">
              {(prof?.phone || note?.phone) && <a className="sd-btn" href={`tel:${prof?.phone ?? note?.phone}`}><Icon name="phone" size={15} />{prof?.phone ?? note?.phone}</a>}
              {(prof?.phone || note?.phone) && <a className="sd-btn" href={`https://wa.me/${(prof?.phone ?? note?.phone ?? "").replace(/\D/g, "")}`} target="_blank" rel="noopener"><Icon name="chat" size={15} />WhatsApp</a>}
              {a.url && <a className="sd-btn" href={a.url} target="_blank" rel="noopener"><Icon name="arrow" size={15} /><T>{"Open the job page"}</T></a>}
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="sd-f"><span><T>{"Status"}</T></span>
                <select disabled={busy || a.status === "withdrawn"} value={a.status} onChange={(ev) => save(ev.target.value)}>
                  {a.status === "withdrawn" && <option value="withdrawn">{tx("Withdrawn by the person")}</option>}
                  {APP_STATUS.filter((s) => s.id !== "withdrawn").map((s) => <option key={s.id} value={s.id}>{tx(s.label)}</option>)}
                </select></label>
            </div>
            <p className="mt-3 text-[12.5px] text-[var(--sd-mute)]"><T>{"The applicant sees this status in their account. Contact them by phone or WhatsApp, then move the status forward."}</T></p>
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
  // The site shows the jobs in the code (KIMO list) plus the rows staff post in the database.
  // SAMPLE rows from the first preview are hidden on the site, so they stay out here too.
  const seed = [...seedJobs("rwanda", now), ...seedJobs("abroad", now)];
  const dbJobs = d.jobs.filter((j) => !/^SAMPLE\s*·/i.test(j.title));
  const isSeed = (j: Job) => j.id.startsWith("kimo-");
  const groups: [string, Job[]][] = [
    ["Drafts to check", dbJobs.filter((j) => !j.published)],
    ["Open", [...seed.filter((j) => +new Date(j.deadline) > now), ...dbJobs.filter((j) => j.published && +new Date(j.deadline) > now)].sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))],
    ["Closed", [...seed.filter((j) => +new Date(j.deadline) <= now), ...dbJobs.filter((j) => j.published && +new Date(j.deadline) <= now)].sort((a, b) => +new Date(b.deadline) - +new Date(a.deadline))],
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
                  <span className="min-w-0 flex-1"><b>{j.title}</b><small>{publicEmployer(j)}{j.city ? ` · ${j.city}` : ""} · <T>{"by KIMO staff"}</T>{j.checked_by ? <> · <T>{"checked by KIMO staff"}</T></> : null}</small></span>
                  <span className="sd-when tnum" data-soon={t.soon || undefined}>{t.open ? <T vars={{ t: t.text }}>{"{t} left"}</T> : <T>{"Closed"}</T>}</span>
                  {isSeed(j) ? <span className="sd-chip"><T>{"KIMO list"}</T></span>
                    : !j.published ? <button className="sd-btn sd-btn-blue" onClick={() => publish(j, true)} disabled={j.posted_by === d.me?.full_name} title={j.posted_by === d.me?.full_name ? tx("Another staff member must publish your job") : ""}><T>{"Publish"}</T></button>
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

export function Team({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const isAdmin = d.isAdmin;
  const copyPw = async (id: string, pw: string) => {
    try {
      await navigator.clipboard.writeText(pw);
      setCopiedId(id);
      haptic("success");
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      setMsg(tx("Could not copy password. Copy it manually."));
    }
  };
  const dormant = (m: { status?: string | null; active: boolean; role: string }) =>
    m.status === "suspended" || !m.active;
  const call = async (fn: string, args: Record<string, unknown>, okMsg: string) => {
    setBusy(true); setMsg("");
    const { error } = await supa().rpc(fn, args);
    setBusy(false);
    if (error) { setMsg(tx("Could not do it: ") + error.message); haptic("error"); return false; }
    haptic("success"); setMsg(tx(okMsg)); reload(); return true;
  };
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    setBusy(true); setMsg("");
    const { data: created, error } = await supa().rpc("create_staff_member", { p_name: String(f.get("name") || "").trim(), p_email: String(f.get("email") || "").trim(), p_gender: String(f.get("gender") || ""), p_position: String(f.get("position") || "sales_officer") });
    setBusy(false);
    if (error) { setMsg(tx("Could not add: ") + error.message); haptic("error"); return; }
    haptic("success");
    const pw = (created as { password?: string } | null)?.password ?? "";
    setMsg(pw ? tx("Staff member created. Automatic password: ") + pw : tx("Staff member created."));
    (e.target as HTMLFormElement).reset(); reload();
  };
  const saveEdit = async (e: FormEvent<HTMLFormElement>, id: string) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const ok = await call("update_staff_member", { p_id: id, p_name: String(f.get("name") || "").trim(), p_email: String(f.get("email") || "").trim(), p_gender: String(f.get("gender") || "") }, "Updated.");
    const pos = String(f.get("position") || "");
    if (ok && pos) await call("staff_set_positions", { uid: id, p_positions: [pos] }, "Updated.");
    if (ok) setEditId(null);
  };
  return (
    <div className="grid gap-4">
      {isAdmin && (
        <section className="sd-card">
          <header className="sd-card-h"><h2><T>{"Add a staff member"}</T></h2></header>
          <p className="mb-3 text-[13px] text-[var(--sd-mute)]"><T>{"Name, email and sex. The system creates the account and an automatic password, and lists the person below."}</T></p>
          <form onSubmit={add} className="sd-form">
            <label className="sd-f"><span><T>{"Full name"}</T> *</span><input name="name" required minLength={2} maxLength={120} autoComplete="off" /></label>
            <label className="sd-f"><span><T>{"Email"}</T> *</span><input name="email" type="email" required maxLength={160} autoComplete="off" /></label>
            <label className="sd-f"><span><T>{"Sex"}</T> *</span><select name="gender" defaultValue="female"><option value="female">{tx("Female")}</option><option value="male">{tx("Male")}</option></select></label>
            <label className="sd-f"><span><T>{"Position"}</T> *</span><select name="position" defaultValue="sales_officer">{d.positionList.map((p) => <option key={p.id} value={p.id}>{tx(p.label)}</option>)}</select></label>
            <div><button className="sd-btn sd-btn-blue" disabled={busy}><Icon name="users" size={15} />{busy ? <T>{"Creating…"}</T> : <T>{"Add staff"}</T>}</button></div>
          </form>
        </section>
      )}
      {msg && <p role="status" className="sd-note">{msg}</p>}
      <section className="sd-card">
        <header className="sd-card-h"><h2><T>{"Tools for each position"}</T> <span className="sd-chip tnum">{d.positionList.length}</span></h2></header>
        <p className="mb-3 text-[13px] text-[var(--sd-mute)]"><T>{"Each position sees only its own tools in the menu. A person with more than one position gets the tools of all of them. CV Studio is open to every position."}</T></p>
        <div className="sd-tablewrap"><table className="sd-table">
          <thead><tr><th><T>{"Position"}</T></th><th><T>{"Tools"}</T></th></tr></thead>
          <tbody>{d.positionList.map((p) => (
            <tr key={p.id}><td><b>{tx(p.label)}</b></td><td>{p.rights?.length ? p.rights.map((r) => tx(RIGHT_LABEL[r] ?? r)).join(", ") : "—"}</td></tr>
          ))}</tbody>
        </table></div>
      </section>
      <section className="sd-card">
        <header className="sd-card-h"><h2><T>{"Staff member list"}</T> <span className="sd-chip tnum">{d.members.length}</span></h2></header>
        <p className="mb-3 text-[13px] text-[var(--sd-mute)]"><T>{"Everyone registered to work in the KIMO system. Only the admin can view, copy, suspend or reset a staff member's access."}</T></p>
        {d.members.length === 0 ? <p className="sd-empty"><T>{"No staff yet."}</T></p> : (
          <ul className="sd-rows">{d.members.map((m) => {
            const isMe = m.user_id === d.me?.user_id;
            const isDormant = dormant(m);
            const sex = m.gender ? tx(m.gender === "female" ? "Female" : "Male") : "";
            const posLabels = (m.positions ?? []).map((p) => d.positionList.find((x) => x.id === p)?.label ?? p).join(", ");
            return (
              <li key={m.user_id}>
                <div className="sd-jobrow sd-member">
                  <span className="sd-av">{m.full_name.split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <b>{m.full_name}</b>
                    <small>{m.email ?? "—"}{sex ? " · " + sex : ""} · <T>{posLabels || m.role}</T>{isMe ? " · " + tx("You") : ""}</small>
                    <small>{isDormant ? <T>{"Suspended"}</T> : <T>{"Active"}</T>}</small>
                    {isAdmin && m.password && (
                      <span className="sd-pwrow">
                        <code>{showPw[m.user_id] ? m.password : "••••••••••"}</code>
                        <button type="button" className="sd-btn" aria-label={tx(showPw[m.user_id] ? "Hide password" : "Show password")} onClick={() => setShowPw((s) => ({ ...s, [m.user_id]: !s[m.user_id] }))}><Icon name="eye" size={15} /></button>
                        <button type="button" className="sd-btn" onClick={() => void copyPw(m.user_id, m.password ?? "")}><Icon name={copiedId === m.user_id ? "check" : "copy"} size={14} /><T>{copiedId === m.user_id ? "Copied" : "Copy"}</T></button>
                      </span>
                    )}
                  </span>
                  {isAdmin && !isMe && (
                    <span className="sd-member-acts">
                      {isDormant
                        ? <button className="sd-btn sd-btn-blue" disabled={busy} onClick={() => void call("activate_staff_member", { p_id: m.user_id }, "Staff member activated.")}><T>{"Activate"}</T></button>
                        : <button className="sd-btn" disabled={busy} onClick={() => void call("suspend_staff_member", { p_id: m.user_id }, "Suspended.")}><T>{"Suspend"}</T></button>}
                      <button className="sd-btn" disabled={busy} onClick={() => setEditId(editId === m.user_id ? null : m.user_id)}><Icon name="pencil" size={14} /><T>{"Update"}</T></button>
                      <button className="sd-btn sd-btn-red" disabled={busy} onClick={() => { if (confirm(tx("Delete this staff member from the system and from this device?"))) void call("delete_staff_member", { p_id: m.user_id }, "Deleted."); }}><Icon name="trash" size={14} /><T>{"Delete"}</T></button>
                    </span>
                  )}
                </div>
                {isAdmin && editId === m.user_id && (
                  <form onSubmit={(e) => void saveEdit(e, m.user_id)} className="sd-form sd-editform">
                    <label className="sd-f"><span><T>{"Full name"}</T></span><input name="name" required defaultValue={m.full_name} /></label>
                    <label className="sd-f"><span><T>{"Email"}</T></span><input name="email" type="email" required defaultValue={m.email ?? ""} /></label>
                    <label className="sd-f"><span><T>{"Sex"}</T></span><select name="gender" defaultValue={m.gender ?? "female"}><option value="female">{tx("Female")}</option><option value="male">{tx("Male")}</option></select></label>
                    <label className="sd-f"><span><T>{"Position"}</T></span><select name="position" defaultValue={m.positions?.[0] ?? "sales_officer"}>{d.positionList.map((p) => <option key={p.id} value={p.id}>{tx(p.label)}</option>)}</select></label>
                    <div className="flex gap-2"><button className="sd-btn sd-btn-blue" disabled={busy}><T>{"Save"}</T></button><button type="button" className="sd-btn" onClick={() => setEditId(null)}><T>{"Cancel"}</T></button></div>
                  </form>
                )}
              </li>
            );
          })}</ul>
        )}
        {!isAdmin && <p className="mt-3 text-[13px] text-[var(--sd-mute)]"><T>{"Only the KIMO admin can add, activate, suspend, update or delete staff."}</T></p>}
      </section>
    </div>
  );
}