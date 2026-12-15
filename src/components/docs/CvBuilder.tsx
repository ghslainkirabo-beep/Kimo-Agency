"use client";
import { useEffect, useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";

// CV builder (5 Dec 2026). One plain template is free; premium designs cost $1–$3 to download or share.
// Payments are not switched on yet (PayPal, Visa/Mastercard, MoMo will be added) — the paywall says so honestly.
// Everything typed stays on this device (localStorage) until the person downloads it.

export type Cv = { name: string; role: string; email: string; phone: string; city: string; summary: string; experience: string; education: string; skills: string; languages: string };
const EMPTY: Cv = { name: "", role: "", email: "", phone: "", city: "Kigali, Rwanda", summary: "", experience: "", education: "", skills: "", languages: "Kinyarwanda, English, French" };
export const TEMPLATES = [
  { id: "simple", name: "Simple", price: 0, note: "Plain and clear — free" },
  { id: "horizon", name: "Horizon", price: 1, note: "Clean with a blue side band" },
  { id: "executive", name: "Executive", price: 2, note: "Classic serif for senior roles" },
  { id: "aurora", name: "Aurora", price: 3, note: "Bold header for creative work" },
] as const;
type Tpl = (typeof TEMPLATES)[number]["id"];
const KEY = "kimo-cv";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const tags = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);

export function CvSheet({ cv, tpl, locked }: { cv: Cv; tpl: Tpl; locked: boolean }) {
  const name = cv.name || "Your Name";
  const role = cv.role || "The job you want";
  const contact = [cv.email, cv.phone, cv.city].filter(Boolean).join("  ·  ");
  const block = (title: string, body: React.ReactNode) => <section className="cv-sec"><h3>{title}</h3>{body}</section>;
  const list = (s: string, ph: string) => lines(s).length ? <ul>{lines(s).map((l) => <li key={l}>{l}</li>)}</ul> : <p className="cv-ph">{ph}</p>;
  return (
    <div className={`cv-sheet cv-${tpl}`} data-locked={locked || undefined}>
      <header className="cv-head">
        <div><p className="cv-name">{name}</p><p className="cv-role">{role}</p></div>
        <p className="cv-contact">{contact || "email · phone · city"}</p>
      </header>
      <div className="cv-body">
        <div className="cv-main">
          {block("Profile", <p>{cv.summary || "Two or three sentences about who you are, what you are good at, and what you want next."}</p>)}
          {block("Experience", list(cv.experience, "Job title — Employer, City (2023–now): what you achieved"))}
          {block("Education", list(cv.education, "Degree — University, Year"))}
        </div>
        <aside className="cv-side">
          {block("Skills", tags(cv.skills).length ? <p className="cv-tags">{tags(cv.skills).map((t) => <span key={t}>{t}</span>)}</p> : <p className="cv-ph">Your strongest skills</p>)}
          {block("Languages", <p className="cv-tags">{tags(cv.languages).map((t) => <span key={t}>{t}</span>)}</p>)}
        </aside>
      </div>
      <footer className="cv-foot">Prepared with KIMO SAFARIS · kimotravelagency.com</footer>
      {locked && <div className="cv-mark" aria-hidden>PREVIEW · KIMO</div>}
    </div>
  );
}

