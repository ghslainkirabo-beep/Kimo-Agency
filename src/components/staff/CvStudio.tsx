"use client";
import { useEffect, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";

// KIMO CV Studio for staff. Open to every position (no right needed).
// 9 formats from the user's Figma reference (H7bl3VeXquFpyoXX6eZhBV).
// Each format is distinct: different layout, colors, and structure.
// Structured fields: each entry has its own inputs and an Add button.
// Everything typed stays on this staff device (localStorage) and prints as A4 PDF.

export type EduEntry = { id: string; degree: string; institution: string; startYear: string; endYear: string; grade: string };
export type ExpEntry = { id: string; position: string; company: string; startDate: string; endDate: string; achievements: string };
export type CertEntry = { id: string; name: string; institution: string; year: string };
export type PubEntry = { id: string; citation: string };

export type StudioCv = {
  name: string; role: string; email: string; phone: string; city: string; summary: string;
  experience: ExpEntry[]; education: EduEntry[]; certificates: CertEntry[]; publications: PubEntry[];
  skills: string[]; languages: string[]; langLevels: string[];
};

const uid = () => Math.random().toString(36).slice(2, 9);
const mkEdu = (): EduEntry => ({ id: uid(), degree: "", institution: "", startYear: "", endYear: "", grade: "" });
const mkExp = (): ExpEntry => ({ id: uid(), position: "", company: "", startDate: "", endDate: "", achievements: "" });
const mkCert = (): CertEntry => ({ id: uid(), name: "", institution: "", year: "" });
const mkPub = (): PubEntry => ({ id: uid(), citation: "" });

const EMPTY: StudioCv = {
  name: "", role: "", email: "", phone: "", city: "Kigali, Rwanda", summary: "",
  experience: [mkExp()], education: [mkEdu()], certificates: [], publications: [],
  skills: [""], languages: ["Kinyarwanda", "English", "French"],
  langLevels: ["fluent", "fluent", "fluent"],
};

export const CATEGORIES = [
  { id: "all", label: "All formats" },
  { id: "classic", label: "Classic" },
  { id: "editorial", label: "Editorial" },
  { id: "modern", label: "Modern" },
  { id: "academic", label: "Academic" },
] as const;

export const FORMATS = [
  { id: "executive", name: "Executive", cat: "classic", note: "Centred serif, navy rules, clean traditional layout" },
  { id: "editorial", name: "Editorial", cat: "editorial", note: "Two-column, sage green sidebar, serif headings" },
  { id: "modern", name: "Modern", cat: "modern", note: "Dark purple header, blue accents, grid layout" },
  { id: "copper", name: "Copper & ink", cat: "editorial", note: "Cream paper, copper accents, dark brown panel" },
  { id: "swiss", name: "Swiss", cat: "modern", note: "Light blue grid, mono labels, structured columns" },
  { id: "ivory", name: "Ivory", cat: "classic", note: "Off-white, burgundy serif, two-column layout" },
  { id: "pivot", name: "Pivot", cat: "modern", note: "Dark green header, numbered project cards" },
  { id: "academic", name: "Academic", cat: "academic", note: "Full academic CV with publications" },
  { id: "heritage", name: "Heritage", cat: "classic", note: "Rwanda chevron band, terracotta and navy" },
] as const;

type TplId = (typeof FORMATS)[number]["id"];
type CatId = (typeof CATEGORIES)[number]["id"];
const KEY = "kimo-cv-studio";
const FOOT = "Prepared with KIMO SAFARIS · kimotravelagency.com";

type Entry = { title: string; org: string; meta: string; detail: string; ph?: boolean };
type VM = {
  name: string; role: string; contact: string[]; summary: string; summaryPh: boolean;
  exp: Entry[]; edu: Entry[]; cert: Entry[]; pub: string[]; pubPh: boolean;
  skills: string[]; skillsPh: boolean; langs: string[]; langsPh: boolean;
};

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

function toVM(cv: StudioCv): VM {
  const expEntries: Entry[] = cv.experience
    .filter((e) => e.position.trim() || e.company.trim())
    .map((e) => {
      const title = e.position.trim() || "Position";
      const org = [e.company.trim(), e.achievements.trim()].filter(Boolean).join(" — ");
      const meta = [e.startDate.trim(), e.endDate.trim()].filter(Boolean).join(" – ");
      const detail = e.achievements.trim();
      return { title, org, meta, detail };
    });
  const eduEntries: Entry[] = cv.education
    .filter((e) => e.degree.trim() || e.institution.trim())
    .map((e) => {
      const title = e.degree.trim() || "Degree";
      const org = e.institution.trim();
      const meta = [e.startYear.trim(), e.endYear.trim()].filter(Boolean).join(" – ");
      const detail = e.grade.trim() ? `Grade: ${e.grade.trim()}` : "";
      return { title, org, meta, detail };
    });
  const certEntries: Entry[] = cv.certificates
    .filter((e) => e.name.trim())
    .map((e) => {
      const title = e.name.trim();
      const org = e.institution.trim();
      const meta = e.year.trim();
      return { title, org, meta, detail: "" };
    });
  const pubLines: string[] = cv.publications.map((e) => e.citation.trim()).filter(Boolean);

  return {
    name: cv.name.trim() || "Your Name",
    role: cv.role.trim() || "The job you want",
    contact: [cv.city, cv.email, cv.phone].map((x) => x.trim()).filter(Boolean),
    summary: cv.summary.trim() || "Two or three sentences about who you are, what you are good at and what you want next.",
    summaryPh: !cv.summary.trim(),
    exp: expEntries.length ? expEntries : [{ title: "Position", org: "Company, City", meta: "2022–now", detail: "What you achieved in this role.", ph: true }],
    edu: eduEntries.length ? eduEntries : [{ title: "Degree", org: "University", meta: "Year", detail: "", ph: true }],
    cert: certEntries.length ? certEntries : [{ title: "Certificate", org: "Institution", meta: "Year", detail: "", ph: true }],
    pub: pubLines.length ? pubLines : ["Author. (Year). Title of the paper. Journal or Conference, volume(issue), pages."],
    pubPh: !pubLines.length,
    skills: cv.skills.filter((s) => s.trim()).length ? cv.skills.filter((s) => s.trim()) : ["Your strongest skills"],
    skillsPh: !cv.skills.some((s) => s.trim()),
        langs: cv.languages.filter((s) => s.trim()).length ? cv.languages.map((lang, i) => lang.trim() ? `${lang.trim()} (${cv.langLevels[i] ?? "fluent"})` : "").filter(Boolean) : ["Kinyarwanda, English, French"],
    langsPh: !cv.languages.some((s) => s.trim()),
  };
}

/* ───────────── Format 1: Executive — clean minimalist, centred, navy rules ───────────── */
function Executive({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-executive">
      <header className="kv-ex-head">
        <p className="kv-ex-name">{v.name}</p>
        <p className="kv-ex-role">{v.role}</p>
        <p className="kv-ex-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
      </header>
      <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
      <Sec t="Experience"><EntryList items={v.exp} /></Sec>
      <Sec t="Education"><EntryList items={v.edu} /></Sec>
      <Sec t="Skills"><Inline items={v.skills} ph={v.skillsPh} /></Sec>
      <footer className="kv-ft">{FOOT}</footer>
    </div>
  );
}

/* ───────────── Format 2: Editorial — two-column, sage green sidebar ───────────── */
function Editorial({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-editorial">
      <header className="kv-ed-head">
        <div>
          <p className="kv-ed-name">{v.name}</p>
          <p className="kv-ed-role">{v.role}</p>
        </div>
        <p className="kv-ed-contact">{v.contact.length ? v.contact.map((c, i) => <span key={i}>{c}</span>) : <span>city</span>}</p>
      </header>
      <div className="kv-ed-body">
        <aside className="kv-ed-side">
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
        <main className="kv-ed-main">
          <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
          <Sec t="Experience"><EntryList items={v.exp} /></Sec>
        </main>
      </div>
    </div>
  );
}

/* ───────────── Format 3: Modern — dark purple header, blue accents, grid ───────────── */
function Modern({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-modern">
      <header className="kv-mo-head">
        <div>
          <p className="kv-mo-role">{v.role}</p>
          <p className="kv-mo-name">{v.name}</p>
          <p className="kv-mo-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
        </div>
        <div className="kv-mo-profile">
          <h3>Profile</h3>
          <p data-ph={v.summaryPh || undefined}>{v.summary}</p>
        </div>
      </header>
      <Sec t="Experience" className="kv-mo-exp">
        {v.exp.map((e, i) => (
          <article key={i} className="kv-mo-job" data-ph={e.ph || undefined}>
            <span className="kv-mo-date">{e.meta || ""}</span>
            <div><b>{e.title}</b>{e.org && <p>{e.org}</p>}</div>
            {e.detail && <ul className="kv-list"><li>{e.detail}</li></ul>}
          </article>
        ))}
      </Sec>
      <div className="kv-mo-grid">
        <Sec t="Education"><EntryList items={v.edu} /></Sec>
        <Sec t="Skills">
          <div className="kv-mo-skills">{v.skills.map((s, i) => <span key={i}>{s}</span>)}</div>
        </Sec>
      </div>
      <footer className="kv-ft">{FOOT}</footer>
    </div>
  );
}

/* ───────────── Format 4: Copper & ink — cream paper, copper accents, dark panel ───────────── */
function Copper({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-copper">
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

/* ───────────── Format 5: Swiss — light blue grid, mono labels, structured columns ───────────── */
function Swiss({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-swiss">
      <span className="kv-sw-top" aria-hidden />
      <header className="kv-sw-head">
        <div>
          <p className="kv-sw-name">{v.name}</p>
          <p className="kv-sw-role">{v.role}</p>
          <div className="kv-sw-contact">{v.contact.length ? v.contact.map((c, i) => <span key={i}>{c}</span>) : <span>city</span>}</div>
        </div>
        <div className="kv-sw-profile">
          <h3>Profile</h3>
          <p data-ph={v.summaryPh || undefined}>{v.summary}</p>
        </div>
      </header>
      <Sec t="Experience" className="kv-sw-exp">
        {v.exp.map((e, i) => (
          <article key={i} className="kv-sw-job" data-ph={e.ph || undefined}>
            <span className="kv-sw-date">{e.meta || ""}</span>
            <div><b>{e.title}</b>{e.org && <p>{e.org}</p>}</div>
            {e.detail && <ul className="kv-list"><li>{e.detail}</li></ul>}
          </article>
        ))}
      </Sec>
      <div className="kv-sw-grid">
        <Sec t="Education"><EntryList items={v.edu} /></Sec>
        <Sec t="Skills">
          <div className="kv-sw-skills">{v.skills.map((s, i) => <span key={i}>{s}</span>)}</div>
        </Sec>
      </div>
      <footer className="kv-ft">{FOOT}</footer>
    </div>
  );
}

/* ───────────── Format 6: Ivory — off-white, burgundy serif, two-column layout ───────────── */
function Ivory({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-ivory">
      <header className="kv-iv-head">
        <p className="kv-iv-name">{v.name}</p>
        <p className="kv-iv-role">{v.role}</p>
        <p className="kv-iv-contact">{v.contact.length ? v.contact.join("  /  ") : "city / email / phone"}</p>
      </header>
      <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
      <Sec t="Experience"><EntryList items={v.exp} /></Sec>
      <div className="kv-iv-grid">
        <Sec t="Education"><EntryList items={v.edu} /></Sec>
        <Sec t="Skills"><Inline items={v.skills} ph={v.skillsPh} /></Sec>
      </div>
      <div className="kv-iv-grid">
        <Sec t="Certificates"><EntryList items={v.cert} /></Sec>
        <Sec t="Languages"><Inline items={v.langs} ph={v.langsPh} /></Sec>
      </div>
    </div>
  );
}

/* ───────────── Format 7: Pivot — dark green header, numbered project cards ───────────── */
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

/* ───────────── Format 8: Academic — full academic CV with publications ───────────── */
function Academic({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-academic">
      <span className="kv-ac-top" aria-hidden />
      <header className="kv-ac-head">
        <p className="kv-ac-label">Curriculum vitae</p>
        <p className="kv-ac-name">{v.name}</p>
        {v.role !== "The job you want" && <p className="kv-ac-field">{v.role}</p>}
        <p className="kv-ac-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
      </header>
      <Sec t="Research interests"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
      <Sec t="Education"><EntryList items={v.edu} /></Sec>
      <Sec t="Academic appointments"><EntryList items={v.exp} /></Sec>
      <Sec t="Selected publications">
        <ol className="kv-ac-pubs" data-ph={v.pubPh || undefined}>{v.pub.map((p, i) => <li key={i}>{p}</li>)}</ol>
      </Sec>
      <div className="kv-ac-cols">
        <Sec t="Skills"><p data-ph={v.skillsPh || undefined}>{v.skills.join(" · ")}</p></Sec>
        <Sec t="Languages"><p data-ph={v.langsPh || undefined}>{v.langs.join(" · ")}</p></Sec>
      </div>
      <footer className="kv-ac-foot"><span>{FOOT}</span><b>01</b></footer>
    </div>
  );
}

/* ───────────── Format 9: Heritage — Rwanda chevron band, terracotta and navy ───────────── */
function Heritage({ v }: { v: VM }) {
  return (
    <div className="kv-sheet kv-heritage">
      <header className="kv-hg-head">
        <p className="kv-hg-name">{v.name}</p>
        <p className="kv-hg-role">{v.role}</p>
        <p className="kv-hg-contact">{v.contact.length ? v.contact.join("  ·  ") : "city · email · phone"}</p>
      </header>
      <div className="kv-hg-body">
        <div>
          <Sec t="Profile"><p data-ph={v.summaryPh || undefined}>{v.summary}</p></Sec>
          <Sec t="Experience"><EntryList items={v.exp} /></Sec>
          <Sec t="Education"><EntryList items={v.edu} /></Sec>
        </div>
        <aside className="kv-hg-side">
          <Sec t="Skills"><ul className="kv-line-list" data-ph={v.skillsPh || undefined}>{v.skills.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
          <Sec t="Languages"><ul className="kv-line-list" data-ph={v.langsPh || undefined}>{v.langs.map((s, i) => <li key={i}>{s}</li>)}</ul></Sec>
          <Sec t="Certificates"><EntryList items={v.cert} /></Sec>
        </aside>
      </div>
    </div>
  );
}

export function KvSheet({ cv, tpl }: { cv: StudioCv; tpl: TplId }) {
  const v = toVM(cv);
  if (tpl === "executive") return <Executive v={v} />;
  if (tpl === "editorial") return <Editorial v={v} />;
  if (tpl === "modern") return <Modern v={v} />;
  if (tpl === "copper") return <Copper v={v} />;
  if (tpl === "swiss") return <Swiss v={v} />;
  if (tpl === "ivory") return <Ivory v={v} />;
  if (tpl === "pivot") return <Pivot v={v} />;
  if (tpl === "academic") return <Academic v={v} />;
  return <Heritage v={v} />;
}

function cvToText(cv: StudioCv) {
  const block = (title: string, body: string[]) => body.length ? `${title}\n${body.map((x) => `• ${x}`).join("\n")}` : "";
  const contact = [cv.city, cv.email, cv.phone].map((x) => x.trim()).filter(Boolean).join(" · ");
  const expLines = cv.experience.filter((e) => e.position.trim()).map((e) => {
    const parts = [e.position.trim(), e.company.trim(), [e.startDate, e.endDate].filter(Boolean).join("–")].filter(Boolean);
    const ach = e.achievements.trim();
    return ach ? `${parts.join(" — ")}: ${ach}` : parts.join(" — ");
  });
  const eduLines = cv.education.filter((e) => e.degree.trim()).map((e) => {
    const parts = [e.degree.trim(), e.institution.trim(), [e.startYear, e.endYear].filter(Boolean).join("–")].filter(Boolean);
    const g = e.grade.trim() ? `Grade: ${e.grade.trim()}` : "";
    return g ? `${parts.join(" — ")} (${g})` : parts.join(" — ");
  });
  const certLines = cv.certificates.filter((e) => e.name.trim()).map((e) => [e.name.trim(), e.institution.trim(), e.year.trim()].filter(Boolean).join(" — "));
  const pubLines = cv.publications.map((e) => e.citation.trim()).filter(Boolean);
  const skillTags = cv.skills.filter((s) => s.trim());
  const langTags = cv.languages.filter((s) => s.trim()).map((lang, i) => { const level = cv.langLevels[i] ?? "fluent"; return level && level !== "fluent" ? `${lang.trim()} (${level})` : lang.trim(); });
  return [
    cv.name.trim() || "Your Name", cv.role.trim(), contact,
    block("PROFILE", cv.summary.trim() ? [cv.summary.trim()] : []),
    block("EXPERIENCE", expLines), block("EDUCATION", eduLines),
    block("CERTIFICATES", certLines), block("PUBLICATIONS", pubLines),
    block("SKILLS", skillTags.length ? [skillTags.join(", ")] : []),
    block("LANGUAGES", langTags.length ? [langTags.join(", ")] : []),
    FOOT,
  ].filter(Boolean).join("\n\n");
}

export function CvStudio() {
  const tx = useT();
  const [cv, setCv] = useState<StudioCv>(EMPTY);
  const [tpl, setTpl] = useState<TplId>("executive");
  const [cat, setCat] = useState<CatId>("all");
  const [msg, setMsg] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) { const parsed = JSON.parse(s); if (parsed && typeof parsed === "object") { setCv({ ...EMPTY, ...parsed, experience: Array.isArray(parsed.experience) ? parsed.experience : [mkExp()], education: Array.isArray(parsed.education) ? parsed.education : [mkEdu()], certificates: Array.isArray(parsed.certificates) ? parsed.certificates : [], publications: Array.isArray(parsed.publications) ? parsed.publications : [], skills: Array.isArray(parsed.skills) ? parsed.skills : [""], languages: Array.isArray(parsed.languages) ? parsed.languages : ["Kinyarwanda", "English", "French"], langLevels: Array.isArray(parsed.langLevels) ? parsed.langLevels : (Array.isArray(parsed.languages) ? parsed.languages.map(() => "fluent") : ["fluent", "fluent", "fluent"]) }); } } } catch {} setReady(true); }, []);
  useEffect(() => { if (!ready) return; try { localStorage.setItem(KEY, JSON.stringify(cv)); } catch {} }, [cv, ready]);
  const active = FORMATS.find((f) => f.id === tpl) ?? FORMATS[0];
  const shown = FORMATS.filter((f) => cat === "all" || f.cat === cat);
  const catLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

  const set = (k: keyof StudioCv) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCv({ ...cv, [k]: e.target.value });

  const updExp = (id: string, field: keyof ExpEntry) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCv({ ...cv, experience: cv.experience.map((x) => x.id === id ? { ...x, [field]: e.target.value } : x) });
  const addExp = () => { setCv({ ...cv, experience: [...cv.experience, mkExp()] }); haptic("tap"); };
  const rmExp = (id: string) => { setCv({ ...cv, experience: cv.experience.filter((x) => x.id !== id) }); haptic("tap"); };

  const updEdu = (id: string, field: keyof EduEntry) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCv({ ...cv, education: cv.education.map((x) => x.id === id ? { ...x, [field]: e.target.value } : x) });
  const addEdu = () => { setCv({ ...cv, education: [...cv.education, mkEdu()] }); haptic("tap"); };
  const rmEdu = (id: string) => { setCv({ ...cv, education: cv.education.filter((x) => x.id !== id) }); haptic("tap"); };

  const updCert = (id: string, field: keyof CertEntry) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCv({ ...cv, certificates: cv.certificates.map((x) => x.id === id ? { ...x, [field]: e.target.value } : x) });
  const addCert = () => { setCv({ ...cv, certificates: [...cv.certificates, mkCert()] }); haptic("tap"); };
  const rmCert = (id: string) => { setCv({ ...cv, certificates: cv.certificates.filter((x) => x.id !== id) }); haptic("tap"); };

  const updPub = (id: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCv({ ...cv, publications: cv.publications.map((x) => x.id === id ? { ...x, citation: e.target.value } : x) });
  const addPub = () => { setCv({ ...cv, publications: [...cv.publications, mkPub()] }); haptic("tap"); };
  const rmPub = (id: string) => { setCv({ ...cv, publications: cv.publications.filter((x) => x.id !== id) }); haptic("tap"); };

  const updSkill = (i: number) => (e: React.ChangeEvent<HTMLInputElement>) => setCv({ ...cv, skills: cv.skills.map((x, j) => (j === i ? e.target.value : x)) });
  const addSkill = () => { setCv({ ...cv, skills: [...cv.skills, ""] }); haptic("tap"); };
  const rmSkill = (i: number) => { setCv({ ...cv, skills: cv.skills.filter((_, j) => j !== i) }); haptic("tap"); };

  const updLang = (i: number) => (e: React.ChangeEvent<HTMLInputElement>) => setCv({ ...cv, languages: cv.languages.map((x, j) => (j === i ? e.target.value : x)) });
  const updLangLevel = (i: number, level: string) => setCv({ ...cv, langLevels: cv.langLevels.map((x, j) => (j === i ? level : x)) });
  const addLang = () => { setCv({ ...cv, languages: [...cv.languages, ""], langLevels: [...cv.langLevels, "fluent"] }); haptic("tap"); };
  const rmLang = (i: number) => { setCv({ ...cv, languages: cv.languages.filter((_, j) => j !== i), langLevels: cv.langLevels.filter((_, j) => j !== i) }); haptic("tap"); };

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

          {/* Experience */}
          <div className="kvs-sec-head"><h4><T>{"Experience"}</T></h4></div>
          {cv.experience.map((exp, idx) => (
            <div key={exp.id} className="kvs-entry-card">
              <div className="kvs-entry-head">
                <span><T>{"Job"}</T> {idx + 1}</span>
                {cv.experience.length > 1 && <button type="button" className="kvs-rm" onClick={() => rmExp(exp.id)} aria-label={tx("Remove")}><Icon name="x" size={12} /></button>}
              </div>
              <div className="kvs-row2">
                <label className="kvs-f"><span><T>{"Position / job title"}</T></span><input value={exp.position} onChange={updExp(exp.id, "position")} className="kvs-in" /></label>
                <label className="kvs-f"><span><T>{"Company / place"}</T></span><input value={exp.company} onChange={updExp(exp.id, "company")} className="kvs-in" /></label>
              </div>
              <div className="kvs-row2">
                <label className="kvs-f"><span><T>{"Start date"}</T></span><input value={exp.startDate} onChange={updExp(exp.id, "startDate")} className="kvs-in" placeholder={tx("2022")} /></label>
                <label className="kvs-f"><span><T>{"End date"}</T></span><input value={exp.endDate} onChange={updExp(exp.id, "endDate")} className="kvs-in" placeholder={tx("now")} /></label>
              </div>
              <label className="kvs-f"><span><T>{"What you achieved"}</T></span><textarea value={exp.achievements} onChange={updExp(exp.id, "achievements")} rows={2} className="kvs-in kvs-ta" /></label>
            </div>
          ))}
          <button type="button" className="kvs-add" onClick={addExp}><Icon name="plus" size={14} /> <T>{"Add another job"}</T></button>

          {/* Education */}
          <div className="kvs-sec-head"><h4><T>{"Education"}</T></h4></div>
          {cv.education.map((edu, idx) => (
            <div key={edu.id} className="kvs-entry-card">
              <div className="kvs-entry-head">
                <span><T>{"Education"}</T> {idx + 1}</span>
                {cv.education.length > 1 && <button type="button" className="kvs-rm" onClick={() => rmEdu(edu.id)} aria-label={tx("Remove")}><Icon name="x" size={12} /></button>}
              </div>
              <div className="kvs-row2">
                <label className="kvs-f"><span><T>{"Degree / diploma / certificate"}</T></span><input value={edu.degree} onChange={updEdu(edu.id, "degree")} className="kvs-in" /></label>
                <label className="kvs-f"><span><T>{"School / university"}</T></span><input value={edu.institution} onChange={updEdu(edu.id, "institution")} className="kvs-in" /></label>
              </div>
              <div className="kvs-row3">
                <label className="kvs-f"><span><T>{"Start year"}</T></span><input value={edu.startYear} onChange={updEdu(edu.id, "startYear")} className="kvs-in" placeholder={tx("2017")} /></label>
                <label className="kvs-f"><span><T>{"End year"}</T></span><input value={edu.endYear} onChange={updEdu(edu.id, "endYear")} className="kvs-in" placeholder={tx("2021")} /></label>
                <label className="kvs-f"><span><T>{"Grade"}</T></span><input value={edu.grade} onChange={updEdu(edu.id, "grade")} className="kvs-in" placeholder={tx("First class")} /></label>
              </div>
            </div>
          ))}
          <button type="button" className="kvs-add" onClick={addEdu}><Icon name="plus" size={14} /> <T>{"Add another education"}</T></button>

          {/* Certificates */}
          <div className="kvs-sec-head"><h4><T>{"Certificates"}</T></h4></div>
          {cv.certificates.map((cert, idx) => (
            <div key={cert.id} className="kvs-entry-card">
              <div className="kvs-entry-head">
                <span><T>{"Certificate"}</T> {idx + 1}</span>
                <button type="button" className="kvs-rm" onClick={() => rmCert(cert.id)} aria-label={tx("Remove")}><Icon name="x" size={12} /></button>
              </div>
              <div className="kvs-row2">
                <label className="kvs-f"><span><T>{"Certificate name"}</T></span><input value={cert.name} onChange={updCert(cert.id, "name")} className="kvs-in" /></label>
                <label className="kvs-f"><span><T>{"Institution"}</T></span><input value={cert.institution} onChange={updCert(cert.id, "institution")} className="kvs-in" /></label>
              </div>
              <label className="kvs-f"><span><T>{"Year"}</T></span><input value={cert.year} onChange={updCert(cert.id, "year")} className="kvs-in" placeholder={tx("2023")} /></label>
            </div>
          ))}
          <button type="button" className="kvs-add" onClick={addCert}><Icon name="plus" size={14} /> <T>{"Add certificate"}</T></button>

          {/* Publications */}
          <div className="kvs-sec-head"><h4><T>{"Publications"}</T></h4></div>
          {cv.publications.map((pub, idx) => (
            <div key={pub.id} className="kvs-entry-card">
              <div className="kvs-entry-head">
                <span><T>{"Publication"}</T> {idx + 1}</span>
                <button type="button" className="kvs-rm" onClick={() => rmPub(pub.id)} aria-label={tx("Remove")}><Icon name="x" size={12} /></button>
              </div>
              <label className="kvs-f"><span><T>{"Citation"}</T></span><textarea value={pub.citation} onChange={updPub(pub.id)} rows={2} className="kvs-in kvs-ta" placeholder={tx("Uwase, A. (2025). Digital services in Rwanda. Journal of Development, 8(2), 41–59.")} /></label>
            </div>
          ))}
          <button type="button" className="kvs-add" onClick={addPub}><Icon name="plus" size={14} /> <T>{"Add publication"}</T></button>

          {/* Skills */}
          <div className="kvs-sec-head"><h4><T>{"Skills"}</T></h4></div>
          {cv.skills.map((skill, i) => (
            <div key={i} className="kvs-tag-row">
              <input value={skill} onChange={updSkill(i)} className="kvs-in" placeholder={i === 0 ? tx("Customer service") : ""} />
              {cv.skills.length > 1 && <button type="button" className="kvs-rm" onClick={() => rmSkill(i)} aria-label={tx("Remove")}><Icon name="x" size={12} /></button>}
            </div>
          ))}
          <button type="button" className="kvs-add" onClick={addSkill}><Icon name="plus" size={14} /> <T>{"Add skill"}</T></button>

          {/* Languages */}
          <div className="kvs-sec-head"><h4><T>{"Languages"}</T></h4></div>
          {cv.languages.map((lang, i) => (
            <div key={i} className="kvs-tag-row">
              <input value={lang} onChange={updLang(i)} className="kvs-in" placeholder={i === 0 ? tx("Kinyarwanda") : ""} />
              <select className="kvs-in kvs-select" value={cv.langLevels[i] ?? "fluent"} onChange={(e) => updLangLevel(i, e.target.value)}>
                <option value="native">{tx("Native")}</option>
                <option value="fluent">{tx("Fluent")}</option>
                <option value="intermediate">{tx("Intermediate")}</option>
                <option value="beginner">{tx("Beginner")}</option>
              </select>
              {cv.languages.length > 1 && <button type="button" className="kvs-rm" onClick={() => rmLang(i)} aria-label={tx("Remove")}><Icon name="x" size={12} /></button>}
            </div>
          ))}
          <button type="button" className="kvs-add" onClick={addLang}><Icon name="plus" size={14} /> <T>{"Add language"}</T></button>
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
