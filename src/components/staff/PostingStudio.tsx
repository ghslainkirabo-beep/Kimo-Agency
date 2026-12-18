"use client";
import { useState, type FormEvent, type ChangeEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa } from "@/lib/supabase";
import { destinations } from "@/content/site";
import { timeLeft, useNow, type Job } from "@/lib/jobs";
import { JobCard } from "@/components/jobs/JobCard";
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

const REQ_OPTS = ["ID card", "CV", "Certificate", "Diploma", "Degree", "References", "Experience 1+ yr", "Experience 3+ yr", "Driver's licence", "Passport"];

const RESP_OPTS = ["Customer service", "Cleaning", "Cooking", "Driving", "Teaching", "Sales", "Administration", "IT support", "Security", "Warehouse work"];

export function PostingStudio({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const now = useNow();
  const [main, setMain] = useState<string>("jobs");
  const [status, setStatus] = useState<string>("all");
  const [posting, setPosting] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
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

  const uploadPhoto = async (file: File) => {
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `job-photos/${Date.now()}-${Math.random().toString(36).slice(2)}-${safe}`;
      const { error } = await supa().storage.from("application-files").upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (error) return null;
      const { data } = supa().storage.from("application-files").getPublicUrl(path);
      return data?.publicUrl ?? null;
    } catch {
      return null;
    }
  };

  const onPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 3);
    if (!files.length) return;
    setPhotos(files.map((f) => f.name));
    setUploading(true);
    const urls: string[] = [];
    for (const f of files) {
      const u = await uploadPhoto(f);
      if (u) urls.push(u);
    }
    setPhotoUrls(urls);
    setUploading(false);
    haptic("tick");
  };

  const dbJobs = d.jobs.filter((j) => !/^SAMPLE\s*·/i.test(j.title));
  const filtered = dbJobs.filter((j) => {
    const t = timeLeft(j.deadline, now);
    if (status === "published") return !!j.published && t.open;
    if (status === "pending") return !j.published;
    if (status === "closed") return !!j.published && !t.open;
    if (status === "open") return t.open;
    return true;
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const jobTitle = (customTitle || title).trim();
    if (!jobTitle) { setMsg(tx("Job title is required.")); haptic("error"); return; }
    if (!category) { setMsg(tx("Category is required.")); haptic("error"); return; }
    if (!deadlineDate) { setMsg(tx("Closing date is required.")); haptic("error"); return; }
    setBusy(true); setMsg("");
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
      photoUrls.length ? `Photos: ${photoUrls.join("; ")}.` : "",
    ].filter(Boolean).join(" ");
    const row = {
      title: jobTitle, employer: d.me?.full_name ?? "KIMO staff", region, country_code: country,
      city: city || null, category, kind: main === "jobs" ? "job" : main, summary: about.trim() || null,
      requirements: reqText || null, salary_label: salary, apply_url: null, apply_email: null,
      deadline, published: true, posted_by: d.me?.full_name ?? "staff", checked_by: d.me?.full_name ?? "staff",
    };
    const { error } = await supa().from("jobs").insert(row);
    setBusy(false);
    if (error) { setMsg(tx("Could not save: ") + error.message); haptic("error"); return; }
    haptic("success"); setMsg(tx("Published on the website."));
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

  const chipBtn = (label: string, on: boolean, onClick: () => void) => (
    <button type="button" aria-pressed={on} onClick={onClick}
      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem", background: on ? "var(--sd-blue, #1F6FA8)" : undefined, color: on ? "#fff" : undefined }}>
      {on ? "✓ " : ""}{label}
    </button>
  );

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
        <p className="text-[13px] text-[var(--sd-mute)]"><T vars={{ n: filtered.length }}>{`{n} jobs in this view.`}</T></p>
        <button className="sd-btn sd-btn-blue" onClick={() => { setPosting(!posting); haptic("tap"); }}>
          <Icon name={posting ? "x" : "spark"} size={15} />{posting ? <T>{"Cancel"}</T> : <T>{"Post a job"}</T>}
        </button>
      </div>

      {msg && <p role="status" className="sd-note">{msg}</p>}

      {posting && (
        <form onSubmit={submit} className="sd-card sd-form" style={{ display: "grid", gap: "1.25rem" }}>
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
            <div className="sd-card" style={{ padding: "1rem", display: "grid", gap: ".8rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}><T>{"Basic info"}</T></h3>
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
            </div>
          )}

          {part === 2 && (
            <div className="sd-card" style={{ padding: "1rem", display: "grid", gap: ".8rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}><T>{"Type & salary"}</T></h3>
              <div className="sd-f sm:col-span-2">
                <span><T>{"Employment type (tick all that apply)"}</T></span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {EMP_TYPES.map((t) => chipBtn(t, empTypes.includes(t), () => toggleArr(empTypes, setEmpTypes, t)))}
                </div>
              </div>
              <label className="sd-f"><span><T>{"Salary min"}</T></span><input type="number" min={0} value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} /></label>
              <label className="sd-f"><span><T>{"Salary max"}</T></span><input type="number" min={0} value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} /></label>
              <label className="sd-f"><span><T>{"Currency"}</T></span>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
              </label>
            </div>
          )}

          {part === 3 && (
            <div className="sd-card" style={{ padding: "1rem", display: "grid", gap: ".8rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}><T>{"Location & applicants"}</T></h3>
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
            </div>
          )}

          {part === 4 && (
            <div className="sd-card" style={{ padding: "1rem", display: "grid", gap: ".8rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}><T>{"Benefits & requirements"}</T></h3>
              <div className="sd-f sm:col-span-2">
                <span><T>{"Benefits (pick more than one)"}</T></span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {BENEFITS.map((b) => chipBtn(b, benefits.includes(b), () => toggleArr(benefits, setBenefits, b)))}
                </div>
              </div>
              <div className="sd-f sm:col-span-2">
                <span><T>{"Requirements (pick more than one)"}</T></span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {REQ_OPTS.map((r) => chipBtn(r, requirements.includes(r), () => toggleArr(requirements, setRequirements, r)))}
                </div>
              </div>
            </div>
          )}

          {part === 5 && (
            <div className="sd-card" style={{ padding: "1rem", display: "grid", gap: ".8rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}><T>{"Responsibilities & qualifications"}</T></h3>
              <div className="sd-f sm:col-span-2">
                <span><T>{"Responsibilities (pick more than one)"}</T></span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {RESP_OPTS.map((r) => chipBtn(r, responsibilities.includes(r), () => toggleArr(responsibilities, setResponsibilities, r)))}
                </div>
              </div>
              <div className="sd-f sm:col-span-2">
                <span><T>{"Qualifications (pick more than one)"}</T></span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {QUALS.map((q) => chipBtn(q, qualifications.includes(q), () => toggleArr(qualifications, setQualifications, q)))}
                </div>
              </div>
            </div>
          )}

          {part === 6 && (
            <div className="sd-card" style={{ padding: "1rem", display: "grid", gap: ".8rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}><T>{"Documents"}</T></h3>
              <div className="sd-f sm:col-span-2">
                <span><T>{"Documents needed (pick more than one)"}</T></span>
                <div className="flex flex-wrap gap-2 mt-1">
                  {DOCS.map((doc) => chipBtn(doc, documents.includes(doc), () => toggleArr(documents, setDocuments, doc)))}
                </div>
              </div>
              <label className="sd-f sm:col-span-2" style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
                <input type="checkbox" checked={mandatoryDocs} onChange={(e) => setMandatoryDocs(e.target.checked)} />
                <span><T>{"Mark selected documents as mandatory"}</T></span>
              </label>
              <label className="sd-f sm:col-span-2"><span><T>{"Upload photos (up to 3)"}</T></span>
                <input type="file" accept="image/*" multiple onChange={onPhotos} disabled={uploading} />
                {uploading && <small>{tx("Uploading…")}</small>}
                {photos.length > 0 && <small>{photos.join(", ")}{photoUrls.length ? ` · ${photoUrls.length} uploaded` : ""}</small>}
              </label>
            </div>
          )}

          {part === 7 && (
            <div className="sd-card" style={{ padding: "1rem", display: "grid", gap: ".8rem" }}>
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}><T>{"About the job"}</T></h3>
              <label className="sd-f sm:col-span-2"><span><T>{"About the job (max 2 lines)"}</T></span>
                <textarea rows={2} value={about} onChange={(e) => setAbout(e.target.value)} maxLength={240} placeholder={tx("Short description of the job")} />
              </label>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {part > 1 && <button type="button" className="sd-btn" onClick={() => { setPart(part - 1); haptic("tick"); }}><T>{"Back"}</T></button>}
            {part < 7 && <button type="button" className="sd-btn sd-btn-blue" onClick={() => { setPart(part + 1); haptic("tick"); }}><T>{"Next"}</T></button>}
            {part === 7 && <button type="submit" className="sd-btn sd-btn-blue" disabled={busy || uploading}>{busy ? <T>{"Saving…"}</T> : <T>{"Publish job"}</T>}</button>}
          </div>
        </form>
      )}

      {/* Job cards grid - uses the real website JobCard so posted jobs look identical */}
      <div className="jb-grid">
        {filtered.length === 0 && <p className="sd-empty"><T>{"No job here yet."}</T></p>}
        {filtered.map((j) => <JobCard key={j.id} job={j} now={now} />)}
      </div>
    </div>
  );
}
