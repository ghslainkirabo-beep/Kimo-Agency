"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { DAY, ago, type Case, type Client, type StaffData } from "./data";
import { svc } from "./lifecycle";
import { Setup } from "./Clients";

// KIMO's own features, on the staff side (5 Dec 2026):
// Journey Tracker (a case followed like a parcel, sent to the client), Document Radar (what expires soon),
// Scam Shield check, ready WhatsApp messages, and a Cmd+K command bar.

const wa = (phone: string | null, text: string) => phone ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
const first = (name: string) => name.replace(/^SAMPLE · /, "").split(/\s+/)[0];

/** The parcel-style progress message for one case. */
export function journeyText(c: Client, k: Case) {
  const sv = svc(k.service);
  const lines = sv.steps.map((s, i) => `${i < k.stage ? "✅" : i === k.stage ? "🔵" : "⚪"} ${s}`);
  const next = sv.steps[k.stage + 1];
  return `Hello ${first(c.name)}, here is where your ${sv.label.toLowerCase()} journey with KIMO SAFARIS stands${k.destination ? ` (${k.destination})` : ""}:\n\n${lines.join("\n")}\n\n${next ? `Next step: ${next}.` : "This is the last step."} Any question, reply here.\nKIMO SAFARIS · Remera, Kigali`;
}

