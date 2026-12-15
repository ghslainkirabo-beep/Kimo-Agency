"use client";
import { useEffect, useState } from "react";
import { T } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";

// Free cover-letter builder (5 Dec 2026): a well-made template, edited live, printed to PDF. Stays on this device.
type Cl = { name: string; contact: string; employer: string; job: string; why: string; proof: string };
const EMPTY: Cl = { name: "", contact: "", employer: "", job: "", why: "", proof: "" };
const KEY = "kimo-cover";

export function CoverLetter() {
  const [c, setC] = useState<Cl>(EMPTY);
  const [date, setDate] = useState("");
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setC({ ...EMPTY, ...JSON.parse(s) }); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} }, [c]);
  useEffect(() => { setDate(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date())); }, []);
  const set = (k: keyof Cl) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setC({ ...c, [k]: e.target.value });
  const job = c.job || "[job title]", emp = c.employer || "[employer]";
  const print = () => { haptic("tap"); document.documentElement.dataset.print = "cover"; window.print(); setTimeout(() => delete document.documentElement.dataset.print, 500); };

  return (
    <div className="db">
      <form className="db-form" onSubmit={(e) => e.preventDefault()}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="db-f"><span><T>{"Your name"}</T></span><input value={c.name} onChange={set("name")} className="lv-input" autoComplete="name" /></label>
          <label className="db-f"><span><T>{"Email · phone"}</T></span><input value={c.contact} onChange={set("contact")} className="lv-input" /></label>
          <label className="db-f"><span><T>{"Employer"}</T></span><input value={c.employer} onChange={set("employer")} className="lv-input" /></label>
          <label className="db-f"><span><T>{"Job title"}</T></span><input value={c.job} onChange={set("job")} className="lv-input" /></label>
        </div>
        <label className="db-f"><span><T>{"Why this job and this employer?"}</T></span><textarea value={c.why} onChange={set("why")} rows={3} className="lv-input db-ta" /></label>
        <label className="db-f"><span><T>{"Your best proof (a result, with numbers if you can)"}</T></span><textarea value={c.proof} onChange={set("proof")} rows={3} className="lv-input db-ta" /></label>
      </form>
      <div className="db-preview">
        <div className="db-sheet-wrap doc-print" data-doc="cover">
          <div className="cv-sheet cl-sheet">
            <header className="cl-head"><p className="cl-name">{c.name || "Your Name"}</p><p>{c.contact || "email · phone"}</p></header>
            <p className="cl-date" suppressHydrationWarning>{date}</p>
            <p>Dear Hiring Manager at {emp},</p>
            <p>I am applying for the position of {job}. {c.why || "Say in one or two sentences why this role and this organisation matter to you."}</p>
            <p>{c.proof || "Then give your strongest proof: one result you achieved, with numbers if you can, and how it prepares you for this job."}</p>
            <p>I would welcome the chance to discuss how I can contribute to {emp}. Thank you for your time and consideration.</p>
            <p className="cl-sign">Sincerely,<br />{c.name || "Your Name"}</p>
            <footer className="cv-foot">Prepared with KIMO SAFARIS · kimotravelagency.com</footer>
          </div>
        </div>
        <button type="button" onClick={print} className="lv-btn mt-4"><Icon name="download" size={16} /><T>{"Download PDF — free"}</T></button>
      </div>
    </div>
  );
}