export function CvBuilder() {
  const tx = useT();
  const [cv, setCv] = useState<Cv>(EMPTY);
  const [tpl, setTpl] = useState<Tpl>("simple");
  const [pay, setPay] = useState(false);
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setCv({ ...EMPTY, ...JSON.parse(s) }); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(cv)); } catch {} }, [cv]);
  const t = TEMPLATES.find((x) => x.id === tpl)!;
  const set = (k: keyof Cv) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCv({ ...cv, [k]: e.target.value });
  const download = () => { haptic("tap"); if (t.price) { setPay(true); return; } document.documentElement.dataset.print = "cv"; window.print(); setTimeout(() => delete document.documentElement.dataset.print, 500); };

  return (
    <div className="db">
      <form className="db-form" onSubmit={(e) => e.preventDefault()}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="db-f"><span><T>{"Full name"}</T></span><input value={cv.name} onChange={set("name")} className="lv-input" autoComplete="name" /></label>
          <label className="db-f"><span><T>{"Job title you want"}</T></span><input value={cv.role} onChange={set("role")} className="lv-input" /></label>
          <label className="db-f"><span><T>{"Email"}</T></span><input value={cv.email} onChange={set("email")} type="email" className="lv-input" autoComplete="email" /></label>
          <label className="db-f"><span><T>{"Phone"}</T></span><input value={cv.phone} onChange={set("phone")} type="tel" className="lv-input" autoComplete="tel" /></label>
        </div>
        <label className="db-f"><span><T>{"City, country"}</T></span><input value={cv.city} onChange={set("city")} className="lv-input" /></label>
        <label className="db-f"><span><T>{"Profile (2–3 sentences)"}</T></span><textarea value={cv.summary} onChange={set("summary")} rows={3} className="lv-input db-ta" /></label>
        <label className="db-f"><span><T>{"Experience — one job per line"}</T></span><textarea value={cv.experience} onChange={set("experience")} rows={4} className="lv-input db-ta" placeholder={tx("Sales officer — Bank of Kigali, Kigali (2022–now): grew new accounts by 30%")} /></label>
        <label className="db-f"><span><T>{"Education — one per line"}</T></span><textarea value={cv.education} onChange={set("education")} rows={3} className="lv-input db-ta" placeholder={tx("BSc Accounting — University of Rwanda, 2021")} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="db-f"><span><T>{"Skills (comma separated)"}</T></span><input value={cv.skills} onChange={set("skills")} className="lv-input" /></label>
          <label className="db-f"><span><T>{"Languages"}</T></span><input value={cv.languages} onChange={set("languages")} className="lv-input" /></label>
        </div>
        <p className="text-xs text-[var(--lv-muted)]"><Icon name="shield" size={12} className="mr-1 inline" /><T>{"What you type stays on this device. Nothing is sent to us."}</T></p>
      </form>

      <div className="db-preview">
        <div className="db-tpls" role="radiogroup" aria-label={tx("Template")}>
          {TEMPLATES.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={tpl === x.id} onClick={() => { setTpl(x.id); haptic("tick"); }} className="db-tpl">
              <span className={`db-tpl-thumb cv-${x.id}`} aria-hidden><i /><i /><i /></span>
              <span className="db-tpl-n">{x.name}</span>
              <span className="db-tpl-p">{x.price ? <><Icon name="lock" size={11} /> ${x.price}</> : <T>{"Free"}</T>}</span>
            </button>
          ))}
        </div>
        <div className="db-sheet-wrap doc-print" data-doc="cv"><CvSheet cv={cv} tpl={tpl} locked={t.price > 0} /></div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={download} className="lv-btn"><Icon name="download" size={16} />{t.price ? <T vars={{ p: t.price }}>{"Download · ${p}"}</T> : <T>{"Download PDF — free"}</T>}</button>
          <button type="button" onClick={() => { haptic("tap"); if (t.price) setPay(true); else if (navigator.share) navigator.share({ title: cv.name || "CV", text: tx("My CV, made with KIMO SAFARIS"), url: location.href }).catch(() => {}); }} className="lv-btn-outline"><Icon name="share" size={16} /><T>{"Share"}</T></button>
        </div>
      </div>

      {pay && (
        <div className="lv-dialog" role="dialog" aria-modal="true" aria-label={tx("Unlock this template")} onClick={(e) => e.target === e.currentTarget && setPay(false)}>
          <div className="lv-dialog-in max-w-md">
            <div className="flex items-start justify-between gap-4">
              <div><p className="lv-eyebrow"><T>{"Premium template"}</T></p><h3 className="mt-2 font-display text-2xl font-bold"><T vars={{ n: t.name, p: t.price }}>{"Unlock {n} for ${p}"}</T></h3></div>
              <button className="grid size-9 place-items-center rounded-full hover:bg-black/5" aria-label={tx("Close")} onClick={() => setPay(false)}><Icon name="x" size={18} /></button>
            </div>
            <p className="mt-3 text-sm text-[var(--lv-muted)]"><T>{"One payment unlocks download and sharing of this CV without the watermark."}</T></p>
            <div className="mt-5 grid gap-2">
              {[["PayPal", "globe"], ["Card — Visa / Mastercard", "doc"], ["Mobile Money — MTN MoMo / Airtel", "phone"]].map(([l, i]) => (
                <button key={l} type="button" disabled className="pay-opt"><Icon name={i} size={18} /><span className="flex-1 text-left"><T>{l}</T></span><span className="pay-soon"><T>{"Soon"}</T></span></button>
              ))}
            </div>
            <p className="mt-4 rounded-2xl bg-[var(--lv-secondary)] p-3 text-[13px] text-[var(--lv-fg)]"><T>{"Payments are being set up and open soon. Your CV is saved on this device — come back to unlock it, or use the free Simple template now."}</T></p>
            <button type="button" onClick={() => { setTpl("simple"); setPay(false); haptic("tick"); }} className="lv-btn mt-4 w-full"><T>{"Use the free template"}</T></button>
          </div>
        </div>
      )}
    </div>
  );
}