export function Radar({ d, open }: { d: StaffData; open: (view: string, id?: number) => void }) {
  if (!d.crm) return <Setup />;
  const now = Date.now(); // eslint-disable-line react-hooks/purity
  const client = (id: number) => d.clients.find((c) => c.id === id);
  const caseOf = (id: number) => d.cases.find((k) => k.id === id);
  const docs = d.docs.filter((x) => x.expires_on && x.status !== "not-needed" && +new Date(x.expires_on) - now < 180 * DAY)
    .sort((a, b) => +new Date(a.expires_on!) - +new Date(b.expires_on!));
  const missing = d.cases.filter((k) => k.status === "open").map((k) => ({ k, n: d.docs.filter((x) => x.case_id === k.id && (x.status === "needed" || x.status === "expired")).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  const quiet = d.cases.filter((k) => k.status === "open" && now - +new Date(k.updated_at) > 7 * DAY);
  const late = d.cases.filter((k) => k.status === "open" && k.due_on && +new Date(k.due_on) < now);
  const reqs = d.requests.filter((r) => r.status === "open" && +new Date(r.due_at) - now < 7 * DAY);
  const score = docs.filter((x) => +new Date(x.expires_on!) < now).length * 3 + late.length * 2 + quiet.length + reqs.length * 3;
  return (
    <div className="sd-radar">
      <section className="sd-card sd-radar-hero" style={{ ["--i" as string]: 0 }}>
        <div className="sd-sweep" aria-hidden><i /><b /></div>
        <div>
          <h2 className="!text-[15px] font-bold"><T>{"Radar"}</T></h2>
          <p className="mt-1 text-[13px] text-[var(--sd-mute)]"><T>{"What needs a person before it becomes a problem: documents that expire, papers still missing, cases nobody touched, promises past their date."}</T></p>
          <p className="mt-3 flex flex-wrap gap-2">
            <span className="sd-chip" data-s={score ? "lost" : "done"}>{score ? <T vars={{ n: docs.length + late.length + quiet.length + reqs.length }}>{"{n} things to look at"}</T> : <T>{"All clear"}</T>}</span>
          </p>
        </div>
      </section>

      <section className="sd-card" style={{ ["--i" as string]: 1 }}>
        <header className="sd-card-h"><h2><T>{"Documents expiring"}</T> <span className="sd-chip tnum">{docs.length}</span></h2><small className="text-[11.5px] text-[var(--sd-mute)]"><T>{"next 6 months"}</T></small></header>
        {docs.length === 0 ? <p className="sd-empty"><T>{"No dated document expires in the next 6 months."}</T></p> : (
          <ul className="sd-rows">{docs.map((x) => {
            const k = caseOf(x.case_id); const c = k && client(k.client_id); if (!k || !c) return null;
            const days = Math.round((+new Date(x.expires_on!) - now) / DAY);
            return (
              <li key={x.id}><div className="sd-jobrow">
                <span className="sd-days tnum" data-c={days < 0 ? "c" : days < 90 ? "b" : "a"}>{days < 0 ? "!" : days}<small>{days < 0 ? "" : "d"}</small></span>
                <button className="min-w-0 flex-1 text-left" onClick={() => open("clients", c.id)}><b>{c.name}</b><small><T>{x.name}</T> · {days < 0 ? <T>{"expired"}</T> : <T vars={{ d: new Date(x.expires_on!).toLocaleDateString() }}>{"expires {d}"}</T>}</small></button>
                <a className="sd-btn" href={wa(c.phone, `Hello ${first(c.name)}, KIMO SAFARIS here. Your ${x.name.toLowerCase()} ${days < 0 ? "has expired" : `expires on ${new Date(x.expires_on!).toLocaleDateString()}`}. Renew it early so your ${svc(k.service).label.toLowerCase()} plan is not delayed. We can help with the steps.`)} target="_blank" rel="noopener" onClick={() => haptic("tap")}><Icon name="chat" size={14} /><T>{"Remind"}</T></a>
              </div></li>
            );
          })}</ul>
        )}
      </section>

      <section className="sd-card" style={{ ["--i" as string]: 2 }}>
        <header className="sd-card-h"><h2><T>{"Papers still missing"}</T> <span className="sd-chip tnum">{missing.length}</span></h2></header>
        {missing.length === 0 ? <p className="sd-empty"><T>{"Every open case has its papers."}</T></p> : (
          <ul className="sd-rows">{missing.slice(0, 12).map(({ k, n }) => { const c = client(k.client_id); if (!c) return null; const need = d.docs.filter((x) => x.case_id === k.id && (x.status === "needed" || x.status === "expired")).map((x) => x.name);
            return (
              <li key={k.id}><div className="sd-jobrow">
                <span className="sd-days tnum" data-c="b">{n}</span>
                <button className="min-w-0 flex-1 text-left" onClick={() => open("clients", c.id)}><b>{c.name}</b><small><T>{svc(k.service).label}</T> · {need.join(", ")}</small></button>
                <a className="sd-btn" href={wa(c.phone, `Hello ${first(c.name)}, KIMO SAFARIS here. For your ${svc(k.service).label.toLowerCase()} file we still need:\n${need.map((x) => `• ${x}`).join("\n")}\nBring the originals to our office in Remera, or tell us when you can come.`)} target="_blank" rel="noopener"><Icon name="chat" size={14} /><T>{"Ask"}</T></a>
              </div></li>
            ); })}</ul>
        )}
      </section>

      <section className="sd-card" style={{ ["--i" as string]: 3 }}>
        <header className="sd-card-h"><h2><T>{"Gone quiet or late"}</T> <span className="sd-chip tnum">{quiet.length + late.length}</span></h2></header>
        {quiet.length + late.length === 0 ? <p className="sd-empty"><T>{"Every case moved this week and none is past its date."}</T></p> : (
          <ul className="sd-rows">{[...late, ...quiet.filter((k) => !late.includes(k))].map((k) => { const c = client(k.client_id); if (!c) return null; const isLate = late.includes(k);
            return (
              <li key={k.id}><button onClick={() => open("clients", c.id)}>
                <span className="sd-dot" data-s={isLate ? "new" : "contacted"} />
                <span className="min-w-0 flex-1"><b>{c.name}</b><small><T>{svc(k.service).label}</T> · <T>{svc(k.service).steps[k.stage]}</T>{k.assigned_to ? ` · ${k.assigned_to}` : ""}</small></span>
                <span className="sd-when tnum" data-soon={isLate || undefined}>{isLate ? <T vars={{ d: new Date(k.due_on!).toLocaleDateString() }}>{"due {d}"}</T> : <T vars={{ t: ago(k.updated_at, now) }}>{"quiet {t}"}</T>}</span>
              </button></li>
            ); })}</ul>
        )}
      </section>

      {reqs.length > 0 && <section className="sd-card" style={{ ["--i" as string]: 4 }}>
        <header className="sd-card-h"><h2><T>{"Data requests due within a week"}</T> <span className="sd-chip tnum" data-s="lost">{reqs.length}</span></h2><button className="sd-link" onClick={() => open("data")}><T>{"Open"}</T></button></header>
        <ul className="sd-rows">{reqs.map((r) => <li key={r.id}><div className="sd-jobrow"><span className="sd-dot" data-s="new" /><span className="flex-1"><b>{r.name}</b><small>{r.kind}</small></span><span className="sd-when tnum" data-soon>{new Date(r.due_at).toLocaleDateString()}</span></div></li>)}</ul>
      </section>}
    </div>
  );
}

const TEMPLATES = [
  { id: "welcome", label: "Welcome", text: "Hello {name}, thank you for choosing KIMO SAFARIS. I am {me} and I will follow your file. We will always give you a written price before you pay anything. You can reach me here on WhatsApp." },
  { id: "docs", label: "Document list", text: "Hello {name}, to start your file please prepare these originals: passport, national ID, diplomas and transcripts. Bring them to our office in Remera; we look at the originals and give them back the same day. We never ask you to send documents by WhatsApp." },
  { id: "appointment", label: "Appointment reminder", text: "Hello {name}, a reminder of your appointment with KIMO SAFARIS on {date}. Please come 10 minutes early with your passport. Reply here if you need to change the time." },
  { id: "waiting", label: "Waiting for a decision", text: "Hello {name}, your application is with the embassy / school. Decisions usually take several weeks and nobody can speed them up for money. We will tell you the moment we hear anything." },
  { id: "scam", label: "Scam warning", text: "Hello {name}, a reminder from KIMO SAFARIS: nobody can promise a visa, and real employers abroad never ask you to pay for a job. If someone asks for money by MoMo to 'secure' a place, stop and call us first." },
  { id: "arrived", label: "After arrival", text: "Hello {name}, welcome to {place}! How was the trip, and is everything in order with your accommodation? We will check on you again in a few weeks. Safe settling in." },
] as const;

const SHIELD = [
  { q: "The agency or employer has a licence we checked ourselves (MIFOTRA, RDB or the country's official register)", good: true },
  { q: "The offer has a real company name, address and a website older than this year", good: true },
  { q: "A written contract is given before travel, in a language the client reads", good: true },
  { q: "The client is asked to pay a 'job fee', 'visa guarantee' or deposit to a personal MoMo or bank account", good: false },
  { q: "They promise a visa, or say it is guaranteed", good: false },
  { q: "The salary is far above what the same job pays in that country", good: false },
  { q: "They ask for the original passport to be sent or handed over", good: false },
  { q: "They push for a decision today ('only 2 places left')", good: false },
] as const;

export function Tools({ d }: { d: StaffData }) {
  const tx = useT();
  const [tpl, setTpl] = useState<string>("welcome");
  const [to, setTo] = useState<number | "">("");
  const [ans, setAns] = useState<Record<number, boolean | undefined>>({});
  const [copied, setCopied] = useState(false);
  const c = d.clients.find((x) => x.id === to);
  const text = (TEMPLATES.find((t) => t.id === tpl)?.text ?? "").replace("{name}", c ? first(c.name) : "{name}").replace("{me}", d.me?.full_name.split(/\s+/)[0] ?? "").replace("{place}", d.cases.find((k) => k.client_id === c?.id)?.destination ?? "{place}");
  const [draft, setDraft] = useState(text);
  useEffect(() => { setDraft(text); }, [text]); // eslint-disable-line react-hooks/set-state-in-effect -- reset the editable draft when the template or client changes
  const asked = Object.keys(ans).length;
  const red = SHIELD.filter((s, i) => ans[i] !== undefined && ans[i] !== s.good).length;
  return (
    <div className="sd-tools">
      <section className="sd-card" style={{ ["--i" as string]: 0 }}>
        <header className="sd-card-h"><h2><T>{"WhatsApp messages"}</T></h2><small className="text-[11.5px] text-[var(--sd-mute)]"><T>{"Edit before sending. Never ask for documents by WhatsApp."}</T></small></header>
        <div className="sd-seg">{TEMPLATES.map((t) => <button key={t.id} aria-selected={tpl === t.id} onClick={() => { setTpl(t.id); haptic("tick"); }}><T>{t.label}</T></button>)}</div>
        <label className="sd-f mb-2"><span><T>{"To"}</T></span><select value={to} onChange={(e) => setTo(e.target.value ? +e.target.value : "")}><option value="">{tx("Choose a client (optional)")}</option>{d.clients.filter((x) => !x.archived).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <textarea className="sd-msg" rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <div className="mt-2 flex flex-wrap gap-2">
          <a className="sd-btn sd-btn-blue" href={wa(c?.phone ?? null, draft)} target="_blank" rel="noopener" onClick={() => haptic("success")}><Icon name="chat" size={14} /><T>{"Open in WhatsApp"}</T></a>
          <button className="sd-btn" onClick={async () => { try { await navigator.clipboard.writeText(draft); setCopied(true); haptic("success"); setTimeout(() => setCopied(false), 1600); } catch { haptic("error"); } }}><Icon name={copied ? "check" : "doc"} size={14} />{copied ? <T>{"Copied"}</T> : <T>{"Copy"}</T>}</button>
        </div>
      </section>

      <section className="sd-card" style={{ ["--i" as string]: 1 }}>
        <header className="sd-card-h"><h2><Icon name="shield" size={16} /><T>{"Scam Shield check"}</T></h2>{asked > 0 && <button className="sd-link" onClick={() => setAns({})}><T>{"Reset"}</T></button>}</header>
        <p className="mb-3 text-[12.5px] text-[var(--sd-mute)]"><T>{"Go through an offer a client brought (job, school, visa 'agent'). One red answer is enough to stop and verify."}</T></p>
        <ol className="sd-shield">{SHIELD.map((s, i) => (
          <li key={i} data-bad={ans[i] !== undefined && ans[i] !== s.good ? "" : undefined}>
            <span><T>{s.q}</T></span>
            <span className="sd-yn"><button aria-pressed={ans[i] === true} onClick={() => { setAns({ ...ans, [i]: true }); haptic("tick"); }}><T>{"Yes"}</T></button><button aria-pressed={ans[i] === false} onClick={() => { setAns({ ...ans, [i]: false }); haptic("tick"); }}><T>{"No"}</T></button></span>
          </li>
        ))}</ol>
        <p className="sd-verdict" data-v={asked === 0 ? undefined : red ? "red" : asked === SHIELD.length ? "ok" : "wait"}>
          {asked === 0 ? <T>{"Answer the questions to get a verdict."}</T> : red ? <T vars={{ n: red }}>{"{n} warning signs. Do not pay or travel. Verify the licence and tell the client in writing."}</T> : asked === SHIELD.length ? <T>{"No warning sign. Still keep the written contract and the licence number in the client's file."}</T> : <T vars={{ n: SHIELD.length - asked }}>{"No warning sign yet. {n} questions left."}</T>}
        </p>
      </section>
    </div>
  );
}

/** Cmd/Ctrl+K: jump to any client, enquiry, job or page. */
export function CommandBar({ d, go, openState }: { d: StaffData; go: (view: string, id?: number) => void; openState: [boolean, (b: boolean) => void] }) {
  const tx = useT();
  const [open, setOpen] = openState;
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // capture first, so the public site's search palette does not open on top of the staff one
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); e.stopImmediatePropagation(); setOpen(!open); } if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", k, { capture: true }); return () => removeEventListener("keydown", k, { capture: true });
  }, [open, setOpen]);
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => input.current?.focus(), 20); } }, [open]); // eslint-disable-line react-hooks/set-state-in-effect
  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    const views = [["overview", "Overview"], ["radar", "Radar"], ["clients", "Clients"], ["cases", "Cases"], ["tasks", "Follow-ups"], ["tools", "Tools"], ["enquiries", "Enquiries"], ["applications", "Applications"], ["jobs", "Jobs"], ["posting", "Posting studio"], ["cvstudio", "CV Studio"], ["data", "Data"], ["activity", "Activity"]].map(([v, l]) => ({ k: "Go to", label: tx(l), run: () => go(v) }));
    if (!s) return views;
    const hit = (...v: (string | null | undefined)[]) => v.some((x) => x?.toLowerCase().includes(s));
    return [
      ...views.filter((v) => v.label.toLowerCase().includes(s)),
      ...d.clients.filter((c) => hit(c.name, c.phone, c.email, c.org)).slice(0, 8).map((c) => ({ k: tx("Client"), label: c.name, run: () => go("clients", c.id) })),
      ...d.enquiries.filter((e) => hit(e.name, e.phone, e.email, e.ref)).slice(0, 6).map((e) => ({ k: tx("Enquiry"), label: `${e.name}${e.ref ? ` · ${e.ref}` : ""}`, run: () => go("enquiries", e.id) })),
      ...d.jobs.filter((j) => hit(j.title, j.employer)).slice(0, 5).map((j) => ({ k: tx("Job"), label: j.title, run: () => go("jobs") })),
    ];
  }, [q, d, go, tx]);
  if (!open) return null;
  const pick = (n: number) => { const it = items[n]; if (it) { it.run(); setOpen(false); haptic("tap"); } };
  return (
    <div className="sd-cmd-wrap" onClick={() => setOpen(false)}>
      <div className="sd-cmd" role="dialog" aria-label={tx("Search the workspace")} onClick={(e) => e.stopPropagation()}>
        <label><Icon name="search" size={16} /><input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder={tx("Search clients, enquiries, jobs, pages…")}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(items.length - 1, i + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, i - 1)); } if (e.key === "Enter") pick(i); }} /><kbd>esc</kbd></label>
        <ul>{items.length === 0 ? <li className="sd-empty px-3"><T>{"No match."}</T></li> : items.map((it, n) => (
          <li key={n}><button aria-selected={n === i} onMouseEnter={() => setI(n)} onClick={() => pick(n)}><small>{it.k}</small><span>{it.label}</span><Icon name="arrow" size={13} /></button></li>
        ))}</ul>
      </div>
    </div>
  );
}
