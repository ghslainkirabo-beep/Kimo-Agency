"use client";
import { useState, useRef, useEffect } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa, useAccount } from "@/lib/supabase";
import { computeProfileScore } from "@/lib/profileScore";
import { APP_STATUS, ago, type StaffData, type StaffApplication } from "./data";

// Reuse the note parser from Views so the choose area shows every field.
function parseApplicationNote(note: string | null): {
  name?: string; phone?: string; email?: string; start?: string; cv?: string; cvFile?: string; cvUrl?: string;
  docs: string[]; files: { kind: string; name: string; url?: string }[];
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

const CATEGORIES = [
  { id: "jobs", label: "Jobs & gigs", kind: "job-rw" },
  { id: "study", label: "Study abroad", kind: "study-abroad" },
  { id: "work", label: "Work abroad", kind: "job-abroad" },
  { id: "studywork", label: "Study & work abroad", kind: "study-abroad" },
  { id: "live", label: "Live & relocate abroad", kind: "live-abroad" },
] as const;

const STATUS_TABS = [
  { id: "submitted", label: "Submitted", color: "#9CA3AF" },
  { id: "review", label: "In review", color: "#C98512" },
  { id: "rejected", label: "Rejected", color: "#B94A4A" },
  { id: "offered", label: "Offered", color: "#1F6FA8" },
  { id: "served", label: "Served", color: "#2E6B4F" },
  { id: "notserved", label: "Not served", color: "#7C5A9E" },
] as const;

const statusMatches = (s: string, tab: string) => {
  if (tab === "submitted") return s === "submitted";
  if (tab === "review") return s === "contacted" || s === "in_progress";
  if (tab === "rejected") return s === "rejected";
  if (tab === "offered") return s === "offer";
  if (tab === "served") return s === "served";
  if (tab === "notserved") return s === "not_served";
  return true;
};

const initials = (name: string) => (name || "?").split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase();

// Message templates
const TEMPLATES: Record<string, Record<string, string[]>> = {
  rejected: {
    en: [
      "Hello {name}, KIMO is kindly with you on every step you make. Today we could not move you forward for the {job} position. We are sorry about this opportunity, but keep up with us; you will grow stronger in this career by building your potential.",
      "Dear {name}, thank you for applying for {job}. After review, we will not be able to offer you this role. Please keep your profile updated and apply again when a new matching job opens.",
      "Hi {name}, we appreciate your interest in {job}. We have chosen other candidates for this round. Stay close to KIMO; your next opportunity is coming.",
    ],
    fr: [
      "Bonjour {name}, KIMO est à vos côtés à chaque étape. Aujourd'hui nous ne pouvons pas vous retenir pour le poste de {job}. Nous sommes désolés, mais restez avec nous; vous deviendrez plus fort dans cette carrière.",
      "Cher {name}, merci d'avoir postulé pour {job}. Après examen, nous ne pouvons pas vous offrir ce poste. Gardez votre profil à jour et postulez à nouveau.",
      "Bonjour {name}, nous apprécions votre intérêt pour {job}. Nous avons choisi d'autres candidats. Restez proche de KIMO; votre prochaine opportunité arrive.",
    ],
    rw: [
      "Muraho {name}, KIMO iri kumwe nawe muri buri ntambwe. Uyu munsi ntidushobora kugukomeza ku mwanya wa {job}. Tubabariye, ariko komeza utwere; uzakomera muri iyi mirimo.",
      "Mugenzi {name}, urakoze gusaba akazi ka {job}. Nyuma yo gusuzuma, ntidushobora kuguha uyu mwanya. Komeza uvugurura umwirondoro wawe kandi usabe nanone.",
      "Muraho {name}, twishimiye ko ushishikajwe na {job}. Twahisemo abandi bahatanira. Komeza uri hafi ya KIMO; amahirwe yawe ari hafi.",
    ],
  },
  offered: {
    en: [
      "Hello {name}, great news! KIMO would like to offer you the {job} position. Please come to our office at Prince House, 2nd floor, Remera, Kigali, to complete the next steps. We look forward to working with you.",
      "Dear {name}, you did well in the review. KIMO is offering you {job}. Come to the KIMO office at Prince House, 2nd floor, Remera, Kigali, to sign and start. Congratulations!",
      "Hi {name}, your application for {job} has been accepted. Please visit the KIMO office at Prince House, 2nd floor, Remera, Kigali, for onboarding. We are happy to have you.",
    ],
    fr: [
      "Bonjour {name}, bonne nouvelle! KIMO souhaite vous offrir le poste de {job}. Venez à notre bureau, Prince House, 2e étage, Remera, Kigali, pour les prochaines étapes. Au plaisir de travailler avec vous.",
      "Cher {name}, vous avez bien réussi l'examen. KIMO vous offre {job}. Venez au bureau KIMO, Prince House, 2e étage, Remera, Kigali, pour signer et commencer. Félicitations!",
      "Bonjour {name}, votre candidature pour {job} est acceptée. Visitez le bureau KIMO, Prince House, 2e étage, Remera, Kigali, pour l'intégration. Nous sommes heureux de vous accueillir.",
    ],
    rw: [
      "Muraho {name}, amakuru meza! KIMO ishaka kuguha umwanya wa {job}. Ngwino ku biro byacu kuri Prince House, ibyiciro bya 2, Remera, Kigali, gukomeza intambwe zikurikira. Turishimye kukorana nawe.",
      "Mugenzi {name}, washyizeho neza muri gusuzumwa. KIMO iraguha {job}. Ngwino ku biro bya KIMO kuri Prince House, ibyiciro bya 2, Remera, Kigali, gusinya no gutangira. Amahoro!",
      "Muraho {name}, gusaba kwawe kwa {job} kwemerewe. Ngwino ku biro bya KIMO kuri Prince House, ibyiciro bya 2, Remera, Kigali, kwiyandikisha. Turanezerewe kugufata.",
    ],
  },
};

export function Applications({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const me = useAccount();
  const [lockState, setLockState] = useState<"free" | "mine" | "locked">("free");
  const [lockedBy, setLockedBy] = useState<string | null>(null);
  const selectedAppRef = useRef<string | null>(null);
  const [category, setCategory] = useState<string>("jobs");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [statusTab, setStatusTab] = useState<string>("submitted");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "yesterday" | "pick">("all");
  const [pickDate, setPickDate] = useState("");
  const [position, setPosition] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<string | null>(null);
  useEffect(() => { selectedAppRef.current = selectedApp; }, [selectedApp]);
  useEffect(() => {
    return () => {
      const id = selectedAppRef.current;
      if (id) void supa().rpc("release_applicant", { p_id: id });
    };
  }, []);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<"rejected" | "offered" | null>(null);
  const [msgText, setMsgText] = useState("");
  const [msgLang, setMsgLang] = useState<"en" | "fr" | "rw">("en");
  const [msgTemplateIdx, setMsgTemplateIdx] = useState<number>(0);

  const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
  const isYesterday = (iso: string) => { const n = new Date(); n.setDate(n.getDate() - 1); return new Date(iso).toDateString() === n.toDateString(); };

  const cat = CATEGORIES.find((c) => c.id === category)!;
  const catAppsAll = d.applications.filter((a) => a.kind === cat.kind);
  const countryGroups = Array.from(catAppsAll.reduce((m, a) => { const c = (a.country_code || "??").toUpperCase(); m.set(c, (m.get(c) || 0) + 1); return m; }, new Map<string, number>())).sort((a, b) => b[1] - a[1]);
  const catApps = category === "jobs" || countryFilter === "all" ? catAppsAll : catAppsAll.filter((a) => (a.country_code || "??").toUpperCase() === countryFilter);

  const filteredByDate = catApps.filter((a) => {
    if (dateFilter === "today" && !isToday(a.applied_at)) return false;
    if (dateFilter === "yesterday" && !isYesterday(a.applied_at)) return false;
    if (dateFilter === "pick" && pickDate && new Date(a.applied_at).toDateString() !== new Date(pickDate).toDateString()) return false;
    return true;
  });

  const positionOptions = Array.from(new Set(filteredByDate.map((a) => a.title))).sort();

  const filteredByPos = position === "all" ? filteredByDate : filteredByDate.filter((a) => a.title === position);

  // group by job
  type JobGroup = { key: string; title: string; employer: string; country_code: string; city: string | null; applicants: StaffApplication[] };
  const jobMap = new Map<string, JobGroup>();
  for (const a of filteredByPos) {
    const key = `${a.title}||${a.ref}`;
    if (!jobMap.has(key)) jobMap.set(key, { key, title: a.title, employer: a.employer, country_code: a.country_code, city: a.city, applicants: [] });
    jobMap.get(key)!.applicants.push(a);
  }
  const jobs = Array.from(jobMap.values()).sort((a, b) => b.applicants.length - a.applicants.length);

  const currentJob = selectedJob ? jobs.find((j) => j.key === selectedJob) ?? null : null;
  const jobApplicants = currentJob
    ? currentJob.applicants.filter((a) => statusMatches(a.status, statusTab))
    : [];
  const selApp = selectedApp ? d.applications.find((a) => a.id === selectedApp) ?? null : null;
  const prof = selApp ? d.profiles.find((p) => p.user_id === selApp.user_id) : undefined;
  const score = prof ? computeProfileScore(prof as Record<string, unknown>) : null;
  const note = selApp ? parseApplicationNote(selApp.cover_letter) : null;
  const st = (id: string) => APP_STATUS.find((x) => x.id === id) ?? APP_STATUS[0];

  const saveStatus = async (id: string, status: string, extra?: Record<string, unknown>) => {
    setBusy(true);
    const { error } = await supa().from("applications").update({ status, ...extra }).eq("id", id);
    setBusy(false);
    haptic(error ? "error" : "success");
    if (!error) reload();
  };

  const notifyApplicant = async (userId: string, title: string, body: string, refId: string) => {
    try { await supa().from("notifications").insert({ user_id: userId, kind: "status", title, body, ref: refId }); } catch { /* ignore */ }
  };

const closeJobForRef = async (ref: string) => {
  if (!ref) return;

  const currentTime = new Date();

  try {
    const job = d.jobs.find((x) => x.id === ref);

    if (job && +new Date(job.deadline) > currentTime.getTime()) {
      await supa()
        .from("jobs")
        .update({ deadline: currentTime.toISOString() })
        .eq("id", ref);
    }
  } catch {
    /* best effort */
  }
};

  const openApplicant = (id: string) => {
    // release the previously opened applicant first
    if (selectedApp && selectedApp !== id && lockState === "mine") void supa().rpc("release_applicant", { p_id: selectedApp });
    setSelectedApp(id);
    setLockState("free");
    setLockedBy(null);
    const a = d.applications.find((x) => x.id === id);
    (async () => {
      const { data: ok } = await supa().rpc("claim_applicant", { p_id: id });
      const row = d.applications.find((x) => x.id === id);
      if (ok === true) setLockState("mine");
      else if (row?.claimed_by && row.claimed_by !== me?.id) { setLockState("locked"); setLockedBy(row.claimed_by); }
      else setLockState("mine");
      if (a && a.status === "submitted") {
        await saveStatus(id, "in_progress");
        await notifyApplicant(a.user_id, "KIMO is reviewing your application", `KIMO is reviewing your application on job ${a.title}.`, a.id);
        reload();
      }
    })();
  };

  const openMessageModal = (kind: "rejected" | "offered") => {
    if (!selApp) return;
    const applicantName = prof?.full_name ?? note?.name ?? "applicant";
    const tmpl = TEMPLATES[kind][msgLang][msgTemplateIdx] ?? TEMPLATES[kind][msgLang][0];
    const text = tmpl.replace("{name}", applicantName).replace("{job}", selApp.title);
    setMsgText(text);
    setModal(kind);
  };

  const sendMessage = async () => {
    if (!selApp || !modal || lockState === "locked") return;
    const phone = prof?.phone ?? note?.phone;
    const newStatus = modal === "rejected" ? "rejected" : "offer";
    await saveStatus(selApp.id, newStatus);
    const title = modal === "rejected" ? "Update on your application" : "Offer from KIMO";
    await notifyApplicant(selApp.user_id, title, msgText, selApp.id);
    if (phone) {
      const url = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msgText)}`;
      window.open(url, "_blank", "noopener");
    }
    setModal(null);
    haptic("success");
  };

  const handleNext = () => {
    if (!selApp) return;
    // show choice via modal state "choose"
    setModal(null);
    // We'll use a separate state for choice; reuse modal with null? Use a dedicated state.
    setChoiceOpen(true);
  };
  const [choiceOpen, setChoiceOpen] = useState(false);

  const av = (name: string) => initials(name);

  return (
    <div className="grid gap-4">
      {/* Top slim pill switches */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="sd-seg sd-pillgrow" role="tablist" style={{ flex: "1 1 auto", minWidth: 0, overflowX: "auto" }}>
          {CATEGORIES.map((c) => (
            <button key={c.id} role="tab" aria-selected={category === c.id}
              onClick={() => { setCategory(c.id); setCountryFilter("all"); setSelectedJob(null); setSelectedApp(null); haptic("tick"); }}
              style={{ whiteSpace: "nowrap" }}>
              <T>{c.label}</T>
            </button>
          ))}
        </div>
      </div>

      {category !== "jobs" && countryGroups.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: ".6rem" }}>
          <button className="sd-card" style={{ textAlign: "left", cursor: "pointer", padding: ".7rem", display: "grid", gap: ".3rem", boxShadow: countryFilter === "all" ? "inset 0 0 0 2px var(--sd-blue)" : undefined }} onClick={() => { setCountryFilter("all"); setSelectedJob(null); setSelectedApp(null); haptic("tick"); }}>
            <span style={{ fontSize: ".75rem", color: "var(--sd-mute)" }}><T>{"All countries"}</T></span>
            <b style={{ fontSize: "1.05rem" }}>{catAppsAll.length}</b>
          </button>
          {countryGroups.map(([code, n]) => (
            <button key={code} className="sd-card" style={{ textAlign: "left", cursor: "pointer", padding: ".7rem", display: "grid", gap: ".3rem", boxShadow: countryFilter === code ? "inset 0 0 0 2px var(--sd-blue)" : undefined }} onClick={() => { setCountryFilter(code); setSelectedJob(null); setSelectedApp(null); haptic("tick"); }}>
              <span style={{ display: "flex", alignItems: "center", gap: ".4rem", fontSize: ".8rem" }}><span className={`fi fi-${code.toLowerCase()} rounded-[2px]`} /><b>{code}</b></span>
              <span style={{ fontSize: ".75rem", color: "var(--sd-mute)" }}><T vars={{ n }}>{`{n} applicants`}</T></span>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="sd-seg sd-pillgrow" role="tablist" style={{ flex: "1 1 auto", minWidth: 0, overflowX: "auto" }}>
          {STATUS_TABS.map((s) => (
            <button key={s.id} role="tab" aria-selected={statusTab === s.id}
              onClick={() => { setStatusTab(s.id); haptic("tick"); }}
              style={{ whiteSpace: "nowrap" }}>
              <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 999, background: s.color, marginRight: 6 }} />
              <T>{s.label}</T>
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="sd-appfilters">
        <label className="sd-f sd-appfilter">
          <span><T>{"Date"}</T></span>
          <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}>
            <option value="all">{tx("All dates")}</option>
            <option value="today">{tx("Today")}</option>
            <option value="yesterday">{tx("Yesterday")}</option>
            <option value="pick">{tx("Pick a date")}</option>
          </select>
        </label>
        {dateFilter === "pick" && (
          <label className="sd-f sd-appfilter">
            <span><T>{"Day"}</T></span>
            <input type="date" value={pickDate} onChange={(e) => setPickDate(e.target.value)} />
          </label>
        )}
        <label className="sd-f sd-appfilter">
          <span><T>{"Position"}</T></span>
          <select value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="all">{tx("All positions")}</option>
            {positionOptions.map((j) => <option key={j} value={j}>{j}</option>)}
          </select>
        </label>
        <div className="sd-f sd-appfilter" style={{ minWidth: 0 }}>
          <span><T>{"View"}</T></span>
          <div className="flex gap-1">
            <button className="sd-btn" style={{ padding: "0 .6rem", height: "2rem" }} aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")}><Icon name="spark" size={14} /></button>
            <button className="sd-btn" style={{ padding: "0 .6rem", height: "2rem" }} aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")}><Icon name="doc" size={14} /></button>
          </div>
        </div>
      </div>

      <p className="sd-appcount"><T vars={{ n: filteredByPos.length }}>{`{n} applicants`}</T></p>

      {/* Job cards grid OR split view */}
      {!currentJob ? (
        viewMode === "grid" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem" }}>
            {jobs.length === 0 && <p className="sd-empty"><T>{"No application here yet."}</T></p>}
            {jobs.map((j) => {
              const applicants = j.applicants;
              const shown = applicants.slice(0, 5);
              return (
                <button key={j.key} className="sd-card" style={{ textAlign: "left", cursor: "pointer", display: "grid", gap: ".6rem" }}
                  onClick={() => { const r = j.applicants[0]?.ref; if (r) void closeJobForRef(r); setSelectedJob(j.key); setSelectedApp(null); haptic("tick"); }}>
                  <header className="sd-card-h" style={{ marginBottom: 0 }}>
                    <h2 style={{ fontSize: "1rem" }}>{j.title}</h2>
                    <span className="sd-chip tnum">{applicants.length}</span>
                  </header>
                  <p style={{ fontSize: ".85rem", color: "var(--sd-mute)" }}>{j.employer}{j.city ? ` · ${j.city}` : ""} · {j.country_code.toUpperCase()}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
                    {shown.map((a) => {
                      const p = d.profiles.find((q) => q.user_id === a.user_id);
                      const name = p?.full_name ?? parseApplicationNote(a.cover_letter).name ?? "?";
                      return (
                        <span key={a.id} className="sd-av" style={{ width: 30, height: 30, fontSize: 11 }}>{av(name)}</span>
                      );
                    })}
                    {applicants.length > shown.length && <span style={{ fontSize: ".75rem", color: "var(--sd-mute)" }}>+{applicants.length - shown.length}</span>}
                  </div>
                  <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap" }}>
                    {STATUS_TABS.map((s) => {
                      const n = applicants.filter((a) => statusMatches(a.status, s.id)).length;
                      if (!n) return null;
                      return <span key={s.id} className="sd-chip" style={{ fontSize: ".7rem" }}><span style={{ display: "inline-block", width: 6, height: 6, borderRadius: 999, background: s.color, marginRight: 4 }} />{n} {s.label}</span>;
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <ul className="sd-rows">
            {jobs.map((j) => (
              <li key={j.key}>
                <button onClick={() => { const r = j.applicants[0]?.ref; if (r) void closeJobForRef(r); setSelectedJob(j.key); setSelectedApp(null); haptic("tick"); }}>
                  <span className="sd-dot" data-s="contacted" />
                  <span className="min-w-0 flex-1"><b>{j.title}</b><small>{j.employer} · {j.applicants.length} applicants</small></span>
                  <span className="sd-when tnum">{ago(j.applicants[0]?.applied_at ?? new Date().toISOString())}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="sd-split">
          <section className="sd-card sd-list">
            <header className="sd-card-h">
              <h2>{currentJob.title}</h2>
              <button className="sd-btn" onClick={() => { if (selectedApp && lockState === "mine") void supa().rpc("release_applicant", { p_id: selectedApp }); setSelectedJob(null); setSelectedApp(null); setLockState("free"); }}><Icon name="x" size={14} /><T>{"Back"}</T></button>
            </header>
            <p style={{ fontSize: ".85rem", color: "var(--sd-mute)", marginBottom: ".5rem" }}>{currentJob.employer} · {currentJob.applicants.length} applicants</p>
            {jobApplicants.length === 0 ? <p className="sd-empty"><T>{"No applicant in this stage."}</T></p> : (
              <ul className="sd-rows">
                {jobApplicants.map((a) => {
                  const p = d.profiles.find((q) => q.user_id === a.user_id);
                  const nm = p?.full_name ?? parseApplicationNote(a.cover_letter).name ?? "—";
                  const s = st(a.status);
                  return (
                    <li key={a.id}>
                      <button aria-current={a.id === selectedApp || undefined} onClick={() => { openApplicant(a.id); haptic("tick"); }}>
                        <span className="sd-av" style={{ width: 30, height: 30, fontSize: 11 }}>{av(nm)}</span>
                        <span className="min-w-0 flex-1"><b>{nm}</b><small>{p?.field ?? ""} · {tx(s.label)}</small></span>
                        <span className="sd-when tnum">{ago(a.applied_at)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="an-v5card" style={{ padding: "1.25rem 1.3rem", gap: "1rem" }}>
            {!selApp ? <p className="sd-empty"><T>{"Choose an applicant to work on them here."}</T></p> : (
              <>
                {/* Header: avatar tile + name + profile score + status */}
                <header className="an-v5-chead">
                  <span className="an-v5-tile" style={{ width: "3rem", height: "3rem", borderRadius: "14px", fontSize: "1.1rem", fontWeight: 700, display: "grid", placeItems: "center" }}>
                    {initials(prof?.full_name ?? note?.name ?? "?")}
                  </span>
                  <div className="an-v5-ctxt" style={{ flex: 1, minWidth: 0 }}>
                    <h3 className="an-v5-ct" style={{ fontSize: "1.15rem" }}>{prof?.full_name ?? note?.name ?? "Applicant"}</h3>
                    <p className="an-v5-cs">{prof?.field ? `${prof.field} · ` : ""}{(prof?.phone || note?.phone) ?? ""}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {score && (
                      <span className="an-v5-pill" style={{ background: score.score >= 85 ? "#16a34a22" : score.score >= 75 ? "#7aa8c722" : score.score >= 65 ? "#03203D22" : score.score >= 50 ? "#7c3aed22" : "#dc262622", color: score.score >= 85 ? "#16a34a" : score.score >= 75 ? "#7aa8c7" : score.score >= 65 ? "#03203D" : score.score >= 50 ? "#7c3aed" : "#dc2626", fontWeight: 700 }}>
                        {score.score}% profile
                      </span>
                    )}
                    <span className="an-v5-pill an-pill-info"><T>{st(selApp.status).label}</T></span>
                  </div>
                </header>

                {/* progress track */}
                <div className="al-appprog" style={{ gridTemplateColumns: `repeat(${(selApp.status === "rejected" ? 3 : selApp.status === "not_served" ? 4 : 4)}, 1fr)`, marginBottom: ".75rem" }}>
                  {(selApp.status === "rejected"
                    ? ["Submitted", "In review", "Not selected"]
                    : selApp.status === "not_served"
                    ? ["Submitted", "In review", "Offered", "Not served"]
                    : ["Submitted", "In review", "Offered", "Served"]).map((s, n) => {
                    const cur = selApp.status === "submitted" ? 0 : (selApp.status === "contacted" || selApp.status === "in_progress") ? 1 : (selApp.status === "offer") ? 2 : (selApp.status === "served") ? 3 : (selApp.status === "not_served") ? 3 : (selApp.status === "rejected") ? 2 : 0;
                    const terminal = (n === 2 && selApp.status === "rejected") || (n === 3 && (selApp.status === "not_served"));
                    return <span key={s} data-on={n <= cur || undefined} data-now={n === cur || undefined} data-terminal={terminal || undefined}><i /><T>{s}</T></span>;
                  })}
                </div>

                {/* Applicant details */}
                <section className="an-v5card" style={{ padding: "1rem", gap: ".6rem" }}>
                  <header className="an-v5-chead">
                    <span className="an-v5-tile"><Icon name="users" size={18} /></span>
                    <div className="an-v5-ctxt">
                      <h3 className="an-v5-ct"><T>{"Applicant details"}</T></h3>
                    </div>
                  </header>
                  <dl className="an-v5-grid2">
                    <div><dt><T>{"Job"}</T></dt><dd>{selApp.title}</dd></div>
                    <div><dt><T>{"Applicant"}</T></dt><dd>{prof?.full_name ?? note?.name ?? "—"}</dd></div>
                    {(prof?.phone || note?.phone) && <div><dt><T>{"Phone"}</T></dt><dd>{prof?.phone ?? note?.phone}</dd></div>}
                    {prof?.field && <div><dt><T>{"Field"}</T></dt><dd>{prof.field}</dd></div>}
                    <div><dt><T>{"Applied"}</T></dt><dd>{new Date(selApp.applied_at).toLocaleString()}</dd></div>
                    {selApp.salary && <div><dt><T>{"Salary"}</T></dt><dd>{selApp.salary}</dd></div>}
                  </dl>
                </section>

                {/* Documents */}
                {(note?.cv || (note?.docs && note.docs.length > 0) || (note?.files && note.files.length > 0)) && (
                  <section className="an-v5card" style={{ padding: "1rem", gap: ".6rem" }}>
                    <header className="an-v5-chead">
                      <span className="an-v5-tile"><Icon name="doc" size={18} /></span>
                      <div className="an-v5-ctxt">
                        <h3 className="an-v5-ct"><T>{"Documents"}</T></h3>
                      </div>
                    </header>
                    <dl className="an-v5-grid2">
                      {note?.cv && <div><dt><T>{"CV"}</T></dt><dd>{note.cv}{note.cvUrl ? <> · <a href={note.cvUrl} target="_blank" rel="noopener" className="underline">{tx("Open file")}</a></> : null}</dd></div>}
                      {note?.docs && note.docs.length > 0 && <div><dt><T>{"Documents"}</T></dt><dd>{note.docs.join(", ")}</dd></div>}
                      {note?.files && note.files.length > 0 && (
                        <div style={{ gridColumn: "1 / -1" }}>
                          <dt><T>{"Attached files"}</T></dt>
                          <dd>
                            <ul className="an-v5-attlist">
                              {note.files.map((f, i) => (
                                <li key={i} className="an-v5-att">
                                  <span className="an-v5-tile an-v5-tile-sm"><Icon name="doc" size={16} /></span>
                                  <span className="an-v5-att-txt">
                                    <b>{f.kind}</b>
                                    <em>{f.name}</em>
                                  </span>
                                  {f.url && <a href={f.url} target="_blank" rel="noopener" className="an-v5-pill an-pill-info" style={{ textDecoration: "none" }}>{tx("Open")}</a>}
                                </li>
                              ))}
                            </ul>
                          </dd>
                        </div>
                      )}
                    </dl>
                  </section>
                )}

                {/* Profile details */}
                {(note?.education || note?.languages || note?.skills || note?.experience || note?.why || note?.relocate || note?.extraSkills) && (
                  <section className="an-v5card" style={{ padding: "1rem", gap: ".6rem" }}>
                    <header className="an-v5-chead">
                      <span className="an-v5-tile"><Icon name="work" size={18} /></span>
                      <div className="an-v5-ctxt">
                        <h3 className="an-v5-ct"><T>{"Profile details"}</T></h3>
                      </div>
                    </header>
                    <dl className="an-v5-grid2">
                      {note?.education && <div><dt><T>{"Education"}</T></dt><dd>{note.education}</dd></div>}
                      {note?.languages && <div><dt><T>{"Languages"}</T></dt><dd>{note.languages}</dd></div>}
                      {note?.skills && <div><dt><T>{"Skills"}</T></dt><dd>{note.skills}</dd></div>}
                      {note?.experience && <div><dt><T>{"Experience"}</T></dt><dd>{note.experience}</dd></div>}
                      {note?.extraSkills && <div><dt><T>{"Additional skills"}</T></dt><dd>{note.extraSkills}</dd></div>}
                      {note?.relocate && <div><dt><T>{"Can relocate/travel"}</T></dt><dd>{note.relocate}</dd></div>}
                      {note?.why && <div style={{ gridColumn: "1 / -1" }}><dt><T>{"Why fits"}</T></dt><dd className="whitespace-pre-wrap">{note.why}</dd></div>}
                    </dl>
                  </section>
                )}

                {/* Contact actions */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {(prof?.phone || note?.phone) && <a className="sd-btn" href={`tel:${prof?.phone ?? note?.phone}`}><Icon name="phone" size={15} />{prof?.phone ?? note?.phone}</a>}
                  {(prof?.phone || note?.phone) && <a className="sd-btn" href={`https://wa.me/${(prof?.phone ?? note?.phone ?? "").replace(/\D/g, "")}`} target="_blank" rel="noopener"><Icon name="chat" size={15} />WhatsApp</a>}
                </div>

                {lockState === "locked" && <p style={{ color: "#B94A4A", fontSize: ".85rem" }}><T>{`This applicant is being handled by another staff member.`}</T></p>}

                {/* stage selector + Next */}
                <div className="mt-4 grid gap-3">
                  <label className="sd-f" style={{ maxWidth: 280 }}>
                    <span><T>{"Applicant stage"}</T></span>
                    <select value={selApp.status} disabled={busy || lockState === "locked"} onChange={async (e) => {
                      const v = e.target.value;
                      await saveStatus(selApp.id, v);
                      const label = APP_STATUS.find((x) => x.id === v)?.label ?? v;
                      await notifyApplicant(selApp.user_id, "Application update", `Your application status is now: ${label}.`, selApp.id);
                      if (v === "served" || v === "not_served" || v === "rejected") { await supa().rpc("release_applicant", { p_id: selApp.id }); setLockState("free"); }
                      reload();
                    }}>
                      <option value="submitted">{tx("Submitted")}</option>
                      <option value="contacted">{tx("Contacted")}</option>
                      <option value="in_progress">{tx("In review")}</option>
                      <option value="offer">{tx("Offered")}</option>
                      <option value="served">{tx("Served")}</option>
                      <option value="not_served">{tx("Not served")}</option>
                      <option value="rejected">{tx("Rejected")}</option>
                    </select>
                  </label>
                  <div><button className="sd-btn sd-btn-blue" disabled={busy || lockState === "locked"} onClick={handleNext}><T>{"Next"}</T> <Icon name="arrow" size={14} /></button></div>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Choice popup */}
      {choiceOpen && selApp && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "grid", placeItems: "center", zIndex: 50 }} onClick={() => setChoiceOpen(false)}>
          <div className="sd-card" style={{ maxWidth: 420, width: "90%" }} onClick={(e) => e.stopPropagation()}>
            <header className="sd-card-h"><h2><T>{"Decision"}</T></h2></header>
            <p style={{ marginBottom: "1rem" }}><T>{"Choose the outcome for this applicant."}</T></p>
            <div className="flex gap-2">
              <button className="sd-btn sd-btn-red" onClick={() => { setChoiceOpen(false); openMessageModal("rejected"); }}><T>{"Rejected"}</T></button>
              <button className="sd-btn sd-btn-blue" onClick={() => { setChoiceOpen(false); openMessageModal("offered"); }}><T>{"Offered"}</T></button>
              <button className="sd-btn" onClick={() => setChoiceOpen(false)}><T>{"Cancel"}</T></button>
            </div>
          </div>
        </div>
      )}

      {/* Message modal */}
      {modal && selApp && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "grid", placeItems: "center", zIndex: 50 }} onClick={() => setModal(null)}>
          <div className="sd-card" style={{ maxWidth: 560, width: "92%", maxHeight: "85vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <header className="sd-card-h">
              <h2><T>{modal === "rejected" ? "Rejection message" : "Offer message"}</T></h2>
              <div className="flex items-center gap-1">
                <button type="button" className="sd-btn" title={tx("Translate message")} aria-label={tx("Translate message")} style={{ padding: "0 .5rem", height: "1.8rem" }}
                  onClick={() => {
                    const order: ("en" | "fr" | "rw")[] = ["en", "fr", "rw"];
                    const next = order[(order.indexOf(msgLang) + 1) % order.length];
                    setMsgLang(next);
                    const applicantName = prof?.full_name ?? note?.name ?? "applicant";
                    const tmpl = TEMPLATES[modal][next][msgTemplateIdx] ?? TEMPLATES[modal][next][0];
                    setMsgText(tmpl.replace("{name}", applicantName).replace("{job}", selApp.title));
                    haptic("tick");
                  }}>
                  <Icon name="globe" size={14} />
                </button>
                {(["en", "fr", "rw"] as const).map((l) => (
                  <button key={l} className="sd-btn" style={{ padding: "0 .5rem", height: "1.8rem", fontSize: ".75rem" }} aria-pressed={msgLang === l}
                    onClick={() => {
                      setMsgLang(l);
                      const applicantName = prof?.full_name ?? note?.name ?? "applicant";
                      const tmpl = TEMPLATES[modal][l][msgTemplateIdx] ?? TEMPLATES[modal][l][0];
                      setMsgText(tmpl.replace("{name}", applicantName).replace("{job}", selApp.title));
                    }}>{l.toUpperCase()}</button>
                ))}
              </div>
            </header>
            <p style={{ fontSize: ".8rem", color: "var(--sd-mute)", marginBottom: ".5rem" }}><T>{"Pick a template, then edit before sending."}</T></p>
            <div className="grid gap-2" style={{ marginBottom: ".75rem" }}>
              {TEMPLATES[modal][msgLang].map((t, i) => (
                <button key={i} className="sd-btn" style={{ textAlign: "left", height: "auto", padding: ".5rem", fontSize: ".8rem", whiteSpace: "normal" }}
                  onClick={() => {
                    setMsgTemplateIdx(i);
                    const applicantName = prof?.full_name ?? note?.name ?? "applicant";
                    setMsgText(t.replace("{name}", applicantName).replace("{job}", selApp.title));
                  }}>
                  {t.slice(0, 90)}…
                </button>
              ))}
            </div>
            <textarea value={msgText} onChange={(e) => setMsgText(e.target.value)} rows={6} style={{ width: "100%", padding: ".6rem", borderRadius: 12, border: "1px solid var(--sd-line, #ddd)", fontSize: ".9rem" }} />
            <div className="mt-3 flex flex-wrap gap-2 items-center">
              <button className="sd-btn sd-btn-blue" disabled={busy} onClick={sendMessage}>
                <Icon name="chat" size={15} /><T>{"Send"}</T>
              </button>
              <button className="sd-btn" onClick={() => setModal(null)}><T>{"Cancel"}</T></button>
              <span style={{ fontSize: ".75rem", color: "var(--sd-mute)", marginLeft: "auto" }}>
                <Icon name="chat" size={12} /> <T>{"Sends to WhatsApp and the applicant's account."}</T>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Served / not served quick action when offered */}
      {selApp && selApp.status === "offer" && (
        <div style={{ position: "fixed", bottom: 12, right: 12, zIndex: 40, display: "flex", gap: ".4rem" }}>
          <button className="sd-btn" style={{ background: "#7C5A9E", color: "#fff" }} disabled={busy || lockState === "locked"} onClick={async () => { await saveStatus(selApp.id, "not_served"); await notifyApplicant(selApp.user_id, "Application update", "Your application was marked as not served.", selApp.id); await supa().rpc("release_applicant", { p_id: selApp.id }); setLockState("free"); reload(); }}><T>{"Not served"}</T></button>
          <button className="sd-btn" style={{ background: "#2E6B4F", color: "#fff" }} disabled={busy || lockState === "locked"} onClick={async () => { await saveStatus(selApp.id, "served"); await notifyApplicant(selApp.user_id, "Application update", "Your application was marked as served.", selApp.id); await supa().rpc("release_applicant", { p_id: selApp.id }); setLockState("free"); reload(); }}><T>{"Served"}</T></button>
        </div>
      )}
    </div>
  );
}
