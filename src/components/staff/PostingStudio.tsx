"use client";
import { useState, type FormEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa } from "@/lib/supabase";
import { destinations } from "@/content/site";
import { timeLeft, type Job } from "@/lib/jobs";
import { seedJobs } from "@/content/jobs";
import { type StaffData } from "./data";

const MAIN = [
  { id: "jobs", label: "Jobs & gigs" },
  { id: "abroad", label: "Abroad" },
  { id: "freights", label: "Freights" },
  { id: "trips", label: "Trips" },
] as const;

const STATUS = [
  { id: "published", label: "Published" },
  { id: "pending", label: "Pending" },
  { id: "closed", label: "Closed" },
  { id: "open", label: "Open" },
  { id: "all", label: "All" },
] as const;

const COUNTRIES = [{ code: "rw", country: "Rwanda" }, ...destinations.map((d) => ({ code: d.code, country: d.country }))];

const CATEGORIES = [
  "Hospitality", "Information technology", "Surveying", "Finance", "Healthcare", "Education",
  "Construction", "Agriculture", "Logistics", "Customer service", "Administration", "Engineering",
  "Marketing", "Legal", "Tourism", "Other",
];

const CURRENCIES = ["RWF", "USD", "EUR"];

const QUALS = [
  "Secondary school", "TVET certificate", "Diploma", "Bachelor's degree", "Master's degree", "Doctorate",
  "Professional certificate", "No qualification needed",
];

const DOCS = ["CV", "ID / passport", "Certificate", "Diploma", "Degree", "References", "Cover letter", "Police clearance", "Medical certificate"];

const BENEFITS = ["Meals", "Uniform", "Transport", "Housing", "Medical insurance", "Performance bonus", "Training", "Phone / EBM", "Tips allowed"];

const EMP_TYPES = ["Full time", "Part time", "Contract", "Temporary", "Internship"];

