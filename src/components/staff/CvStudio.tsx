"use client";
import { useEffect, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";

// KIMO CV Studio for staff (22 Dec 2026). Open to every position (no right needed).
// 9 editorial formats in 5 categories, following the user's Figma CV reference (22 Dec 2026):
// serif mastheads, mono section labels, thin typographic rules, restrained colour, cream/ivory paper (less white).
// Everything typed stays on this staff device (localStorage) and prints from the browser as an A4 PDF.

export type StudioCv = {
  name: string; role: string; email: string; phone: string; city: string; summary: string;
  experience: string; education: string; certificates: string; publications: string; skills: string; languages: string;
};
const EMPTY: StudioCv = {
  name: "", role: "", email: "", phone: "", city: "Kigali, Rwanda", summary: "",
  experience: "", education: "", certificates: "", publications: "", skills: "", languages: "Kinyarwanda, English, French",
};
export const CATEGORIES = [
  { id: "all", label: "All formats" },
  { id: "heritage", label: "Heritage" },
  { id: "classic", label: "Classic" },
  { id: "editorial", label: "Editorial" },
  { id: "modern", label: "Modern" },
  { id: "academic", label: "Academic" },
] as const;
export const FORMATS = [
  { id: "imigongo", name: "Imigongo", cat: "heritage", note: "Rwanda chevron band in terracotta and navy" },
  { id: "regent", name: "Regent", cat: "classic", note: "Centred serif, navy rules — executive" },
  { id: "atelier", name: "Atelier", cat: "classic", note: "Burgundy serif on warm ivory" },
  { id: "verdant", name: "Verdant", cat: "editorial", note: "Sage side column, serif headings" },
  { id: "copperleaf", name: "Copperleaf", cat: "editorial", note: "Cream paper, copper accents, dark panel" },
  { id: "marquee", name: "Marquee", cat: "modern", note: "Plum header, label column grid" },
  { id: "cobalt", name: "Cobalt", cat: "modern", note: "Swiss grid in cobalt, mono labels" },
  { id: "pivot", name: "Pivot", cat: "modern", note: "Forest header, numbered project cards" },
  { id: "scholar", name: "Scholar", cat: "academic", note: "Academic CV with research and publications" },
] as const;
type TplId = (typeof FORMATS)[number]["id"];
type CatId = (typeof CATEGORIES)[number]["id"];
const KEY = "kimo-cv-studio";
const FOOT = "Prepared with KIMO SAFARIS · kimotravelagency.com";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const tags = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);

type Entry = { title: string; org: string; meta: string; detail: string; ph?: boolean };
type VM = {
  name: string; role: string; contact: string[]; summary: string; summaryPh: boolean;
  exp: Entry[]; edu: Entry[]; cert: Entry[]; pub: string[]; pubPh: boolean;
  skills: string[]; skillsPh: boolean; langs: string[]; langsPh: boolean;
};

/** "Role — Employer, City (2022–now): what you achieved" → title / org / dates / detail */
function parseEntry(line: string): Entry {
  const cut = line.search(/:\s+/);
  const head = (cut > -1 ? line.slice(0, cut) : line).trim();
  const detail = cut > -1 ? line.slice(cut).replace(/^:\s+/, "").trim() : "";
  let h = head; let meta = "";
  const p = h.match(/^(.*?)\s*\(([^()]*\d[^()]*)\)\s*$/);
  if (p) { h = p[1].trim(); meta = p[2].trim(); }
  else { const y = h.match(/^(.*?)[,·]\s*((?:19|20)\d{2}[^,]*)$/); if (y) { h = y[1].trim(); meta = y[2].trim(); } }
  const parts = h.split(/\s+[—–-]\s+/);
  const title = (parts.shift() ?? "").trim();
  const org = parts.join(" — ").trim();
  return { title: title || head, org, meta, detail };
}

const Sec = ({ t, children, className = "" }: { t: string; children: React.ReactNode; className?: string }) => (
  <section className={`kv-sec ${className}`}><h3>{t}</h3>{children}</section>
);
const EntryList = ({ items }: { items: Entry[] }) => (
  <>{items.map((e, i) => (
    <article key={i} className="kv-entry" data-ph={e.ph || undefined}>
      <div className="kv-entry-top"><b>{e.title}</b>{e.meta && <span>{e.meta}</span>}</div>
      {e.org && <p className="kv-entry-o">{e.org}</p>}
      {e.detail && <ul className="kv-list"><li>{e.detail}</li></ul>}
    </article>
  ))}</>
);
const Inline = ({ items, ph }: { items: string[]; ph?: boolean }) => (
  <p className="kv-inline" data-ph={ph || undefined}>{items.join("  ·  ")}</p>
);

