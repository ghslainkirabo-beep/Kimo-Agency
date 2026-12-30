"use client";
import { useMemo, useState, type FormEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa } from "@/lib/supabase";
import { destinations } from "@/content/site";
import { ago, type Case, type Client, type StaffData } from "./data";
import { journeyText } from "./Radar";
import { DOC_STATUS, KIND_LABEL, NOTE_KINDS, SERVICES, svc } from "./lifecycle";

const COUNTRIES = [{ code: "rw", country: "Rwanda" }, ...destinations.map((d) => ({ code: d.code, country: d.country }))];
const initials = (s: string) => s.split(/\s+/).map((x) => x[0]).join("").slice(0, 2).toUpperCase();

/** Small helper: run a write, buzz, reload, show the error if the database refused it. */
export function useWrite(reload: () => void) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    setBusy(true); setErr("");
    try {
      const { error } = await p;
      haptic(error ? "error" : "success");
      if (error) { setErr(error.message); return false; }
      reload();
      return true;
    } catch (e) {
      haptic("error");
      setErr(e instanceof Error ? e.message : "No connection. Try again.");
      return false;
    } finally { setBusy(false); }
  };
  return { run, err, busy };
}

export function Clients({ d, reload, focus }: { d: StaffData; reload: () => void; focus?: number }) {
  const tx = useT();
  const [kind, setKind] = useState<Client["kind"]>(d.clients.find((c) => c.id === focus)?.kind ?? "customer");
  const [region, setRegion] = useState<"all" | "rwanda" | "abroad">("all");
  const [q, setQ] = useState("");
  const [archived, setArchived] = useState(false);
const [sel, setSel] = useState<number | undefined>(focus);
const [employerSel, setEmployerSel] = useState<string | undefined>();
const [adding, setAdding] = useState(false);
  const { run, err, busy } = useWrite(reload);

  if (!d.crm) return <Setup />;
 const employerList = d.employers.filter((e) =>
  (region === "all" ||
    (region === "rwanda" ? e.country.toLowerCase() === "rwanda" : e.country.toLowerCase() !== "rwanda")) &&
  (!q || [
    e.contact_name,
    e.company_name,
    e.contact_email,
    e.contact_phone,
    e.country,
    e.city,
    e.employer_type,
    e.verification_status,
  ].some((v) => v?.toLowerCase().includes(q.toLowerCase())))
);

const list = d.clients.filter((c) =>
  c.kind === kind &&
  c.archived === archived &&
  (region === "all" || c.region === region) &&
  (!q || [c.name, c.org, c.phone, c.email, c.city, ...(c.tags ?? [])]
    .some((v) => v?.toLowerCase().includes(q.toLowerCase())))
);

const c = d.clients.find((x) => x.id === sel);
const selectedEmployer = d.employers.find((e) => e.id === employerSel);

  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) || "").trim() || null;
    const ok = await run(supa().from("clients").insert({ kind: s("kind"), name: s("name"), org: s("org"), phone: s("phone"), email: s("email"),
      region: s("region"), country_code: s("country"), city: s("city"), owner: d.me?.full_name ?? null,
      consent_at: f.get("consent") ? new Date().toISOString() : null, consent_source: s("source") }));
    if (ok) { setAdding(false); setKind((s("kind") as Client["kind"]) ?? "customer"); }
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="sd-seg !mb-0" role="tablist">
          {(["customer", "employer", "partner"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setSel(undefined); haptic("tick"); }}>
              <T>{KIND_LABEL[k] + "s"}</T> <span className="tnum">
                 {k === "employer"
  ? d.employers.length
  : d.clients.filter((x) => x.kind === k && !x.archived).length}
              </span>
            </button>
          ))}
        </div>
        <div className="sd-seg !mb-0" role="tablist">
          {(["all", "rwanda", "abroad"] as const).map((r) => <button key={r} role="tab" aria-selected={region === r} onClick={() => setRegion(r)}><T>{r === "all" ? "All" : r === "rwanda" ? "In Rwanda" : "Abroad"}</T></button>)}
        </div>
        <label className="sd-searchbox"><Icon name="search" size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Name, phone, email, tag…")} /></label>
        <label className="ml-auto flex items-center gap-1.5 text-[12.5px] text-[var(--sd-mute)]"><input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} /><T>{"Archived"}</T></label>
        <button className="sd-btn sd-btn-blue" onClick={() => { setAdding(!adding); haptic("tap"); }}><Icon name={adding ? "x" : "users"} size={15} />{adding ? <T>{"Cancel"}</T> : <T>{"Add client"}</T>}</button>
      </div>
      {err && <p role="alert" className="sd-note sd-note-err">{err}</p>}
      {adding && (
        <form onSubmit={add} className="sd-card sd-form">
          <label className="sd-f"><span><T>{"Type"}</T></span><select name="kind" defaultValue={kind}>{(["customer", "employer", "partner"] as const).map((k) => <option key={k} value={k}>{tx(KIND_LABEL[k])}</option>)}</select></label>
          <label className="sd-f"><span><T>{"Full name"}</T> *</span><input name="name" required minLength={2} maxLength={160} /></label>
          <label className="sd-f"><span><T>{"Company / school (optional)"}</T></span><input name="org" maxLength={160} /></label>
          <label className="sd-f"><span><T>{"Phone"}</T></span><input name="phone" inputMode="tel" maxLength={40} placeholder="+250 7…" /></label>
          <label className="sd-f"><span><T>{"Email"}</T></span><input name="email" type="email" maxLength={200} /></label>
          <label className="sd-f"><span><T>{"Where they are"}</T></span><select name="region" defaultValue="rwanda"><option value="rwanda">{tx("In Rwanda")}</option><option value="abroad">{tx("Abroad")}</option></select></label>
          <label className="sd-f"><span><T>{"Country"}</T></span><select name="country" defaultValue="rw">{COUNTRIES.map((x) => <option key={x.code} value={x.code}>{tx(x.country)}</option>)}</select></label>
          <label className="sd-f"><span><T>{"City"}</T></span><input name="city" maxLength={80} /></label>
          <label className="sd-f"><span><T>{"How they reached us"}</T></span><select name="source" defaultValue="office visit">{["office visit", "phone call", "WhatsApp", "website form", "email", "referral", "event"].map((s) => <option key={s} value={s}>{tx(s)}</option>)}</select></label>
          <label className="sd-consent sm:col-span-2"><input type="checkbox" name="consent" required /><span><T>{"The client agreed that KIMO keeps these details to help them, and knows they can ask to see, fix or delete them (Law 058/2021)."}</T></span></label>
          <div className="sm:col-span-2"><button className="sd-btn sd-btn-blue" disabled={busy}><T>{"Save client"}</T></button></div>
        </form>
      )}
       {kind === "employer" ? (
  <div className="sd-split">
    <section className="sd-card sd-list">
      {d.employersError ? (
        <p className="sd-note sd-note-err">
          Employer loading error: {d.employersError}
        </p>
      ) : employerList.length === 0 ? (
        <p className="sd-empty">
          <T>{q ? "No match." : "No employer registrations found."}</T>
        </p>
      ) : (
        <ul className="sd-rows">
          {employerList.map((e) => (
            <li key={e.id}>
              <button
                aria-current={e.id === employerSel || undefined}
                onClick={() => {
                  setEmployerSel(e.id);
                  haptic("tick");
                  if (innerWidth < 1024) {
                    setTimeout(() => {
                      document.querySelector(".sd-detail")?.scrollIntoView({ behavior: "smooth" });
                    }, 60);
                  }
                }}
              >
                <span className="sd-av">
                  {initials(e.company_name || e.contact_name)}
                </span>

                <span className="min-w-0 flex-1">
                  <b>
                    {e.company_name || e.contact_name}
                  </b>
                  <small>
                    {e.contact_name} · {e.contact_email}
                  </small>
                  <small>
                    {e.country}{e.city ? ` · ${e.city}` : ""}
                  </small>
                </span>

                <span className="sd-when">
                  {e.verification_status}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>

    <section className="sd-card sd-detail">
      {selectedEmployer ? (
        <EmployerRegistrationCard e={selectedEmployer} />
      ) : (
        <p className="sd-empty">
          <T>{"Choose an employer to see their registration details."}</T>
        </p>
      )}
    </section>
  </div>
) : (
  <div className="sd-split">
    <section className="sd-card sd-list">
      {list.length === 0 ? (
        <p className="sd-empty">
          <T>{q ? "No match." : "No one here yet. Add a client, or turn an enquiry into a client."}</T>
        </p>
      ) : (
        <ul className="sd-rows">
          {list.map((x) => {
            const open = d.cases.filter((k) => k.client_id === x.id && k.status === "open");
            return (
              <li key={x.id}>
                <button
                  aria-current={x.id === sel || undefined}
                  onClick={() => {
                    setSel(x.id);
                    haptic("tick");
                    if (innerWidth < 1024) {
                      setTimeout(() => {
                        document.querySelector(".sd-detail")?.scrollIntoView({ behavior: "smooth" });
                      }, 60);
                    }
                  }}
                >
                  <span className="sd-av">{initials(x.name)}</span>
                  <span className="min-w-0 flex-1">
                    <b>
                      {x.name}
                      {x.org ? <span className="font-normal text-[var(--sd-mute)]"> · {x.org}</span> : null}
                    </b>
                    <small>
                      {x.country_code ? <span className={`fi fi-${x.country_code} mr-1 rounded-[2px]`} /> : null}
                      {open.map((k) => tx(svc(k.service).label)).join(", ") || tx("No open case")}
                      {x.owner ? ` · ${x.owner}` : ""}
                    </small>
                  </span>
                  <span className="sd-when tnum">{ago(x.updated_at)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>

    <section className="sd-card sd-detail">
      {c ? (
        <ClientCard key={c.id} c={c} d={d} reload={reload} />
      ) : (
        <p className="sd-empty">
          <T>{"Choose a client to see their cases, timeline, documents and tasks."}</T>
        </p>
      )}
    </section>
  </div>
)}
    </div>
  );
}


function EmployerRegistrationCard({ e }: { e: import("./data").EmployerProfile }) {
  const tx = useT();

  const status = e.verification_status.toLowerCase();

  return (
    <div className="grid gap-5">
      <header className="flex items-start gap-3">
        {e.logo_url ? (
          <img
            src={e.logo_url}
            alt="Employer logo"
            className="size-12 rounded-xl object-cover"
          />
        ) : (
          <span className="sd-av !size-11 !text-[14px]">
            {initials(e.company_name || e.contact_name)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="!text-[17px] font-bold">
            {e.company_name || e.contact_name}
          </h2>
          <p className="text-[12.5px] text-[var(--sd-mute)]">
            {e.employer_type} · {e.country}
          </p>
          <span className="sd-chip" data-s={status}>
            {e.verification_status}
          </span>
        </div>
      </header>

      <div className="flex flex-wrap gap-2">
        {e.contact_phone && (
          <a className="sd-btn" href={`tel:${e.contact_phone}`}>
            <Icon name="phone" size={15} />
            {e.contact_phone}
          </a>
        )}

        {e.contact_phone && (
          <a
            className="sd-btn"
            href={`https://wa.me/${e.contact_phone.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="chat" size={15} />
            WhatsApp
          </a>
        )}

        {e.contact_email && (
          <a className="sd-btn" href={`mailto:${e.contact_email}`}>
            <Icon name="mail" size={15} />
            {e.contact_email}
          </a>
        )}
      </div>

      <div>
        <h3 className="sd-h3 mb-3">
          <T>{"Contact information"}</T>
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Info label="Contact person" value={e.contact_name} />
          <Info label="Email" value={e.contact_email} />
          <Info label="Phone" value={e.contact_phone} />
          <Info label="Employer type" value={e.employer_type} />
          <Info label="Company" value={e.company_name} />
          <Info label="Registration number" value={e.registration_number} />
          <Info label="Country" value={e.country} />
          <Info label="City" value={e.city} />
          <Info label="Address" value={e.address} />
          <Info label="Website" value={e.website} />
          <Info label="Registered on" value={new Date(e.created_at).toLocaleString()} />
          <Info label="Last updated" value={new Date(e.updated_at).toLocaleString()} />
        </div>
      </div>

      {e.description && (
        <div>
          <h3 className="sd-h3 mb-2"><T>{"Company description"}</T></h3>
          <p className="text-[13px] text-[var(--sd-mute)]">{e.description}</p>
        </div>
      )}

      {e.verification_document_url && (
        <div>
          <h3 className="sd-h3 mb-2"><T>{"Verification document"}</T></h3>
          <a
            className="sd-btn"
            href={e.verification_document_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="file-text" size={15} />
            <T>{"View document"}</T>
          </a>
        </div>
      )}

      {e.rejection_reason && (
        <div>
          <h3 className="sd-h3 mb-2"><T>{"Rejection reason"}</T></h3>
          <p className="text-[13px] text-[var(--sd-mute)]">{e.rejection_reason}</p>
        </div>
      )}

      <div className="border-t border-[var(--sd-line)] pt-4">
        <p className="text-[11.5px] text-[var(--sd-mute)]">
          Employer ID: {e.id}
        </p>
        <p className="text-[11.5px] text-[var(--sd-mute)]">
          User ID: {e.user_id}
        </p>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-[var(--sd-mute)]">{label}</p>
      <p className="break-words text-[13px] font-medium">
        {value || "—"}
      </p>
    </div>
  );
}

function ClientCard({ c, d, reload }: { c: Client; d: StaffData; reload: () => void }) {
  const tx = useT();
  const { run, err, busy } = useWrite(reload);
  const cases = d.cases.filter((k) => k.client_id === c.id);
  const [caseId, setCaseId] = useState<number | undefined>(cases.find((k) => k.status === "open")?.id ?? cases[0]?.id);
  const [opening, setOpening] = useState(cases.length === 0);
  const [erase, setErase] = useState(false);
  const notes = d.notes.filter((n) => n.client_id === c.id);
  const tasks = d.tasks.filter((t) => t.client_id === c.id);
  const admin = d.me?.role === "admin";
  const services = SERVICES.filter((s) => s.who === c.kind);
  const now = Date.now(); // eslint-disable-line react-hooks/purity

  const openCase = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) || "").trim() || null;
    const service = s("service")!; const sv = svc(service);
    const { data, error } = await supa().from("cases").insert({ client_id: c.id, service, region: sv.region === "both" ? c.region : sv.region,
      destination: s("destination"), title: `${c.name} · ${sv.label}${s("destination") ? ` · ${s("destination")}` : ""}`, assigned_to: d.me?.full_name ?? null, due_on: s("due") }).select("id").single();
    if (error) { haptic("error"); return run(Promise.resolve({ error })); }
    await supa().from("case_docs").insert(sv.docs.map((name) => ({ case_id: data.id, name })));
    haptic("success"); setOpening(false); setCaseId(data.id); reload();
  };

  return (
    <div className="grid gap-5">
      <header className="flex items-start gap-3">
        <span className="sd-av !size-11 !text-[14px]">{initials(c.name)}</span>
        <div className="min-w-0 flex-1">
          <h2 className="!text-[17px] font-bold">{c.name}</h2>
          <p className="text-[12.5px] text-[var(--sd-mute)]"><T>{KIND_LABEL[c.kind]}</T>{c.org ? ` · ${c.org}` : ""} · <T>{c.region === "rwanda" ? "In Rwanda" : "Abroad"}</T>{c.city ? ` · ${c.city}` : ""}</p>
          <p className="mt-1 text-[11.5px] text-[var(--sd-mute)]">{c.consent_at ? <T vars={{ d: new Date(c.consent_at).toLocaleDateString(), s: c.consent_source ?? "" }}>{"Consent given {d} · {s}"}</T> : <span className="text-[var(--sd-c)]"><T>{"No consent recorded: ask before using their details"}</T></span>}</p>
        </div>
        <select className="sd-mini" aria-label={tx("Who looks after this client")} value={c.owner ?? ""} disabled={busy || !!c.erased_at} onChange={(e) => run(supa().from("clients").update({ owner: e.target.value || null }).eq("id", c.id))}>
          <option value="">{tx("No owner")}</option>{d.team.filter((m) => m.active).map((m) => <option key={m.user_id} value={m.full_name}>{m.full_name}</option>)}
        </select>
      </header>
      {!c.erased_at && <div className="flex flex-wrap gap-2">
        {c.phone && <a className="sd-btn" href={`tel:${c.phone}`}><Icon name="phone" size={15} />{c.phone}</a>}
        {c.phone && <a className="sd-btn" href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener"><Icon name="chat" size={15} />WhatsApp</a>}
        {c.email && <a className="sd-btn" href={`mailto:${c.email}`}><Icon name="mail" size={15} />{c.email}</a>}
      </div>}
      {err && <p role="alert" className="sd-note sd-note-err">{err}</p>}

      {/* cases */}
      <div>
        <div className="mb-2 flex items-center justify-between"><h3 className="sd-h3"><T>{"Cases"}</T></h3>{!c.erased_at && <button className="sd-link" onClick={() => setOpening(!opening)}><T>{opening ? "Cancel" : "Open a case"}</T></button>}</div>
        {opening && (
          <form onSubmit={openCase} className="sd-inline">
            <select name="service" required aria-label={tx("Service")}>{services.map((s) => <option key={s.id} value={s.id}>{tx(s.label)}</option>)}</select>
            <input name="destination" placeholder={tx("Country or place (optional)")} maxLength={80} />
            <input name="due" type="date" aria-label={tx("Target date")} />
            <button className="sd-btn sd-btn-blue" disabled={busy}><T>{"Open"}</T></button>
          </form>
        )}
        {cases.length > 1 && <div className="sd-seg mt-2">{cases.map((k) => <button key={k.id} aria-selected={caseId === k.id} onClick={() => setCaseId(k.id)}><T>{svc(k.service).label}</T>{k.status !== "open" ? ` · ${tx(k.status)}` : ""}</button>)}</div>}
        {cases.filter((k) => k.id === caseId).map((k) => <CaseCard key={k.id} k={k} d={d} reload={reload} />)}
      </div>

      {/* timeline */}
      <div>
        <h3 className="sd-h3 mb-2"><T>{"Timeline"}</T></h3>
        {!c.erased_at && <form className="sd-inline" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const el = e.currentTarget;
          if (await run(supa().from("case_notes").insert({ client_id: c.id, case_id: caseId ?? null, kind: String(f.get("kind")), body: String(f.get("body")).trim() }))) el.reset(); }}>
          <select name="kind" aria-label={tx("Type")}>{NOTE_KINDS.map((k) => <option key={k} value={k}>{tx(k === "note" ? "Note" : k === "call" ? "Call" : k === "whatsapp" ? "WhatsApp" : k === "email" ? "Email" : k === "meeting" ? "Meeting" : "Office visit")}</option>)}</select>
          <input name="body" required maxLength={4000} placeholder={tx("What happened, what was agreed…")} className="flex-1" />
          <button className="sd-btn sd-btn-blue" disabled={busy}><T>{"Add"}</T></button>
        </form>}
        {notes.length === 0 ? <p className="sd-empty"><T>{"Nothing written yet."}</T></p> : (
          <ol className="sd-tl">{notes.slice(0, 30).map((n) => <li key={n.id} data-k={n.kind}><span className="tnum">{ago(n.at, now)}</span><p><b>{n.by ?? "—"}</b> · <T>{n.kind === "stage" ? "moved the case" : n.kind}</T><br />{n.body}</p></li>)}</ol>
        )}
      </div>

      {/* tasks */}
      <div>
        <h3 className="sd-h3 mb-2"><T>{"Follow-ups"}</T></h3>
        {!c.erased_at && <form className="sd-inline" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const el = e.currentTarget;
          if (await run(supa().from("tasks").insert({ title: String(f.get("title")).trim(), due_at: new Date(String(f.get("due"))).toISOString(), client_id: c.id, case_id: caseId ?? null, assigned_to: String(f.get("who") || "") || d.me?.full_name }))) el.reset(); }}>
          <input name="title" required minLength={2} maxLength={200} placeholder={tx("e.g. Call back about the visa appointment")} className="flex-1" />
          <input name="due" type="datetime-local" required aria-label={tx("When")} />
          <select name="who" aria-label={tx("Who")} defaultValue={d.me?.full_name}>{d.team.filter((m) => m.active).map((m) => <option key={m.user_id} value={m.full_name}>{m.full_name}</option>)}</select>
          <button className="sd-btn sd-btn-blue" disabled={busy}><T>{"Add"}</T></button>
        </form>}
        <TaskList tasks={tasks} reload={reload} now={now} />
      </div>

      {/* record actions */}
      <footer className="flex flex-wrap gap-2 border-t border-[var(--sd-line)] pt-4">
        {!c.erased_at && <button className="sd-btn" disabled={busy} onClick={() => run(supa().from("clients").update({ archived: !c.archived }).eq("id", c.id))}><T>{c.archived ? "Restore" : "Archive"}</T></button>}
        {!c.erased_at && <button className="sd-btn" disabled={busy} onClick={() => run(supa().from("data_requests").insert({ client_id: c.id, name: c.name, contact: c.phone ?? c.email, kind: "access", detail: "Client asked to see the data KIMO keeps" }))}><T>{"Log a data request"}</T></button>}
        {admin && !c.erased_at && (erase
          ? <><button className="sd-btn sd-btn-red" disabled={busy} onClick={async () => { await run(supa().rpc("erase_client", { cid: c.id })); setErase(false); }}><T>{"Yes, erase their details"}</T></button><button className="sd-btn" onClick={() => setErase(false)}><T>{"Keep"}</T></button></>
          : <button className="sd-btn ml-auto text-[var(--sd-c)]" onClick={() => setErase(true)}><T>{"Erase on request"}</T></button>)}
        {c.erased_at && <p className="text-[12.5px] text-[var(--sd-mute)]"><T vars={{ d: new Date(c.erased_at).toLocaleDateString() }}>{"Details erased on request on {d}. The history stays, without who it was."}</T></p>}
      </footer>
    </div>
  );
}

function CaseCard({ k, d, reload }: { k: Case; d: StaffData; reload: () => void }) {
  const tx = useT();
  const { run, err, busy } = useWrite(reload);
  const sv = svc(k.service);
  const docs = d.docs.filter((x) => x.case_id === k.id).sort((a, b) => sv.docs.indexOf(a.name) - sv.docs.indexOf(b.name));
  const ready = docs.filter((x) => x.status === "verified" || x.status === "not-needed").length;
  const move = (to: number) => run(supa().from("cases").update({ stage: to, ...(to >= sv.steps.length - 1 ? {} : {}) }).eq("id", k.id));
  const last = k.stage >= sv.steps.length - 1;
  return (
    <div className="sd-case">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px]"><b><T>{sv.label}</T></b>{k.destination ? ` · ${k.destination}` : ""} <span className="sd-chip" data-s={k.status}><T>{k.status === "open" ? "Open" : k.status === "paused" ? "Paused" : k.status === "done" ? "Done" : "Lost"}</T></span></p>
        <div className="flex gap-1.5">
          <select className="sd-mini" aria-label={tx("Who works on it")} value={k.assigned_to ?? ""} disabled={busy} onChange={(e) => run(supa().from("cases").update({ assigned_to: e.target.value || null }).eq("id", k.id))}><option value="">—</option>{d.team.filter((m) => m.active).map((m) => <option key={m.user_id} value={m.full_name}>{m.full_name}</option>)}</select>
          <select className="sd-mini" aria-label={tx("Status")} value={k.status} disabled={busy} onChange={(e) => run(supa().from("cases").update({ status: e.target.value }).eq("id", k.id))}>{["open", "paused", "done", "lost"].map((s) => <option key={s} value={s}>{tx(s === "open" ? "Open" : s === "paused" ? "Paused" : s === "done" ? "Done" : "Lost")}</option>)}</select>
        </div>
      </div>
      <ol className="sd-steps" style={{ ["--n" as string]: sv.steps.length }}>
        {sv.steps.map((s, i) => <li key={s} data-state={i < k.stage ? "done" : i === k.stage ? "now" : undefined}><i /><span><T>{s}</T></span></li>)}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <p className="mr-auto text-[12.5px] text-[var(--sd-mute)]"><T vars={{ a: k.stage + 1, b: sv.steps.length }}>{"Step {a} of {b}"}</T>{k.due_on ? <> · <T vars={{ d: new Date(k.due_on).toLocaleDateString() }}>{"target {d}"}</T></> : null}</p>
        {k.stage > 0 && <button className="sd-btn" disabled={busy || k.status !== "open"} onClick={() => move(k.stage - 1)}><T>{"Back a step"}</T></button>}
        {!last && <button className="sd-btn sd-btn-blue" disabled={busy || k.status !== "open"} onClick={() => move(k.stage + 1)}><T vars={{ s: tx(sv.steps[k.stage + 1]) }}>{"Done → {s}"}</T></button>}
        {(() => { const c = d.clients.find((x) => x.id === k.client_id); return c && !c.erased_at ? <a className="sd-btn" href={`https://wa.me/${(c.phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(journeyText(c, k))}`} target="_blank" rel="noopener" onClick={() => haptic("tap")}><Icon name="chat" size={14} /><T>{"Send progress"}</T></a> : null; })()}
        {last && k.status === "open" && <button className="sd-btn sd-btn-blue" disabled={busy} onClick={() => run(supa().from("cases").update({ status: "done" }).eq("id", k.id))}><T>{"Close as done"}</T></button>}
      </div>
      {err && <p role="alert" className="sd-note sd-note-err mt-2">{err}</p>}
      <details className="sd-docs" open={docs.some((x) => x.status === "needed" || x.status === "expired")}>
        <summary><T>{"Documents"}</T> <span className="tnum">{ready}/{docs.length}</span> <small><T>{"status only: originals are seen in the office, never uploaded"}</T></small></summary>
        <ul>{docs.map((x) => {
          const soon = x.expires_on && +new Date(x.expires_on) - Date.now() < 90 * 864e5; // eslint-disable-line react-hooks/purity
          return (
            <li key={x.id}><span className="sd-dot" data-doc={x.status} /><span className="min-w-0 flex-1"><T>{x.name}</T>{x.expires_on ? <small data-soon={soon || undefined}> · <T vars={{ d: new Date(x.expires_on).toLocaleDateString() }}>{"expires {d}"}</T></small> : null}</span>
              <input type="date" className="sd-mini" aria-label={tx("Expiry date")} value={x.expires_on ?? ""} onChange={(e) => run(supa().from("case_docs").update({ expires_on: e.target.value || null }).eq("id", x.id))} />
              <select className="sd-mini" aria-label={tx("Document status")} value={x.status} onChange={(e) => run(supa().from("case_docs").update({ status: e.target.value }).eq("id", x.id))}>{DOC_STATUS.map((s) => <option key={s.id} value={s.id}>{tx(s.label)}</option>)}</select></li>
          );
        })}</ul>
        <form className="sd-inline mt-2" onSubmit={async (e) => { e.preventDefault(); const el = e.currentTarget; const name = String(new FormData(el).get("name")).trim(); if (await run(supa().from("case_docs").insert({ case_id: k.id, name }))) el.reset(); }}>
          <input name="name" required minLength={2} maxLength={120} placeholder={tx("Another document…")} className="flex-1" /><button className="sd-btn"><T>{"Add"}</T></button>
        </form>
      </details>
    </div>
  );
}

export function TaskList({ tasks, reload, now, showClient }: { tasks: StaffData["tasks"]; reload: () => void; now: number; showClient?: (id: number) => string | undefined }) {
  const { run } = useWrite(reload);
  const sorted = useMemo(() => [...tasks].sort((a, b) => (a.done_at ? 1 : 0) - (b.done_at ? 1 : 0) || +new Date(a.due_at) - +new Date(b.due_at)), [tasks]);
  if (!sorted.length) return <p className="sd-empty"><T>{"No follow-up planned."}</T></p>;
  return (
    <ul className="sd-tasks">{sorted.slice(0, 40).map((t) => {
      const late = !t.done_at && +new Date(t.due_at) < now;
      return (
        <li key={t.id} data-done={t.done_at ? "" : undefined}>
          <button className="sd-check" aria-label="Done" aria-pressed={!!t.done_at} disabled={!!t.done_at} onClick={() => run(supa().from("tasks").update({ done_at: new Date().toISOString() }).eq("id", t.id))}><Icon name="check" size={13} /></button>
          <span className="min-w-0 flex-1"><b>{t.title}</b><small>{showClient && t.client_id ? `${showClient(t.client_id)} · ` : ""}{t.assigned_to ?? "—"}{t.done_at ? ` · ✓ ${t.done_by ?? ""}` : ""}</small></span>
          <span className="sd-when tnum" data-soon={late || undefined}>{new Date(t.due_at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
        </li>
      );
    })}</ul>
  );
}

export function Setup() {
  return (
    <section className="sd-card max-w-xl">
      <h2 className="!text-[15px] font-bold"><T>{"Client care is waiting for its database tables"}</T></h2>
      <p className="mt-2 text-[13.5px] text-[var(--sd-mute)]"><T>{"An admin applies migration 0007_crm.sql in Supabase once. After that, clients, cases, documents, follow-ups and data requests appear here."}</T></p>
    </section>
  );
}