export function PostingStudio({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const [main, setMain] = useState<string>("jobs");
  const [status, setStatus] = useState<string>("all");
  const [posting, setPosting] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [benefits, setBenefits] = useState<string[]>([]);
  const [requirements, setRequirements] = useState<string[]>([]);
  const [responsibilities, setResponsibilities] = useState<string[]>([]);
  const [qualifications, setQualifications] = useState<string[]>([]);
  const [documents, setDocuments] = useState<string[]>([]);
  const [mandatoryDocs, setMandatoryDocs] = useState(false);
  const [empTypes, setEmpTypes] = useState<string[]>([]);
  const [fixedApplicants, setFixedApplicants] = useState("");
  const [title, setTitle] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [category, setCategory] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [currency, setCurrency] = useState("RWF");
  const [country, setCountry] = useState("rw");
  const [city, setCity] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineHour, setDeadlineHour] = useState("17");
  const [about, setAbout] = useState("");
  const [part, setPart] = useState(1);

  const toggleArr = (arr: string[], set: (v: string[]) => void, v: string) => {
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
    haptic("tick");
  };

  const now = Date.now();
  const dbJobs = d.jobs.filter((j) => !/^SAMPLE\s*·/i.test(j.title));
  const filtered = dbJobs.filter((j) => {
    if (status === "published") return !!j.published && +new Date(j.deadline) > now;
    if (status === "pending") return !j.published;
    if (status === "closed") return !!j.published && +new Date(j.deadline) <= now;
    if (status === "open") return +new Date(j.deadline) > now;
    return true;
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title && !customTitle) { setMsg(tx("Job title is required.")); haptic("error"); return; }
    if (!category) { setMsg(tx("Category is required.")); haptic("error"); return; }
    if (!deadlineDate) { setMsg(tx("Closing date is required.")); haptic("error"); return; }
    setBusy(true); setMsg("");
    const jobTitle = (customTitle || title).trim();
    const region = country === "rw" ? "rwanda" : "abroad";
    const deadline = new Date(`${deadlineDate}T${deadlineHour.padStart(2, "0")}:00:00`).toISOString();
    const salary = salaryMin || salaryMax
      ? `${currency} ${salaryMin || "0"}${salaryMax ? ` - ${salaryMax}` : ""}`
      : null;
    const reqText = [
      requirements.length ? `Requirements: ${requirements.join(", ")}.` : "",
      responsibilities.length ? `Responsibilities: ${responsibilities.join(", ")}.` : "",
      qualifications.length ? `Qualifications: ${qualifications.join(", ")}.` : "",
      documents.length ? `Documents: ${documents.join(", ")}${mandatoryDocs ? " (mandatory)" : ""}.` : "",
      benefits.length ? `Benefits: ${benefits.join(", ")}.` : "",
      fixedApplicants ? `Fixed applicants: ${fixedApplicants}.` : "",
      empTypes.length ? `Employment: ${empTypes.join(", ")}.` : "",
      photos.length ? `Photos: ${photos.join("; ")}.` : "",
    ].filter(Boolean).join(" ");
    const row = {
      title: jobTitle, employer: d.me?.full_name ?? "KIMO staff", region, country_code: country,
      city: city || null, category, kind: main === "jobs" ? "job" : main, summary: about.trim() || null,
      requirements: reqText || null, salary_label: salary, apply_url: null, apply_email: null,
      deadline, published: false, posted_by: d.me?.full_name ?? "staff",
    };
    const { error } = await supa().from("jobs").insert(row);
    setBusy(false);
    if (error) { setMsg(tx("Could not save: ") + error.message); haptic("error"); return; }
    haptic("success"); setMsg(tx("Saved as a draft. A second staff member checks and publishes it."));
    setPosting(false); reload();
  };

  const parts = [
    { n: 1, label: "Basic info" },
    { n: 2, label: "Type & salary" },
    { n: 3, label: "Location & applicants" },
    { n: 4, label: "Benefits & requirements" },
    { n: 5, label: "Responsibilities & qualifications" },
    { n: 6, label: "Documents" },
    { n: 7, label: "About the job" },
  ];

  return (
    <div className="grid gap-4">
      {/* Main pill switch */}
      <div className="sd-seg sd-pillgrow" role="tablist" style={{ overflowX: "auto" }}>
        {MAIN.map((c) => (
          <button key={c.id} role="tab" aria-selected={main === c.id}
            onClick={() => { setMain(c.id); haptic("tick"); }}
            style={{ whiteSpace: "nowrap" }}>
            <T>{c.label}</T>
          </button>
        ))}
      </div>

      {/* Status pill switch */}
      <div className="sd-seg sd-pillgrow" role="tablist" style={{ overflowX: "auto" }}>
        {STATUS.map((s) => (
          <button key={s.id} role="tab" aria-selected={status === s.id}
            onClick={() => { setStatus(s.id); haptic("tick"); }}
            style={{ whiteSpace: "nowrap" }}>
            <T>{s.label}</T>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[var(--sd-mute)]"><T>{filtered.length} jobs in this view.</T></p>
        <button className="sd-btn sd-btn-blue" onClick={() => { setPosting(!posting); haptic("tap"); }}>
          <Icon name={posting ? "x" : "spark"} size={15} />{posting ? <T>{"Cancel"}</T> : <T>{"Post a job"}</T>}
        </button>
      </div>

      {msg && <p role="status" className="sd-note">{msg}</p>}

      {posting && (
        <form onSubmit={submit} className="sd-card sd-form" style={{ display: "grid", gap: "1rem" }}>
          {/* Part progress */}
          <div className="sd-seg" style={{ overflowX: "auto" }}>
            {parts.map((p) => (
              <button key={p.n} type="button" aria-pressed={part === p.n}
                onClick={() => { setPart(p.n); haptic("tick"); }}
                style={{ whiteSpace: "nowrap", fontSize: ".75rem" }}>
                {p.n}. <T>{p.label}</T>
              </button>
            ))}
          </div>

          {part === 1 && (
            <>
              <label className="sd-f sm:col-span-2"><span><T>{"Job title"}</T> *</span>
                <select value={title} onChange={(e) => setTitle(e.target.value)}>
                  <option value="">{tx("Choose a title…")}</option>
                  {["Accountant", "Nurse", "Teacher", "IT Technician", "Driver", "Cook", "Cleaner", "Security guard", "Sales officer", "Warehouse worker", "Hotel staff", "Construction worker"].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="sd-f sm:col-span-2"><span><T>{"Or type a custom title"}</T></span>
                <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder={tx("e.g. Senior Developer")} />
              </label>
              <label className="sd-f"><span><T>{"Category"}</T> *</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)} required>
                  <option value="">{tx("Choose…")}</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
            </>
          )}

          {part === 2 && (
            <>
              <fieldset className="sd-f sm:col-span-2">
                <legend><T>{"Employment type (tick all that apply)"}</T></legend>
                <div className="flex flex-wrap gap-2">
                  {EMP_TYPES.map((t) => (
                    <button type="button" key={t} aria-pressed={empTypes.includes(t)}
                      onClick={() => toggleArr(empTypes, setEmpTypes, t)}
                      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem" }}>
                      {empTypes.includes(t) ? "✓ " : ""}{t}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="sd-f"><span><T>{"Salary min"}</T></span><input type="number" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} /></label>
              <label className="sd-f"><span><T>{"Salary max"}</T></span><input type="number" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} /></label>
              <label className="sd-f"><span><T>{"Currency"}</T></span>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
              </label>
            </>
          )}

          {part === 3 && (
            <>
              <label className="sd-f"><span><T>{"Country"}</T></span>
                <select value={country} onChange={(e) => setCountry(e.target.value)}>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{tx(c.country)}</option>)}</select>
              </label>
              <label className="sd-f"><span><T>{"City"}</T></span><input value={city} onChange={(e) => setCity(e.target.value)} /></label>
              <label className="sd-f"><span><T>{"Fixed applicants (max)"}</T></span><input type="number" min={1} value={fixedApplicants} onChange={(e) => setFixedApplicants(e.target.value)} placeholder={tx("e.g. 20")} /></label>
              <label className="sd-f"><span><T>{"Closing date"}</T> *</span><input type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} required /></label>
              <label className="sd-f"><span><T>{"Closing hour"}</T></span>
                <select value={deadlineHour} onChange={(e) => setDeadlineHour(e.target.value)}>
                  {Array.from({ length: 24 }, (_, i) => i).map((h) => <option key={h} value={String(h)}>{String(h).padStart(2, "0")}:00</option>)}
                </select>
              </label>
            </>
          )}

          {part === 4 && (
            <>
              <fieldset className="sd-f sm:col-span-2">
                <legend><T>{"Benefits (pick more than one)"}</T></legend>
                <div className="flex flex-wrap gap-2">
                  {BENEFITS.map((b) => (
                    <button type="button" key={b} aria-pressed={benefits.includes(b)}
                      onClick={() => toggleArr(benefits, setBenefits, b)}
                      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem" }}>
                      {benefits.includes(b) ? "✓ " : ""}{b}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="sd-f sm:col-span-2">
                <legend><T>{"Requirements (pick more than one)"}</T></legend>
                <div className="flex flex-wrap gap-2">
                  {["ID card", "CV", "Certificate", "Diploma", "Degree", "References", "Experience 1+ yr", "Experience 3+ yr", "Driver's licence", "Passport"].map((r) => (
                    <button type="button" key={r} aria-pressed={requirements.includes(r)}
                      onClick={() => toggleArr(requirements, setRequirements, r)}
                      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem" }}>
                      {requirements.includes(r) ? "✓ " : ""}{r}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {part === 5 && (
            <>
              <fieldset className="sd-f sm:col-span-2">
                <legend><T>{"Responsibilities (pick more than one)"}</T></legend>
                <div className="flex flex-wrap gap-2">
                  {["Customer service", "Cleaning", "Cooking", "Driving", "Teaching", "Sales", "Administration", "IT support", "Security", "Warehouse work"].map((r) => (
                    <button type="button" key={r} aria-pressed={responsibilities.includes(r)}
                      onClick={() => toggleArr(responsibilities, setResponsibilities, r)}
                      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem" }}>
                      {responsibilities.includes(r) ? "✓ " : ""}{r}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="sd-f sm:col-span-2">
                <legend><T>{"Qualifications (pick more than one)"}</T></legend>
                <div className="flex flex-wrap gap-2">
                  {QUALS.map((q) => (
                    <button type="button" key={q} aria-pressed={qualifications.includes(q)}
                      onClick={() => toggleArr(qualifications, setQualifications, q)}
                      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem" }}>
                      {qualifications.includes(q) ? "✓ " : ""}{q}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {part === 6 && (
            <>
              <fieldset className="sd-f sm:col-span-2">
                <legend><T>{"Documents needed (pick more than one)"}</T></legend>
                <div className="flex flex-wrap gap-2">
                  {DOCS.map((doc) => (
                    <button type="button" key={doc} aria-pressed={documents.includes(doc)}
                      onClick={() => toggleArr(documents, setDocuments, doc)}
                      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem" }}>
                      {documents.includes(doc) ? "✓ " : ""}{doc}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="sd-f sm:col-span-2" style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
                <input type="checkbox" checked={mandatoryDocs} onChange={(e) => setMandatoryDocs(e.target.checked)} />
                <span><T>{"Mark selected documents as mandatory"}</T></span>
              </label>
              <label className="sd-f sm:col-span-2"><span><T>{"Upload photos (up to 3)"}</T></span>
                <input type="file" accept="image/*" multiple onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, 3);
                  setPhotos(files.map((f) => f.name));
                  haptic("tick");
                }} />
                {photos.length > 0 && <small>{photos.join(", ")}</small>}
              </label>
            </>
          )}

          {part === 7 && (
            <>
              <label className="sd-f sm:col-span-2"><span><T>{"About the job (max 2 lines)"}</T></span>
                <textarea rows={2} value={about} onChange={(e) => setAbout(e.target.value)} maxLength={240} />
              </label>
            </>
          )}

          <div className="flex flex-wrap gap-2">
            {part > 1 && <button type="button" className="sd-btn" onClick={() => { setPart(part - 1); haptic("tick"); }}><T>{"Back"}</T></button>}
            {part < 7 && <button type="button" className="sd-btn sd-btn-blue" onClick={() => { setPart(part + 1); haptic("tick"); }}><T>{"Next"}</T></button>}
            {part === 7 && <button type="submit" className="sd-btn sd-btn-blue" disabled={busy}>{busy ? <T>{"Saving…"}</T> : <T>{"Post job"}</T>}</button>}
          </div>
        </form>
      )}

      {/* Job cards grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem" }}>
        {filtered.length === 0 && <p className="sd-empty"><T>{"No job here yet."}</T></p>}
        {filtered.map((j) => {
          const t = timeLeft(j.deadline, now);
          return (
            <div key={j.id} className="sd-card" style={{ display: "grid", gap: ".5rem" }}>
              <header className="sd-card-h" style={{ marginBottom: 0 }}>
                <h2 style={{ fontSize: "1rem" }}>{j.title}</h2>
                <span className="sd-chip tnum">{t.open ? <T vars={{ t: t.text }}>{`{t} left`}</T> : <T>{"Closed"}</T>}</span>
              </header>
              <p style={{ fontSize: ".85rem", color: "var(--sd-mute)" }}>{j.employer}{j.city ? ` · ${j.city}` : ""} · {j.country_code.toUpperCase()}</p>
              {j.salary_label && <p style={{ fontSize: ".8rem" }}>{j.salary_label}</p>}
              <div className="flex flex-wrap gap-2">
                {j.published
                  ? <span className="sd-chip" data-c="a"><T>{"Published"}</T></span>
                  : <span className="sd-chip"><T>{"Draft"}</T></span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