/* ───────────── 1 · Imigongo (Heritage) ───────────── */
function Imigongo({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-imigongo">
      <header className="kv-ig-head">
        <p className="kv-ig-name">{v.name}</p>
        <p className="kv-ig-role">{v.role}</p>
        <p className="kv-ig-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
      </header>
      <div className="kv-ig-body">
        <div>
          <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
          <Sec t="Experience"><EntryList items={v.exp} /></Sec>
          <Sec t="Education"><EntryList items={v.edu} /></Sec>
        </div>
        <aside className="kv-ig-side">
          <Sec t="Skills"><ul className="kv-line-list" data-ph={v.skillsPh || undefined}>{v.skills.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
          <Sec t="Languages"><ul className="kv-line-list" data-ph={v.langsPh || undefined}>{v.langs.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
          <Sec t="Certificates"><EntryList items={v.cert} /></Sec>
        </aside>
      </div>
    </div>
  );
}

/* ───────────── 2 · Regent (Classic, after 01 Executive classic) ───────────── */
function Regent({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-regent">
      <header className="kv-rg-head">
        <p className="kv-rg-name">{v.name}</p>
        <p className="kv-rg-role">{v.role}</p>
        <p className="kv-rg-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
      </header>
      <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
      <Sec t="Experience"><EntryList items={v.exp} /></Sec>
      <Sec t="Education"><EntryList items={v.edu} /></Sec>
      <Sec t="Skills"><Inline items={v.skills} ph={v.skillsPh} /></Sec>
      <footer className="kv-ft">{FOOT}</footer>
    </div>
  );
}

/* ───────────── 3 · Atelier (Classic, after 06 Ivory atelier) ───────────── */
function Atelier({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-atelier">
      <header className="kv-al-head">
        <p className="kv-al-name">{v.name}</p>
        <p className="kv-al-role">{v.role}</p>
        <p className="kv-al-contact">{v.contact.length ? v.contact.join("  /  ") : "city / email / phone"}</p>
      </header>
      <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
      <Sec t="Experience"><EntryList items={v.exp} /></Sec>
      <div className="kv-al-grid">
        <Sec t="Education"><EntryList items={v.edu} /></Sec>
        <Sec t="Skills"><Inline items={v.skills} ph={v.skillsPh} /></Sec>
      </div>
      <div className="kv-al-grid">
        <Sec t="Certificates"><EntryList items={v.cert} /></Sec>
        <Sec t="Languages"><Inline items={v.langs} ph={v.langsPh} /></Sec>
      </div>
    </div>
  );
}

/* ───────────── 4 · Verdant (Editorial, after 02 Editorial profile) ───────────── */
function Verdant({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-verdant">
      <header className="kv-vd-head">
        <div>
          <p className="kv-vd-name">{v.name}</p>
          <p className="kv-vd-role">{v.role}</p>
        </div>
        <p className="kv-vd-contact">{v.contact.length ? v.contact.map((c, i) => <span key={i}>{c}</span>) : <span>city</span>}</p>
      </header>
      <div className="kv-vd-body">
        <aside className="kv-vd-side">
          <Sec t="Education">{v.edu.map((e, i) => (
            <article key={i} className="kv-entry" data-ph={e.ph || undefined}>
              <b>{e.title}</b>
              <p className="kv-entry-o">{[e.org, e.meta].filter(Boolean).join(" · ")}</p>
              {e.detail && <ul className="kv-list"><li>{e.detail}</li></ul>}
            </article>
          ))}</Sec>
          <Sec t="Skills"><ul className="kv-line-list" data-ph={v.skillsPh || undefined}>{v.skills.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
          <Sec t="Certificates">{v.cert.map((e, i) => (
            <article key={i} className="kv-entry" data-ph={e.ph || undefined}>
              <b>{e.title}</b>
              <p className="kv-entry-o">{[e.org, e.meta].filter(Boolean).join(" · ")}</p>
            </article>
          ))}</Sec>
          <Sec t="Languages"><ul className="kv-line-list" data-ph={v.langsPh || undefined}>{v.langs.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
        </aside>
        <main className="kv-vd-main">
          <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
          <Sec t="Experience"><EntryList items={v.exp} /></Sec>
        </main>
      </div>
    </div>
  );
}

/* ───────────── 5 · Copperleaf (Editorial, after 04 Copper & ink) ───────────── */
function Copperleaf({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-copperleaf">
      <div className="kv-cp-main">
        <span className="kv-cp-rule" aria-hidden />
        <header>
          <p className="kv-cp-name">{v.name}</p>
          <p className="kv-cp-role">{v.role}</p>
        </header>
        <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
        <Sec t="Experience"><EntryList items={v.exp} /></Sec>
      </div>
      <aside className="kv-cp-side">
        <Sec t="Contact">
          {v.contact.length ? <ul className="kv-line-list">{v.contact.map((c, i) => <li key={i}>{c}</li>)}</ul> : <p className="kv-ph">city · email · phone</p>}
        </Sec>
        <Sec t="Skills"><ul className="kv-line-list" data-ph={v.skillsPh || undefined}>{v.skills.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
        <Sec t="Education"><EntryList items={v.edu} /></Sec>
        <Sec t="Certificates"><EntryList items={v.cert} /></Sec>
        <Sec t="Languages"><ul className="kv-line-list" data-ph={v.langsPh || undefined}>{v.langs.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
      </aside>
    </div>
  );
}

/* ───────────── 6 · Marquee (Modern, after 03 Modern grid) ───────────── */
function Marquee({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-marquee">
      <header className="kv-mq-head">
        <p className="kv-mq-role">{v.role}</p>
        <p className="kv-mq-name">{v.name}</p>
        <p className="kv-mq-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
      </header>
      <div className="kv-mq-body">
        <div className="kv-mq-row">
          <h3>Profile</h3>
          <p data-ph={v.summaryPh || undefined}>{v.summary}</p>
        </div>
        <div className="kv-mq-row">
          <h3>Experience</h3>
          <div><EntryList items={v.exp} /></div>
        </div>
        <div className="kv-mq-row">
          <h3>Education</h3>
          <div><EntryList items={v.edu} /></div>
        </div>
        <div className="kv-mq-row">
          <h3>Skills</h3>
          <div><Inline items={v.skills} ph={v.skillsPh} /></div>
        </div>
        <div className="kv-mq-row">
          <h3>Certificates</h3>
          <div><EntryList items={v.cert} /></div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── 7 · Cobalt (Modern, after 05 Swiss cobalt) ───────────── */
function Cobalt({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-cobalt">
      <span className="kv-cb-top" aria-hidden />
      <header className="kv-cb-head">
        <div>
          <p className="kv-cb-name">{v.name}</p>
          <p className="kv-cb-role">{v.role}</p>
          <div className="kv-cb-contact">{v.contact.length ? v.contact.map((c, i) => <span key={i}>{c}</span>) : <span>city</span>}</div>
        </div>
        <div className="kv-cb-profile">
          <h3>Profile</h3>
          <p data-ph={v.summaryPh || undefined}>{v.summary}</p>
        </div>
      </header>
      <Sec t="Experience" className="kv-cb-exp">
        {v.exp.map((e, i) => (
          <article key={i} className="kv-cb-job" data-ph={e.ph || undefined}>
            <span className="kv-cb-date">{e.meta || ""}</span>
            <div><b>{e.title}</b>{e.org && <p>{e.org}</p>}</div>
            {e.detail && <ul className="kv-list"><li>{e.detail}</li></ul>}
          </article>
        ))}
      </Sec>
      <div className="kv-cb-grid">
        <Sec t="Education"><EntryList items={v.edu} /></Sec>
        <Sec t="Skills">
          <div className="kv-cb-skills">{v.skills.map((s, i) => <span key={i}>{s}</span>)}</div>
        </Sec>
      </div>
      <footer className="kv-ft">{FOOT}</footer>
    </div>
  );
}

/* ───────────── 8 · Pivot (Modern, after 07 Career pivot) ───────────── */
function Pivot({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-pivot">
      <header className="kv-pv-head">
        <p className="kv-pv-label">{v.role}</p>
        <p className="kv-pv-name">{v.name}</p>
        <p className="kv-pv-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
        <p className="kv-pv-sum" data-ph={v.summaryPh || undefined}>{v.summary}</p>
      </header>
      <div className="kv-pv-body">
        <h3 className="kv-pv-h">Selected experience</h3>
        <div className="kv-pv-cards">
          {v.exp.map((e, i) => (
            <article key={i} className="kv-pv-card" data-ph={e.ph || undefined}>
              <div className="kv-pv-num"><b>{String(i + 1).padStart(2, "0")}</b><span>{e.meta || "Role"}</span></div>
              <div>
                <b className="kv-pv-t">{e.title}{e.org ? ` · ${e.org}` : ""}</b>
                {e.detail && <p>{e.detail}</p>}
              </div>
            </article>
          ))}
        </div>
        <div className="kv-pv-cols">
          <Sec t="Education"><EntryList items={v.edu} /></Sec>
          <Sec t="Skills & languages">
            <ul className="kv-line-list"><li>{v.skills.join(" · ")}</li><li>{v.langs.join(" · ")}</li></ul>
            <EntryList items={v.cert} />
          </Sec>
        </div>
      </div>
    </div>
  );
}

/* ───────────── 9 · Scholar (Academic, after 08 Academic CV) ───────────── */
function Scholar({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-scholar">
      <span className="kv-sc-top" aria-hidden />
      <header className="kv-sc-head">
        <p className="kv-sc-label">Curriculum vitae</p>
        <p className="kv-sc-name">{v.name}</p>
        {v.role !== "The job you want" && <p className="kv-sc-field">{v.role}</p>}
        <p className="kv-sc-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
      </header>
      <Sec t="Research interests"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
      <Sec t="Education"><EntryList items={v.edu} /></Sec>
      <Sec t="Academic appointments"><EntryList items={v.exp} /></Sec>
      <Sec t="Selected publications">
        <ol className="kv-sc-pubs" data-ph={v.pubPh || undefined}>{v.pub.map((p, i) => <li key={i}>{p}</li>)}</ol>
      </Sec>
      <div className="kv-sc-cols">
        <Sec t="Skills"><p data-ph={v.skillsPh || undefined}>{v.skills.join(" · ")}</p></Sec>
        <Sec t="Languages"><p data-ph={v.langsPh || undefined}>{v.langs.join(" · ")}</p></Sec>
      </div>
      <footer className="kv-sc-foot"><span>{FOOT}</span><b>01</b></footer>
    </div>
  );
}

export function KvSheet({ cv, tpl }: { cv: StudioCv; tpl: TplId }) {
  const rawExp = lines(cv.experience), rawEdu = lines(cv.education), rawCert = lines(cv.certificates), rawPub = lines(cv.publications);
  const skills = tags(cv.skills), langs = tags(cv.languages);
  const v: VM = {
    name: cv.name.trim() || "Your Name",
    role: cv.role.trim() || "The job you want",
    contact: [cv.city, cv.email, cv.phone].map((x) => x.trim()).filter(Boolean),
    summary: cv.summary.trim() || "Two or three sentences about who you are, what you are good at and what you want next.",
    summaryPh: !cv.summary.trim(),
    exp: rawExp.length ? rawExp.map(parseEntry) : [{ title: "Job title", org: "Employer, City", meta: "2022–now", detail: "What you achieved in this role.", ph: true }],
    edu: rawEdu.length ? rawEdu.map(parseEntry) : [{ title: "Degree", org: "University", meta: "Year", detail: "", ph: true }],
    cert: rawCert.length ? rawCert.map(parseEntry) : [{ title: "Certificate", org: "Institution", meta: "Year", detail: "", ph: true }],
    pub: rawPub.length ? rawPub : ["Author. (Year). Title of the paper. Journal or Conference, volume(issue), pages."],
    pubPh: !rawPub.length,
    skills: skills.length ? skills : ["Your strongest skills"],
    skillsPh: !skills.length,
    langs: langs.length ? langs : ["Kinyarwanda, English, French"],
    langsPh: !langs.length,
  };
  if (tpl === "regent") return <Regent v={v} />;
  if (tpl === "atelier") return <Atelier v={v} />;
  if (tpl === "verdant") return <Verdant v={v} />;
  if (tpl === "copperleaf") return <Copperleaf v={v} />;
  if (tpl === "marquee") return <Marquee v={v} />;
  if (tpl === "cobalt") return <Cobalt v={v} />;
  if (tpl === "pivot") return <Pivot v={v} />;
  if (tpl === "scholar") return <Scholar v={v} />;
  return <Imigongo v={v} />;
}

function cvToText(cv: StudioCv) {
  const block = (title: string, body: string[]) => body.length ? `${title}\n${body.map((x) => `• ${x}`).join("\n")}` : "";
  const contact = [cv.city, cv.email, cv.phone].map((x) => x.trim()).filter(Boolean).join(" · ");
  return [
    cv.name.trim() || "Your Name", cv.role.trim(), contact,
    block("PROFILE", cv.summary.trim() ? [cv.summary.trim()] : []),
    block("EXPERIENCE", lines(cv.experience)), block("EDUCATION", lines(cv.education)),
    block("CERTIFICATES", lines(cv.certificates)), block("PUBLICATIONS", lines(cv.publications)),
    block("SKILLS", tags(cv.skills).length ? [tags(cv.skills).join(", ")] : []),
    block("LANGUAGES", tags(cv.languages).length ? [tags(cv.languages).join(", ")] : []),
    FOOT,
  ].filter(Boolean).join("\n\n");
}

export function CvStudio() {
  const tx = useT();
  const [cv, setCv] = useState<StudioCv>(EMPTY);
  const [tpl, setTpl] = useState<TplId>("imigongo");
  const [cat, setCat] = useState<CatId>("all");
  const [msg, setMsg] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setCv({ ...EMPTY, ...JSON.parse(s) }); } catch {} setReady(true); }, []);
  useEffect(() => { if (!ready) return; try { localStorage.setItem(KEY, JSON.stringify(cv)); } catch {} }, [cv, ready]);
  const active = FORMATS.find((f) => f.id === tpl) ?? FORMATS[0];
  const shown = FORMATS.filter((f) => cat === "all" || f.cat === cat);
  const catLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;
  const set = (k: keyof StudioCv) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCv({ ...cv, [k]: e.target.value });

  const print = () => {
    haptic("tap");
    document.documentElement.dataset.print = "cv";
    window.print();
    setTimeout(() => { delete document.documentElement.dataset.print; }, 600);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(cvToText(cv)); setMsg(tx("Copied")); haptic("success"); setTimeout(() => setMsg(""), 1800); }
    catch { haptic("error"); }
  };
  const share = () => {
    haptic("tap");
    const data = { title: cv.name.trim() || "CV", text: cvToText(cv) };
    if (navigator.share) navigator.share(data).catch(() => {});
    else void copy();
  };

  return (
    <div className="kvs">
      <header className="kvs-hero">
        <span className="kvs-orb kvs-orb-a" aria-hidden /><span className="kvs-orb kvs-orb-b" aria-hidden />
        <div className="kvs-hero-main">
          <span className="kvs-eyebrow"><Icon name="spark" size={14} /><T>{"KIMO CV Studio"}</T></span>
          <h2 className="kvs-title"><T vars={{ n: FORMATS.length }}>{"Make a CV in {n} editorial formats."}</T></h2>
          <p className="kvs-sub"><T>{"For a client, a jobseeker or yourself. Serif mastheads, mono labels and thin rules in KIMO colours. Type once and see it change in real time."}</T></p>
        </div>
        <div className="kvs-hero-meta">
          <span className="kvs-pill"><Icon name="doc" size={13} /><T vars={{ n: FORMATS.length }}>{"{n} formats"}</T></span>
          <span className="kvs-pill"><T>{"Open to every position"}</T></span>
          <span className="kvs-pill"><Icon name="shield" size={13} /><T>{"True facts only"}</T></span>
        </div>
      </header>

      <div className="kvs-cats" role="tablist" aria-label={tx("Choose a category")}>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className="kvs-cat" onClick={() => { setCat(c.id); haptic("tick"); }}>
            <T>{c.label}</T>
          </button>
        ))}
      </div>

      <section className="kvs-tpls" role="radiogroup" aria-label={tx("Choose a format")}>
        {shown.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={tpl === f.id} className="kvs-tpl" onClick={() => { setTpl(f.id); haptic("tick"); }}>
            <span className="kvs-thumb" data-t={f.id} aria-hidden><i /><i /><i /></span>
            <span className="kvs-tpl-txt"><b><T>{f.name}</T></b><small><T>{f.note}</T></small></span>
            <span className="kvs-tpl-cat"><T>{catLabel(f.cat)}</T></span>
            {tpl === f.id && <span className="kvs-tick" aria-hidden><Icon name="check" size={11} strokeWidth={3} /></span>}
          </button>
        ))}
      </section>

      <div className="kvs-grid">
        <form className="kvs-form" onSubmit={(e) => e.preventDefault()}>
          <div className="kvs-form-head">
            <span className="kvs-form-ic"><Icon name="pencil" size={16} /></span>
            <div>
              <h3><T>{"CV details"}</T></h3>
              <p><T>{"Type only true facts. Never add work, skills or papers that a person does not have."}</T></p>
            </div>
          </div>
          <div className="kvs-row2">
            <label className="kvs-f"><span><T>{"Full name"}</T></span><input value={cv.name} onChange={set("name")} className="kvs-in" autoComplete="name" /></label>
            <label className="kvs-f"><span><T>{"Job title you want"}</T></span><input value={cv.role} onChange={set("role")} className="kvs-in" /></label>
          </div>
          <div className="kvs-row2">
            <label className="kvs-f"><span><T>{"Email"}</T></span><input value={cv.email} onChange={set("email")} type="email" className="kvs-in" autoComplete="email" /></label>
            <label className="kvs-f"><span><T>{"Phone"}</T></span><input value={cv.phone} onChange={set("phone")} type="tel" className="kvs-in" autoComplete="tel" /></label>
          </div>
          <label className="kvs-f"><span><T>{"City, country"}</T></span><input value={cv.city} onChange={set("city")} className="kvs-in" /></label>
          <label className="kvs-f"><span><T>{"Profile (2–3 sentences)"}</T></span><textarea value={cv.summary} onChange={set("summary")} rows={3} className="kvs-in kvs-ta" /></label>
          <label className="kvs-f"><span><T>{"Experience — one job per line"}</T></span><textarea value={cv.experience} onChange={set("experience")} rows={4} className="kvs-in kvs-ta" placeholder={tx("Sales officer — Bank of Kigali, Kigali (2022–now): grew new accounts by 30%")} /></label>
          <label className="kvs-f"><span><T>{"Education — one per line"}</T></span><textarea value={cv.education} onChange={set("education")} rows={3} className="kvs-in kvs-ta" placeholder={tx("BSc Accounting — University of Rwanda, 2021")} /></label>
          <label className="kvs-f"><span><T>{"Certificates — one per line"}</T></span><textarea value={cv.certificates} onChange={set("certificates")} rows={2} className="kvs-in kvs-ta" placeholder={tx("Customer care certificate — Kepler, 2023")} /></label>
          <label className="kvs-f"><span><T>{"Publications — one per line (Scholar format)"}</T></span><textarea value={cv.publications} onChange={set("publications")} rows={2} className="kvs-in kvs-ta" placeholder={tx("Uwase, A. (2025). Digital services in Rwanda. Journal of Development, 8(2), 41–59.")} /></label>
          <div className="kvs-row2">
            <label className="kvs-f"><span><T>{"Skills (comma separated)"}</T></span><input value={cv.skills} onChange={set("skills")} className="kvs-in" /></label>
            <label className="kvs-f"><span><T>{"Languages"}</T></span><input value={cv.languages} onChange={set("languages")} className="kvs-in" /></label>
          </div>
        </form>

        <div className="kvs-preview">
          <div className="kvs-bar">
            <span className="kvs-bar-t"><Icon name="eye" size={14} /><T>{"Live preview"}</T><em>· <T>{active.name}</T> · <T>{catLabel(active.cat)}</T></em></span>
            <div className="kvs-bar-actions">
              {msg && <span className="kvs-msg" role="status">{msg}</span>}
              <button type="button" className="kvs-btn" onClick={copy}><Icon name="doc" size={14} /><T>{"Copy text"}</T></button>
              <button type="button" className="kvs-btn" onClick={share}><Icon name="share" size={14} /><T>{"Share"}</T></button>
              <button type="button" className="kvs-btn kvs-btn-primary" onClick={print}><Icon name="download" size={14} /><T>{"Print / Save PDF"}</T></button>
              <button type="button" className="kvs-btn kvs-btn-ghost" onClick={() => { if (confirm(tx("Clear the CV and start again?"))) { setCv(EMPTY); setMsg(""); haptic("tap"); } }} aria-label={tx("Clear")}><Icon name="trash" size={14} /></button>
            </div>
          </div>
          <div className="kv-frame doc-print" data-doc="cv"><KvSheet cv={cv} tpl={tpl} /></div>
        </div>
      </div>
    </div>
  );
}
