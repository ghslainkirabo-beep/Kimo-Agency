"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type TouchEvent as RTouchEvent } from "react";
import gsap from "gsap";
import { Link, T, useLang, useLocaleRouter, useT } from "@/i18n/client";
import { usePathname } from "next/navigation";
import { basePath, localePath, locales } from "@/i18n/config";
import { supa, useAccount, forget } from "@/lib/supabase";
import { useSaved } from "@/lib/saved";
import { haptic } from "@/lib/haptics";
import { destinations, company } from "@/content/site";
import { tours } from "@/content/tours";
import { useJobs, type Job } from "@/lib/jobs";
import { APP_STATUS_TEXT, useApplications, type AppKind, type AppStatus, type Application } from "@/lib/applications";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";
import { BadgeLogo } from "./Logo";
import { AbroadRoom } from "./portal/AbroadRoom";
import { JobsRoom } from "./portal/JobsRoom";
import { ApplicationsRoom } from "./portal/ApplicationsRoom";
import { MyRequests, type MyRequest } from "./portal/MyRequests";
import { InsidePlan } from "./portal/InsidePlan";
import { InsideGuide } from "./portal/InsideGuide";
import { planIsFinal, planProgress, planStatusClientLabel, planStatusTone } from "@/lib/planProgress";

type Profile = {
  full_name: string; phone: string; field: string; goals: string[]; countries: string[]; languages: string[];
  education: string; experience: string; available: string; about: string; consent_at: string | null; avatar_url: string;
  gender: string;
};

type DocItem = { id: string; kind: string; name: string; addedAt: string; url?: string };
type RefItem = { id: string; name: string; email: string; job: string; phone: string; whatsapp: boolean };
type ExtraProfile = {
  skills: string[]; whatsapp: string; contactMethod: string; bestTime: string;
  emergencyName: string; emergencyPhone: string; idNumber: string; nationality: string;
  dateOfBirth: string; currentJob: string; currentEmployer: string; noticePeriod: string;
  willingToRelocate: boolean; shiftPref: string; salaryExpect: string;
  linkedin: string; portfolio: string; bio: string; city: string; prefLang: string;
};
type EduRecord = { id: string; institution: string; degree: string; field: string; yearFrom: string; yearTo: string; grade: string };
type WorkRecord = { id: string; employer: string; title: string; from: string; to: string; description: string; current: boolean };
type TravelInfo = { passportNumber: string; passportCountry: string; passportExpiry: string; visaHistory: string; travelExperience: string; countriesVisited: string; hasPassport: boolean };
type HealthInfo = { vaccinations: string; medicalConditions: string; allergies: string; bloodGroup: string; insurance: string; disability: string };
type FamilyInfo = { maritalStatus: string; children: string; dependents: string; guarantorName: string; guarantorPhone: string; guarantorEmail: string; guarantorRelation: string; sponsor: string };
type VerifyInfo = { idVerified: boolean; photoVerified: boolean; refsVerified: boolean; backgroundConsent: boolean; termsAccepted: boolean; dataConsent: boolean; interviewReady: boolean };
type AvailInfo = { startDate: string; flexible: boolean; timezone: string; interviewSlots: string; preferredDays: string; preferredTime: string };
const EMPTY_EXTRA: ExtraProfile = {
  skills: [], whatsapp: "", contactMethod: "", bestTime: "", emergencyName: "", emergencyPhone: "",
  idNumber: "", nationality: "", dateOfBirth: "", currentJob: "", currentEmployer: "",
  noticePeriod: "", willingToRelocate: false, shiftPref: "", salaryExpect: "",
  linkedin: "", portfolio: "", bio: "", city: "", prefLang: "",
};
const EMPTY_TRAVEL: TravelInfo = { passportNumber: "", passportCountry: "", passportExpiry: "", visaHistory: "", travelExperience: "", countriesVisited: "", hasPassport: false };
const EMPTY_HEALTH: HealthInfo = { vaccinations: "", medicalConditions: "", allergies: "", bloodGroup: "", insurance: "", disability: "" };
const EMPTY_FAMILY: FamilyInfo = { maritalStatus: "", children: "", dependents: "", guarantorName: "", guarantorPhone: "", guarantorEmail: "", guarantorRelation: "", sponsor: "" };
const EMPTY_VERIFY: VerifyInfo = { idVerified: false, photoVerified: false, refsVerified: false, backgroundConsent: false, termsAccepted: false, dataConsent: false, interviewReady: false };
const EMPTY_AVAIL: AvailInfo = { startDate: "", flexible: false, timezone: "", interviewSlots: "", preferredDays: "", preferredTime: "" };
const EMPTY: Profile = { full_name: "", phone: "", field: "", goals: [], countries: [], languages: [], education: "", experience: "", available: "", about: "", consent_at: null, avatar_url: "", gender: "" };
const PURPOSE: Record<string, string> = { "job-rw": "Job in Rwanda", study: "Study", work: "Work", visit: "Visit", travel: "Travel", live: "Live", flight: "Flight", contact: "General question", plan: "Journey plan", review: "Review", "safety-report": "Safety report" };
const when = (iso: string) => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
const VIEWS = [
  { id: "overview", label: "Overview", icon: "home" },
  { id: "profile", label: "My profile", icon: "users" },
  { id: "abroad", label: "Abroad", icon: "plane" },
  { id: "jobs", label: "Jobs & gigs", icon: "work" },
  { id: "applications", label: "My applications", icon: "doc" },
  { id: "requests", label: "My requests", icon: "clock" },
  { id: "explore", label: "Explore", icon: "globe" },
  { id: "saved", label: "Saved", icon: "heart" },
  { id: "messages", label: "Messages", icon: "chat" },
] as const;
type View = (typeof VIEWS)[number]["id"] | "privacy";

// Application progress, for the dashboard.

// Application progress: path-aware stages. Rejected stops at "Not selected"; withdrawn stops at "Withdrawn".
const appProgress = (s: string): { steps: string[]; current: number } => {
  if (s === "withdrawn") return { steps: ["Submitted", "Withdrawn"], current: 1 };
  if (s === "rejected") return { steps: ["Submitted", "In review", "Not selected"], current: 2 };
  if (s === "not_served") return { steps: ["Submitted", "In review", "Offered", "Not served"], current: 3 };
  const cur = s === "submitted" ? 0 : s === "contacted" || s === "in_progress" ? 1 : s === "offer" ? 2 : s === "served" ? 3 : 0;
  return { steps: ["Submitted", "In review", "Offered", "Served"], current: cur };
};
const APP_STEP_TEXT: Record<string, string> = { submitted: "Submitted", contacted: "In review", in_progress: "In review", offer: "Offered", served: "Served", rejected: "Not selected", not_served: "Not served", withdrawn: "Withdrawn" };
const APP_STEP_TONE: Record<string, string> = { submitted: "idle", contacted: "work", in_progress: "work", offer: "good", served: "good", rejected: "need", withdrawn: "idle" };
const APP_PCT: Record<AppStatus, number> = { submitted: 25, contacted: 50, in_progress: 65, offer: 85, served: 100, rejected: 100, not_served: 100, withdrawn: 0 };
const APP_TONE: Record<AppStatus, string> = { submitted: "idle", contacted: "work", in_progress: "work", offer: "good", served: "good", rejected: "need", not_served: "need", withdrawn: "idle" };
const APP_LOOK: Record<AppKind, { icon: string; color: string }> = {
  "job-rw": { icon: "work", color: "blue" }, "job-abroad": { icon: "plane", color: "teal" },
  "study-abroad": { icon: "doc", color: "violet" }, "live-abroad": { icon: "globe", color: "gold" },
};
// Who this portal is for: anyone looking for a job in Rwanda, or to study, live or work abroad or in Rwanda.
const GOALS = [
  { id: "job-rw", label: "A job in Rwanda", where: "Rwanda" }, { id: "work-rw", label: "Work in Rwanda", where: "Rwanda" },
  { id: "study-rw", label: "Study in Rwanda", where: "Rwanda" }, { id: "live-rw", label: "Live in Rwanda", where: "Rwanda" },
  { id: "work-abroad", label: "Work abroad", where: "Abroad" }, { id: "study-abroad", label: "Study abroad", where: "Abroad" },
  { id: "live-abroad", label: "Live abroad", where: "Abroad" },
];
const LANGS = ["English", "French", "Kinyarwanda", "Swahili", "German", "Arabic"];
const EDU = ["Secondary school", "Diploma (A1)", "Bachelor's degree", "Master's degree", "Doctorate"];
const EXP = ["No experience yet", "Less than 1 year", "1–3 years", "3–5 years", "More than 5 years"];
const LANGFTS = ["fluent", "intermediate", "beginner", "conversational"];

// The last profile this device saw. It paints the account at once on the next visit,
// then the copy from Supabase takes its place. Only the signed-in person's own row is kept.
const PROFILE_CACHE = "kimo-profile-cache";
function cachedProfile(uid: string): Profile | null {
  try { const v = JSON.parse(localStorage.getItem(PROFILE_CACHE) || "null"); return v && v.id === uid && v.p ? (v.p as Profile) : null; } catch { return null; }
}
function keepProfile(uid: string, p: Profile) {
  try { localStorage.setItem(PROFILE_CACHE, JSON.stringify({ id: uid, p })); } catch {}
}

// Extra profile data kept in jobseeker_profiles.details, so it follows the person to every device.
type ProfileDetails = {
  docs: DocItem[]; refs: RefItem[]; extra: ExtraProfile; edu: EduRecord[]; work: WorkRecord[];
  travel: TravelInfo; health: HealthInfo; family: FamilyInfo; verify: VerifyInfo; avail: AvailInfo;
};
const EMPTY_DETAILS: ProfileDetails = {
  docs: [], refs: [], extra: EMPTY_EXTRA, edu: [], work: [], travel: EMPTY_TRAVEL,
  health: EMPTY_HEALTH, family: EMPTY_FAMILY, verify: EMPTY_VERIFY, avail: EMPTY_AVAIL,
};
// Older copies kept in this browser only. They are a fallback until the account row has its own details.
function localDetails(uid: string): ProfileDetails {
  try {
    const list = <T,>(key: string, fallback: T[]): T[] => { const v = JSON.parse(localStorage.getItem(key) || "null"); return Array.isArray(v) ? (v as T[]) : fallback; };
    const obj = <T,>(key: string, base: T, fallback: T): T => { const v = JSON.parse(localStorage.getItem(key) || "null"); return v && typeof v === "object" && !Array.isArray(v) ? ({ ...base, ...(v as Record<string, unknown>) } as T) : fallback; };
    return {
      docs: list<DocItem>(`kimo-profile-docs-${uid}`, EMPTY_DETAILS.docs),
      refs: list<RefItem>(`kimo-profile-refs-${uid}`, EMPTY_DETAILS.refs),
      extra: obj<ExtraProfile>(`kimo-profile-extra-${uid}`, EMPTY_EXTRA, EMPTY_DETAILS.extra),
      edu: list<EduRecord>(`kimo-profile-edu-${uid}`, EMPTY_DETAILS.edu),
      work: list<WorkRecord>(`kimo-profile-work-${uid}`, EMPTY_DETAILS.work),
      travel: obj<TravelInfo>(`kimo-profile-travel-${uid}`, EMPTY_TRAVEL, EMPTY_DETAILS.travel),
      health: obj<HealthInfo>(`kimo-profile-health-${uid}`, EMPTY_HEALTH, EMPTY_DETAILS.health),
      family: obj<FamilyInfo>(`kimo-profile-family-${uid}`, EMPTY_FAMILY, EMPTY_DETAILS.family),
      verify: obj<VerifyInfo>(`kimo-profile-verify-${uid}`, EMPTY_VERIFY, EMPTY_DETAILS.verify),
      avail: obj<AvailInfo>(`kimo-profile-avail-${uid}`, EMPTY_AVAIL, EMPTY_DETAILS.avail),
    };
  } catch { return EMPTY_DETAILS; }
}
// Read the account row's details; any part missing falls back to this browser's old copy.
function detailsFromRow(details: unknown, fallback: ProfileDetails): ProfileDetails {
  const d = details && typeof details === "object" && !Array.isArray(details) ? (details as Record<string, unknown>) : {};
  const list = <T,>(v: unknown, fb: T[]): T[] => Array.isArray(v) ? (v as T[]) : fb;
  const obj = <T,>(v: unknown, base: T, fb: T): T => v && typeof v === "object" && !Array.isArray(v) ? ({ ...base, ...(v as Record<string, unknown>) } as T) : fb;
  return {
    docs: list<DocItem>(d.docs, fallback.docs),
    refs: list<RefItem>(d.refs, fallback.refs),
    extra: obj<ExtraProfile>(d.extra, EMPTY_EXTRA, fallback.extra),
    edu: list<EduRecord>(d.edu, fallback.edu),
    work: list<WorkRecord>(d.work, fallback.work),
    travel: obj<TravelInfo>(d.travel, EMPTY_TRAVEL, fallback.travel),
    health: obj<HealthInfo>(d.health, EMPTY_HEALTH, fallback.health),
    family: obj<FamilyInfo>(d.family, EMPTY_FAMILY, fallback.family),
    verify: obj<VerifyInfo>(d.verify, EMPTY_VERIFY, fallback.verify),
    avail: obj<AvailInfo>(d.avail, EMPTY_AVAIL, fallback.avail),
  };
}

const parts = (p: Profile, photo = "", docs: DocItem[] = [], refs: RefItem[] = [], extra: ExtraProfile = EMPTY_EXTRA,
  edu: EduRecord[] = [], work: WorkRecord[] = [], travel: TravelInfo = EMPTY_TRAVEL,
  health: HealthInfo = EMPTY_HEALTH, family: FamilyInfo = EMPTY_FAMILY,
  verify: VerifyInfo = EMPTY_VERIFY, avail: AvailInfo = EMPTY_AVAIL) => [
  { k: "Name", ok: !!p.full_name }, { k: "My goals", ok: p.goals.length > 0 }, { k: "Phone", ok: !!p.phone }, { k: "Work or studies", ok: !!p.field },
  { k: "Countries", ok: p.countries.length > 0 }, { k: "Languages", ok: p.languages.length > 0 },
  { k: "Education", ok: !!p.education }, { k: "Experience", ok: !!p.experience }, { k: "Available from", ok: !!p.available }, { k: "Profile photo", ok: !!(p.avatar_url || photo) },
  { k: "CV", ok: docs.some((d) => d.kind === "CV") },
  { k: "Certificate", ok: docs.some((d) => d.kind === "Certificate") },
  { k: "Diploma", ok: docs.some((d) => d.kind === "Diploma") },
  { k: "References (2+ required)", ok: refs.length >= 2 },
  { k: "WhatsApp number", ok: !!extra.whatsapp },
  { k: "Emergency contact", ok: !!extra.emergencyName && !!extra.emergencyPhone },
  { k: "ID or passport number", ok: !!extra.idNumber },
  { k: "Date of birth", ok: !!extra.dateOfBirth },
  { k: "Nationality", ok: !!extra.nationality },
  { k: "Current job", ok: !!extra.currentJob },
  { k: "Skills", ok: extra.skills.length > 0 },
  { k: "Preferred contact method", ok: !!extra.contactMethod },
  { k: "Willing to relocate", ok: extra.willingToRelocate !== undefined },
  { k: "LinkedIn or portfolio", ok: !!extra.linkedin || !!extra.portfolio },
  { k: "City or district", ok: !!extra.city },
  { k: "Preferred language", ok: !!extra.prefLang },
  { k: "Shift preference", ok: !!extra.shiftPref },
  { k: "Salary expectation", ok: !!extra.salaryExpect },
  { k: "Notice period", ok: !!extra.noticePeriod },
  { k: "About me", ok: !!p.about },
  { k: "Consent given", ok: !!p.consent_at },
  { k: "Education history (1+ record)", ok: edu.length > 0 },
  { k: "Work experience (1+ record)", ok: work.length > 0 },
  { k: "Passport details", ok: !!travel.passportNumber || travel.hasPassport === false },
  { k: "Visa history", ok: !!travel.visaHistory },
  { k: "Travel experience", ok: !!travel.travelExperience },
  { k: "Vaccinations", ok: !!health.vaccinations },
  { k: "Medical conditions", ok: !!health.medicalConditions.trim() },
  { k: "Health insurance", ok: !!health.insurance },
  { k: "Marital status", ok: !!family.maritalStatus },
  { k: "Dependents", ok: !!family.dependents },
  { k: "Guarantor", ok: !!family.guarantorName && !!family.guarantorPhone },
  { k: "Sponsor", ok: !!family.sponsor },
  { k: "ID verified", ok: verify.idVerified },
  { k: "Photo verified", ok: verify.photoVerified },
  { k: "References verified", ok: verify.refsVerified },
  { k: "Background check consent", ok: verify.backgroundConsent },
  { k: "Terms accepted", ok: verify.termsAccepted },
  { k: "Data consent", ok: verify.dataConsent },
  { k: "Interview ready", ok: verify.interviewReady },
  { k: "Start date", ok: !!avail.startDate },
  { k: "Interview slots", ok: !!avail.interviewSlots },
  { k: "Timezone", ok: !!avail.timezone },
  { k: "Preferred interview days", ok: !!avail.preferredDays },
];

/** One application line in the dashboard look. */
function AppRow({ app, label }: { app: Application; label: string }) {
  const look = APP_LOOK[app.kind] ?? { icon: "work", color: "blue" };
  const tone = APP_STEP_TONE[app.status] ?? "idle";
  const prog = appProgress(app.status);
  const stepLabel = APP_STEP_TEXT[app.status] ?? app.status;
  return (
    <div className="al-row">
      <span className={`al-ric al-ric-${look.color}`}><Icon name={look.icon} size={18} /></span>
      <div className="al-rmid">
        <strong>{app.title}</strong>
        <span>{[app.employer, app.city].filter(Boolean).join(" · ") || "KIMO"}</span>
        <div className="al-appprog" style={{ gridTemplateColumns: `repeat(${prog.steps.length}, 1fr)` }}>
          {prog.steps.map((s, n) => (
            <span key={s} data-on={n <= prog.current || undefined} data-now={n === prog.current || undefined} data-terminal={n === prog.steps.length - 1 && (app.status === "rejected" || app.status === "withdrawn" || app.status === "not_served") || undefined}><i /><T>{s}</T></span>
          ))}
        </div>
      </div>
      <span className={`al-pill al-pill-${tone}`}>{stepLabel}</span>
    </div>
  );
}

/** One request line with its five-step progress track and final result. */
function ReqBlock({ r }: { r: MyRequest }) {
  const prog = planProgress(r);
  return (
    <div className="al-req">
      <div className="al-reqhead">
        <strong>{r.ref ?? `#${r.id}`} · <T>{PURPOSE[r.purpose ?? r.kind] ?? r.kind}</T>{r.destination ? <> · {r.destination}</> : null}</strong>
        <span className={`al-pill al-pill-${planStatusTone(r.status)}`}><T>{planStatusClientLabel(r.status)}</T></span>
      </div>
      <div className="al-reqtrack">
        {prog.steps.map((s, n) => (
          <span key={s.key} data-on={s.done || undefined} data-now={s.now || undefined} data-result={n === prog.steps.length - 1 ? prog.final ?? undefined : undefined}><i /><T>{s.label}</T></span>
        ))}
      </div>
      {(prog.final === "served" || prog.final === "not-served") && (
        <p className="al-reqresult" data-result={prog.final}><T>{prog.final === "served" ? "Result: Served" : "Result: Not served"}</T></p>
      )}
      {r.reply && <p className="al-reqmsg">{r.reply}</p>}
    </div>
  );
}

export function JobseekerPortal() {
  const tx = useT();
  const lang = useLang();
  const pathname = usePathname();
  const router = useLocaleRouter();
  const user = useAccount();
  const { items: saved, toggle: toggleSaved } = useSaved();
  const { jobs: rwJobs } = useJobs("rwanda");
  const { jobs: abroadJobs } = useJobs("abroad");
  const apps = useApplications();
  const [mine, setMine] = useState<MyRequest[]>([]);
  type Notif = { id: string; kind: string; title: string; body: string | null; ref: string | null; read: boolean; created_at: string };
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const loadNotifs = useCallback(async () => {
    if (!user) return;
    const { data } = await supa().from("notifications").select("id, kind, title, body, ref, read, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50);
    if (data) setNotifs(data as Notif[]);
  }, [user]);
  const markNotifRead = async (id: string) => {
    await supa().from("notifications").update({ read: true }).eq("id", id);
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };
  const [view, setView] = useState<View>("overview");
  useEffect(() => { if (user && (view === "overview" || view === "messages" || view === "applications")) void loadNotifs(); }, [user, view, loadNotifs]);
  const [planFor, setPlanFor] = useState<string | null>(null);
  const [planDest, setPlanDest] = useState("");
  const [guideTab, setGuideTab] = useState<string | null>(null);
  const [p, setP] = useState<Profile>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [recover, setRecover] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [ptab, setPtab] = useState(0);
  const tabsRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const [photo, setPhoto] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState("");
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [docTarget, setDocTarget] = useState<string | null>(null);
  const [docBusy, setDocBusy] = useState(false);
  const [docMsg, setDocMsg] = useState("");
  const [refs, setRefs] = useState<RefItem[]>([]);
  const [extra, setExtra] = useState<ExtraProfile>(EMPTY_EXTRA);
  const [eduRecords, setEduRecords] = useState<EduRecord[]>([]);
  const [workRecords, setWorkRecords] = useState<WorkRecord[]>([]);
  const [travel, setTravel] = useState<TravelInfo>(EMPTY_TRAVEL);
  const [health, setHealth] = useState<HealthInfo>(EMPTY_HEALTH);
  const [family, setFamily] = useState<FamilyInfo>(EMPTY_FAMILY);
  const [verify, setVerify] = useState<VerifyInfo>(EMPTY_VERIFY);
  const [avail, setAvail] = useState<AvailInfo>(EMPTY_AVAIL);
  const [newDocKind, setNewDocKind] = useState("CV");
  const [newEdu, setNewEdu] = useState<EduRecord>({ id: "", institution: "", degree: "", field: "", yearFrom: "", yearTo: "", grade: "" });
  const [newWork, setNewWork] = useState<WorkRecord>({ id: "", employer: "", title: "", from: "", to: "", description: "", current: false });
  const [showAddEdu, setShowAddEdu] = useState(false);
  const [showAddWork, setShowAddWork] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [newRef, setNewRef] = useState<RefItem>({ id: "", name: "", email: "", job: "", phone: "", whatsapp: false });
  const [showAddRef, setShowAddRef] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuView, setMenuView] = useState<"main" | "privacy">("main");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [isPhone, setIsPhone] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);
  // Load the saved profile once per signed-in user. A token refresh gives a new user object with the same id;
  // without this guard the loader would re-run and overwrite unsaved documents and extra fields from local storage.
  const profileUserRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const planCardRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

  // Phone = the app look (below 900px). Computer = the dashboard look.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const set = () => setIsPhone(mq.matches);
    set();
    mq.addEventListener("change", set);
    window.addEventListener("resize", set);
    window.addEventListener("orientationchange", set);
    return () => { mq.removeEventListener("change", set); window.removeEventListener("resize", set); window.removeEventListener("orientationchange", set); };
  }, []);

  // Every room opens at its first line, so the top of the room is never cut.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = 0;
    el.querySelectorAll<HTMLElement>(".pt-rooms, .pt-pane, .an-v5-pane").forEach((r) => { r.scrollTop = 0; });
  }, [view]);

  useEffect(() => {
    if (!planFor) return;
    const el = planCardRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { opacity: 0.75, y: 12, scale: 0.99 }, { opacity: 1, y: 0, scale: 1, duration: 0.24, ease: "power3.out", clearProps: "opacity,transform" });
    }, el);
    return () => ctx.revert();
  }, [planFor, planDest]);

  useEffect(() => {
    if (user === null) router.push("/join");
  }, [user, router]);

  // Staff (a row in public.staff) go to the staff workspace, also when they open this link directly.
  useEffect(() => {
    if (!user) { setIsStaff(false); return; }
    let alive = true;
    supa().rpc("is_staff").then(({ data }) => {
      if (!alive) return;
      setIsStaff(!!data);
      if (data) router.push("/portal/staff");
    });
    return () => { alive = false; };
  }, [user, router]);

  useEffect(() => {
    const { data } = supa().auth.onAuthStateChange((e) => { if (e === "PASSWORD_RECOVERY") setRecover(true); });
    if (new URLSearchParams(location.search).get("reset")) setRecover(true);
    const syncHash = () => {
      const h = location.hash.slice(1) as View;
      if (VIEWS.some((v) => v.id === h) || h === "privacy") setView(h);
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => { data.subscription.unsubscribe(); window.removeEventListener("hashchange", syncHash); };
  }, []);

  useEffect(() => {
    if (!user) return;
    if (profileUserRef.current === user.id) return;
    profileUserRef.current = user.id;
    const meta = user.user_metadata ?? {};
    // A profile this device already knows shows at once, with no wait for the network.
    const kept = cachedProfile(user.id);
    if (kept) { setP(kept); setLoaded(true); }
    const uid = user.id;
    supa().from("jobseeker_profiles").select("*").eq("user_id", uid).maybeSingle().then(({ data }) => {
      setP(data ? { ...EMPTY, ...Object.fromEntries(Object.entries(data).filter(([k]) => k !== "details").map(([k, v]) => [k, v ?? (Array.isArray((EMPTY as Record<string, unknown>)[k]) ? [] : "")])) } as Profile
        : { ...EMPTY, full_name: String(meta.full_name ?? meta.name ?? ""), phone: String(meta.phone ?? ""), consent_at: (meta.consent_at as string) ?? null });
      setLoaded(true);
      // Documents, references and the extra profile fields come from the account row (details), so they follow
      // the person to every device. Old browser-only data is a fallback and is copied into the account once.
      const old = localDetails(uid);
      const all = detailsFromRow(data?.details, old);
      setDocs(all.docs); setRefs(all.refs); setExtra(all.extra); setEduRecords(all.edu); setWorkRecords(all.work);
      setTravel(all.travel); setHealth(all.health); setFamily(all.family); setVerify(all.verify); setAvail(all.avail);
      const rowDetails = data?.details;
      const hasRowDetails = !!rowDetails && typeof rowDetails === "object" && Object.keys(rowDetails as object).length > 0;
      if (data && !hasRowDetails && JSON.stringify(old) !== JSON.stringify(EMPTY_DETAILS)) {
        void supa().from("jobseeker_profiles").update({ details: all }).eq("user_id", uid).then(() => {});
      }
    });
  }, [user]);

  // Requests sent from this account: progress steps and KIMO's replies.
  const loadMine = useCallback(async () => {
    if (!user) return;
    const { data } = await supa().from("enquiries")
      .select("id, ref, kind, purpose, destination, travel_month, message, status, reply, replied_at, replied_by, created_at, source, contacted_at, in_progress_at, offer_at, served_at, not_served_at, closed_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(200);
    if (data) setMine(data as MyRequest[]);
  }, [user]);
  useEffect(() => { if (user && (view === "overview" || view === "requests" || view === "messages")) void loadMine(); }, [user, view, loadMine]);
  // Back in this tab or window: refresh requests, replies and notifications without a reload.
  useEffect(() => {
    if (!user) return;
    const refresh = () => {
      if (document.visibilityState === "hidden") return;
      if (view === "overview" || view === "requests" || view === "messages") void loadMine();
      if (view === "overview" || view === "messages" || view === "applications") void loadNotifs();
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [user, view, loadMine, loadNotifs]);
  const replies = mine.filter((r) => r.reply);

  // Keep the fast copy in step with every change the person makes.
  useEffect(() => {
    if (!user || !loaded) return;
    const t = window.setTimeout(() => keepProfile(user.id, p), 300);
    return () => window.clearTimeout(t);
  }, [user, loaded, p]);

  const go = (v: View) => { setView(v); setPlanFor(null); setMenuOpen(false); setMenuView("main"); setConfirmDelete(false); haptic("tick"); history.replaceState(null, "", `#${v}`); };
  const goExplore = (tab?: string) => { setGuideTab(tab ?? "world"); setPlanFor(null); setView("explore"); haptic("tick"); history.replaceState(null, "", "#explore"); };
  const openPlan = (forWhat = "work", destination = "") => { setPlanFor(forWhat); setPlanDest(destination); haptic("tick"); };
  const toggleMenu = () => { setMenuOpen((o) => !o); setMenuView("main"); setConfirmDelete(false); haptic("tick"); };

  // Cadre the face in the middle and shrink the file, so the photo stays light and sharp.
  // Upload a chosen file to Supabase Storage and return its public link.
  const uploadFile = async (file: File): Promise<string | null> => {
    if (!user) return null;
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `profile-docs/${user.id}/${Date.now()}-${safe}`;
      const { error: upErr } = await supa().storage.from("application-files").upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (upErr) return null;
      const { data } = supa().storage.from("application-files").getPublicUrl(path);
      return data?.publicUrl ?? null;
    } catch {
      return null;
    }
  };

  // Upload the document chosen for one row, using the shared hidden file input.
  const readDoc = async (e: ChangeEvent<HTMLInputElement>) => {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    target.value = "";
    if (!file || !docTarget) return;
    const id = docTarget;
    setDocMsg("");
    setDocBusy(true);
    const url = await uploadFile(file);
    setDocBusy(false);
    setDocTarget(null);
    if (url) {
      setDocs((prev) => prev.map((d) => d.id === id ? { ...d, url, name: d.name || file.name } : d));
      haptic("success");
    } else {
      setDocMsg(tx("Could not upload the document. Check the file type and your connection, then try again."));
      haptic("error");
    }
  };

  const readPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setPhotoMsg(tx("Please choose a JPG, PNG or WebP photo.")); haptic("error"); return; }
    setPhotoBusy(true); setPhotoMsg("");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height), size = 512;
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) { setPhotoBusy(false); return; }
      ctx.drawImage(img, (img.width - side) / 2, Math.max(0, (img.height - side) * 0.18), side, side, 0, 0, size, size);
      canvas.toBlob(async (blob) => {
        if (!blob) { setPhotoBusy(false); setPhotoMsg(tx("This photo could not be read.")); return; }
        const path = `${user.id}/avatar.webp`;
        const { error } = await supa().storage.from("avatars").upload(path, blob, { contentType: "image/webp", upsert: true, cacheControl: "3600" });
        if (error) { setPhotoBusy(false); setPhotoMsg(tx("Could not upload. Check your connection and try again.")); haptic("error"); return; }
        const { data } = supa().storage.from("avatars").getPublicUrl(path);
        const next = data.publicUrl;
        const { error: saveError } = await supa().from("jobseeker_profiles").upsert({ user_id: user.id, avatar_url: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
        if (saveError) { setPhotoBusy(false); setPhotoMsg(tx("The photo is uploaded. Save your profile to keep it.")); }
        setP((prev) => ({ ...prev, avatar_url: next }));
        setPhoto(next);
        setPhotoBusy(false);
        setPhotoMsg(tx("Photo saved"));
        haptic("success");
        setTimeout(() => setPhotoMsg(""), 2200);
      }, "image/webp", 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); setPhotoBusy(false); setPhotoMsg(tx("This photo could not be read.")); haptic("error"); };
    img.src = url;
  };
  const removePhoto = async () => {
    if (!user) return;
    setPhotoBusy(true); setPhotoMsg("");
    const { error } = await supa().storage.from("avatars").remove([`${user.id}/avatar.webp`]);
    if (error) { setPhotoBusy(false); setPhotoMsg(tx("Could not remove the photo. Try again.")); haptic("error"); return; }
    await supa().from("jobseeker_profiles").upsert({ user_id: user.id, avatar_url: null, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    setP((prev) => ({ ...prev, avatar_url: "" }));
    setPhoto(""); setPhotoBusy(false); setPhotoMsg(tx("Photo removed")); haptic("tick");
    setTimeout(() => setPhotoMsg(""), 2200);
  };
  const list = parts(p, photo, docs, refs, extra, eduRecords, workRecords, travel, health, family, verify, avail);
  const pct = Math.round((list.filter((x) => x.ok).length / list.length) * 100);
  const chosen = useMemo(() => p.countries.map((c) => destinations.find((d) => d.code === c)).filter(Boolean) as typeof destinations, [p.countries]);
  const steps = [
    { k: "Create your account", ok: true },
    { k: "Complete your profile", ok: pct >= 75 },
    { k: "Say what you want: Rwanda or abroad", ok: p.goals.length > 0 },
    { k: "Choose up to 5 countries", ok: chosen.length > 0 || (p.goals.length > 0 && p.goals.every((g) => g.endsWith("-rw"))) },
    { k: "Send your plan for a written price", ok: mine.length > 0 },
  ];
  const stepsDone = steps.filter((s) => s.ok).length;
  const next = steps.find((s) => !s.ok);
  const first = (p.full_name || user?.email || "").split(/[\s@]/)[0];
  const initials = (p.full_name || user?.email || "?").split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase();
  const savedPhoto = photo || p.avatar_url;

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    const consent = p.consent_at ?? (f.get("consent") === "on" ? new Date().toISOString() : null);
    if (!consent) { setMsg(tx("Please accept the privacy notice to save your profile.")); haptic("error"); return; }
    const genderChoice = String(f.get("gender") || "").trim();
    const row = {
      user_id: user.id, consent_at: consent, updated_at: new Date().toISOString(),
      full_name: String(f.get("full_name") || "").trim().slice(0, 120), phone: String(f.get("phone") || "").trim().slice(0, 40),
      field: String(f.get("field") || "").trim().slice(0, 80), education: String(f.get("education") || ""), experience: String(f.get("experience") || ""),
      available: String(f.get("available") || ""), gender: genderChoice || null, about: String(f.get("about") || "").trim().slice(0, 1200),
      goals: p.goals.slice(0, 6), countries: p.countries.slice(0, 5), languages: p.languages.slice(0, 8), avatar_url: p.avatar_url || null,
    };
    // Read extra fields from the form.
    const extraFromForm: ExtraProfile = {
      skills: String(f.get("extra-skills") || "").split(",").map((s) => s.trim()).filter(Boolean),
      whatsapp: String(f.get("extra-whatsapp") || "").trim().slice(0, 40),
      contactMethod: f.getAll("extra-contact-method").map((v) => String(v).trim()).filter(Boolean).join(", "),
      bestTime: String(f.get("extra-best-time") || "").trim().slice(0, 60),
      emergencyName: String(f.get("extra-emergency-name") || "").trim().slice(0, 120),
      emergencyPhone: String(f.get("extra-emergency-phone") || "").trim().slice(0, 40),
      idNumber: String(f.get("extra-id-number") || "").trim().slice(0, 60),
      nationality: String(f.get("extra-nationality") || "").trim().slice(0, 60),
      dateOfBirth: String(f.get("extra-date-of-birth") || ""),
      currentJob: String(f.get("extra-current-job") || "").trim().slice(0, 120),
      currentEmployer: String(f.get("extra-current-employer") || "").trim().slice(0, 120),
      noticePeriod: String(f.get("extra-notice-period") || "").trim().slice(0, 60),
      willingToRelocate: f.get("extra-willing-to-relocate") === "on",
      shiftPref: f.getAll("extra-shift").map((v) => String(v).trim()).filter(Boolean).join(", "),
      salaryExpect: String(f.get("extra-salary") || "").trim().slice(0, 60),
      linkedin: String(f.get("extra-linkedin") || "").trim().slice(0, 200),
      portfolio: String(f.get("extra-portfolio") || "").trim().slice(0, 200),
      bio: extra.bio,
      city: String(f.get("extra-city") || "").trim().slice(0, 80),
      prefLang: String(f.get("extra-pref-lang") || "").trim().slice(0, 30),
    };
    // Build the extra fields object for the account row (details) and the local copy.
    const extraSave: ExtraProfile = extraFromForm;
    const docsToSave = docs.map((d) => ({ id: d.id, kind: d.kind, name: d.name, addedAt: d.addedAt, url: d.url }));
    const refsToSave = refs.map((r) => ({ id: r.id, name: r.name, email: r.email, job: r.job, phone: r.phone, whatsapp: r.whatsapp }));
    const detailsToSave: ProfileDetails = { docs: docsToSave, refs: refsToSave, extra: extraSave, edu: eduRecords, work: workRecords, travel, health, family, verify, avail };
    setBusy(true);
    const { error } = await supa().from("jobseeker_profiles").upsert({ ...row, details: detailsToSave });
    setBusy(false);
    if (error) { setMsg(tx("Could not save. Check your connection and try again.")); haptic("error"); return; }
    // Keep a copy in this browser as a fast fallback. The account row is the source of truth.
    try { localStorage.setItem(`kimo-profile-docs-${user.id}`, JSON.stringify(docsToSave)); } catch {}
    try { localStorage.setItem(`kimo-profile-refs-${user.id}`, JSON.stringify(refsToSave)); } catch {}
    try { localStorage.setItem(`kimo-profile-extra-${user.id}`, JSON.stringify(extraSave)); } catch {}
    try { localStorage.setItem(`kimo-profile-edu-${user.id}`, JSON.stringify(eduRecords)); } catch {}
    try { localStorage.setItem(`kimo-profile-work-${user.id}`, JSON.stringify(workRecords)); } catch {}
    try { localStorage.setItem(`kimo-profile-travel-${user.id}`, JSON.stringify(travel)); } catch {}
    try { localStorage.setItem(`kimo-profile-health-${user.id}`, JSON.stringify(health)); } catch {}
    try { localStorage.setItem(`kimo-profile-family-${user.id}`, JSON.stringify(family)); } catch {}
    try { localStorage.setItem(`kimo-profile-verify-${user.id}`, JSON.stringify(verify)); } catch {}
    try { localStorage.setItem(`kimo-profile-avail-${user.id}`, JSON.stringify(avail)); } catch {}
    setExtra(extraSave);
    setP({ ...p, ...row, gender: genderChoice, avatar_url: row.avatar_url ?? "" }); setMsg(tx("Saved")); haptic("success");
    setTimeout(() => setMsg(""), 2200);
  };

  const toggle = (key: "countries" | "languages" | "goals", v: string, max: number) => {
    const has = p[key].includes(v);
    if (!has && p[key].length >= max) { haptic("error"); return; }
    haptic("tick");
    setP({ ...p, [key]: has ? p[key].filter((x) => x !== v) : [...p[key], v] });
  };

  // The tap on the profile card opens its menu; taps outside close it, Escape closes it.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: PointerEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) { setMenuOpen(false); setMenuView("main"); setConfirmDelete(false); }
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenuOpen(false); setMenuView("main"); setConfirmDelete(false); } };
    document.addEventListener("pointerdown", close, true);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close, true); document.removeEventListener("keydown", esc); };
  }, [menuOpen]);

  // Apply inside the account: the job is saved with its status, so it shows in My applications.
  const applyJob = (job: Job, extra?: { coverLetter?: string }) => {
    const kind: AppKind = job.region === "rwanda" ? "job-rw" : "job-abroad";
    apps.add({ kind, ref: job.id, title: job.title, employer: job.employer, countryCode: job.country_code, city: job.city,
      salary: job.salary_label, deadline: job.deadline, url: job.apply_url || (job.apply_email ? `mailto:${job.apply_email}` : null), coverLetter: extra?.coverLetter ?? null });
    haptic("success");
  };
  const signOut = async () => { haptic("tap"); await supa().auth.signOut(); router.push("/join"); };
  const download = () => {
    const blob = new Blob([JSON.stringify({ account: { email: user?.email, created_at: user?.created_at }, profile: p }, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kimo-my-data.json"; a.click(); URL.revokeObjectURL(a.href);
  };
  const del = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (new FormData(e.currentTarget).get("confirm") !== "DELETE") { setMsg(tx("Type DELETE to confirm.")); haptic("error"); return; }
    const { error } = await supa().rpc("delete_my_account");
    if (error) { setMsg(tx("Could not delete. Please try again.")); return; }
    forget(); await supa().auth.signOut(); router.push("/");
  };
  const newPw = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const pw = String(new FormData(e.currentTarget).get("pw") || "");
    if (pw.length < 8) { setMsg(tx("Choose a password of 8 characters or more.")); haptic("error"); return; }
    const { error } = await supa().auth.updateUser({ password: pw });
    if (error) { setMsg(tx("Could not change the password. Please try again.")); return; }
    setRecover(false); setMsg(tx("Your new password is saved.")); haptic("success");
    history.replaceState(null, "", location.pathname);
  };

  if (!user || !loaded) {
    return <div className="pt-stage grid min-h-[100svh] place-items-center"><div className="pt-loader" aria-label={tx("Loading your account")} /></div>;
  }

  // Live figures for the dashboard and the app.
  const openCount = apps.items.filter((a) => ["submitted", "contacted", "in_progress", "offer"].includes(a.status)).length;
  const offerCount = apps.items.filter((a) => a.status === "offer").length;
  const waiting = mine.filter((r) => !planIsFinal(r.status) && !r.reply).length;
  const countriesSaved = saved.filter((x) => x.kind === "place").length;
  const tripsSaved = saved.filter((x) => x.kind === "tour").length;
  const hasNews = replies.length > 0 || notifs.some((n) => !n.read) || apps.items.some((a) => a.status !== "submitted" && a.status !== "withdrawn");
  const greet = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const dateLine = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(now);
  const needYou = (next && next.k.startsWith("Send") ? 1 : 0) + waiting + offerCount;

  // Real shortcuts for the "KIMO helpers" cards: every one opens a real screen or chat.
  const helpers: { id: string; icon: string; color: string; title: string; desc: string; act?: () => void; href?: string }[] = [
    { id: "plan", icon: "doc", color: "blue", title: "Send a plan", desc: "Tell KIMO what you want and get a written price.", act: () => openPlan("work") },
    { id: "req", icon: "clock", color: "teal", title: "Track my requests", desc: "See every step and KIMO's reply.", act: () => go("requests") },
    { id: "apps", icon: "work", color: "violet", title: "My applications", desc: "Follow every job you applied to.", act: () => go("applications") },
  ];
  if (company.whatsapp) helpers.push({ id: "wa", icon: "chat", color: "gold", title: "Talk to KIMO", desc: "Ask a question on WhatsApp.", href: `https://wa.me/${company.whatsapp}` });

  const menuDrop = menuOpen ? (
    <div className="pt-glass pt-menu" role="menu" aria-label={tx("Account menu")}>
      {menuView === "privacy" ? (
        <>
          <button type="button" role="menuitem" className="pt-menu-item" data-haptic onClick={() => { setMenuView("main"); haptic("tick"); }}><Icon name="arrow" size={18} className="rotate-180" /><span><T>{"Back"}</T></span></button>
          <p className="pt-menu-head"><Icon name="shield" size={18} /><T>{"Privacy"}</T></p>
          <p className="pt-menu-note"><T>{"Your data is yours. See it, take it, or delete it — Rwanda's data law (058/2021)."}</T></p>
          <button type="button" role="menuitem" className="pt-menu-item" data-haptic onClick={() => { download(); }}><Icon name="download" size={18} /><span><T>{"Download my data"}</T></span></button>
          <button type="button" role="menuitem" className="pt-menu-item" data-haptic onClick={() => { void signOut(); }}><Icon name="arrow" size={18} /><span><T>{"Sign out"}</T></span></button>
          {!confirmDelete ? (
            <button type="button" role="menuitem" className="pt-menu-item pt-menu-danger" data-haptic onClick={() => { setConfirmDelete(true); haptic("tick"); }}><Icon name="x" size={18} /><span><T>{"Delete my account"}</T></span></button>
          ) : (
            <form onSubmit={del} className="pt-menu-del">
              <p><T>{"This removes your account and profile for good. Type DELETE to confirm."}</T></p>
              <div className="flex flex-wrap gap-2"><input name="confirm" className="pt-in flex-1" autoComplete="off" aria-label={tx("Type DELETE to confirm")} /><button className="pt-btn pt-danger" type="submit"><T>{"Delete for good"}</T></button></div>
              {msg && <span role="status" className="pt-menu-note">{msg}</span>}
            </form>
          )}
        </>
      ) : (
        <>
          {isStaff && <Link role="menuitem" className="pt-menu-item" href="/portal/staff" onClick={() => setMenuOpen(false)}><Icon name="shield" size={18} /><span><T>{"Staff workspace"}</T></span><Icon name="chevron" size={16} className="pt-menu-go" /></Link>}
          <a role="menuitem" className="pt-menu-item" href={localePath(lang, "/")} onClick={() => { try { window.sessionStorage.setItem("kimo-in-account", "1"); } catch {} setMenuOpen(false); }}><Icon name="arrow" size={18} className="rotate-180" /><span><T>{"Website"}</T></span></a>
          <button type="button" role="menuitem" className="pt-menu-item" data-haptic onClick={() => { setMenuView("privacy"); haptic("tick"); }}><Icon name="shield" size={18} /><span><T>{"Privacy"}</T></span><Icon name="chevron" size={16} className="pt-menu-go" /></button>
          <div className="pt-menu-sep" aria-hidden />
          <p className="pt-menu-head pt-menu-head-sm"><T>{"Language"}</T></p>
          <div className="pt-menu-langs" role="group" aria-label={tx("Language")}>
            {locales.map((l) => (
              <a key={l} href={`${localePath(l, basePath(pathname || "/"))}${typeof window !== "undefined" ? window.location.hash : ""}`} hrefLang={l} lang={l} aria-current={l === lang ? "true" : undefined} role="menuitemradio" aria-checked={l === lang} data-haptic
                onClick={() => { try { localStorage.setItem("kimo-lang", l); sessionStorage.setItem("kimo-ripple", "1"); } catch {} }}
                className={`pt-menu-lang${l === lang ? " pt-menu-lang-on" : ""}`}>{l === "en" ? "EN" : l === "fr" ? "FR" : "KIN"}</a>
            ))}
          </div>
          <div className="pt-menu-sep" aria-hidden />
          <div className="pt-menu-row">
            <span className="pt-menu-label"><T>{"Look"}</T></span>
            <ThemeToggle />
          </div>
        </>
      )}
    </div>
  ) : null;

  // Profile form steps: one clear list for the stepper, the step header and the Next/Back buttons.
  const profileSteps: { title: string; icon: string; done: boolean }[] = [
    { title: "Basics", icon: "users", done: !!(p.full_name && p.phone) },
    { title: "Goals & countries", icon: "globe", done: p.goals.length > 0 && p.countries.length > 0 },
    { title: "Languages", icon: "chat", done: p.languages.length > 0 },
    { title: "Documents", icon: "doc", done: docs.length > 0 },
    { title: "References", icon: "users", done: refs.length >= 2 },
    { title: "Contact & identity", icon: "chat", done: !!(extra.city && extra.idNumber) },
    { title: "Skills & work", icon: "work", done: extra.skills.length > 0 },
    { title: "About", icon: "mail", done: !!p.about },
    { title: "Education & work", icon: "book", done: eduRecords.length > 0 || workRecords.length > 0 },
    { title: "Travel & passport", icon: "plane", done: !!(travel.hasPassport || travel.passportNumber) },
    { title: "Health & family", icon: "heart", done: !!(health.vaccinations || health.insurance) },
    { title: "Verification", icon: "shield", done: !!(verify.termsAccepted && verify.dataConsent) },
    { title: "Availability", icon: "clock", done: !!avail.startDate },
  ];
  const goStep = (n: number) => {
    const next = Math.max(0, Math.min(profileSteps.length - 1, n));
    if (next === ptab) return;
    setPtab(next);
    haptic("tick");
    window.setTimeout(() => {
      try {
        tabsRef.current?.querySelector<HTMLElement>(`[data-step="${next}"]`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        const pane = paneRef.current;
        if (pane) {
          const r = pane.getBoundingClientRect();
          if (r.top < 70 || r.bottom > window.innerHeight - 40) pane.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      } catch {}
    }, 30);
  };
  const onPaneTouchStart = (e: RTouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    touchRef.current = t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onPaneTouchEnd = (e: RTouchEvent<HTMLDivElement>) => {
    const s = touchRef.current;
    touchRef.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    goStep(ptab + (dx < 0 ? 1 : -1));
  };

  const room = (
    <>
      {recover && (
        <form onSubmit={newPw} className="pt-glass pt-card">
          <h2 className="pt-h"><T>{"Choose your new password"}</T></h2>
          <div className="flex flex-wrap gap-2"><input name="pw" type="password" autoComplete="new-password" minLength={8} className="pt-in flex-1" placeholder={tx("8 characters or more")} /><button className="pt-btn"><T>{"Save password"}</T></button></div>
        </form>
      )}

      {view === "profile" && (
        <form onSubmit={save} className="pf-card">
          <div className="pf-hero">
            <div className="pf-hero-glow" aria-hidden />
            <div className="pf-hero-main">
              <div className="pf-id">
                <button type="button" className="an-v5-photo-face pf-avatar" data-haptic onClick={() => { photoInput.current?.click(); }} aria-label={tx(savedPhoto ? "Change photo" : "Add photo")}>
                  {savedPhoto ? (/* eslint-disable-next-line @next/next/no-img-element -- the person's own profile photo */ <img src={savedPhoto} alt="" />) : <span className="an-v5-photo-initials">{initials}</span>}
                  <span className="an-v5-photo-cam" aria-hidden><Icon name="users" size={14} /></span>
                </button>
                <div className="min-w-0">
                  <p className="pf-eyebrow"><Icon name="spark" size={13} /> <T>{"My profile"}</T></p>
                  <h2 className="pf-name">{p.full_name || user.email}</h2>
                  <p className="pf-sub"><T>{"Filled once, used for every plan you send."}</T></p>
                  <div className="pf-photo-actions">
                    <button type="button" className="pf-chipbtn" disabled={photoBusy} onClick={() => { photoInput.current?.click(); }}><Icon name="users" size={14} /><T>{photoBusy ? "Uploading…" : savedPhoto ? "Change photo" : "Add photo"}</T></button>
                    {savedPhoto && <button type="button" className="pf-chipbtn pf-chipbtn-ghost" disabled={photoBusy} onClick={() => { void removePhoto(); }}><T>{"Remove"}</T></button>}
                  </div>
                  {photoMsg && <p role="status" className="pf-photo-msg">{photoMsg}</p>}
                  <p className="pf-note"><T>{"JPG, PNG or WebP. It shows on your profile."}</T></p>
                </div>
                <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={readPhoto} aria-label={tx("Choose a photo")} />
              </div>
              <div className="pf-score">
                <div className="pf-ring" style={{ background: `conic-gradient(#E4B55C ${pct * 3.6}deg, rgba(255,255,255,.16) 0deg)` }}>
                  <div className="pf-ring-in"><b>{pct}%</b><span><T>{"Profile completeness"}</T></span></div>
                </div>
                <p className="pf-ready" data-ok={pct >= 85 || undefined}>
                  <Icon name={pct >= 85 ? "check" : "spark"} size={14} />
                  <T>{pct >= 85 ? "Ready to apply for jobs" : "Reach 85% to apply for jobs"}</T>
                </p>
              </div>
            </div>
            <div className="pf-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={tx("Profile completeness")}><i style={{ width: `${pct}%` }} /></div>
          </div>
          <div className="pf-body">
            <div className="pf-stepper">
              <div className="pf-stepper-head">
                <p className="pf-stepper-title"><T>{"Profile sections"}</T></p>
                <p className="pf-stepper-count"><T vars={{ n: ptab + 1, t: profileSteps.length }}>{"Step {n} of {t}"}</T></p>
              </div>
              <div className="pf-tabs" role="tablist" aria-label={tx("Profile sections")} ref={tabsRef}>
                {profileSteps.map((s, i) => (
                  <button key={s.title} type="button" role="tab" data-step={i} data-done={s.done || undefined} aria-selected={ptab === i} aria-controls="pf-pane" onClick={() => goStep(i)} className="pf-tab">
                    <span className="pf-tab-n">{s.done && ptab !== i ? <Icon name="check" size={13} strokeWidth={2.6} /> : i + 1}</span>
                    <span className="pf-tab-l"><T>{s.title}</T></span>
                    {s.done && ptab !== i ? <span className="pf-tab-ok" aria-hidden>✓</span> : null}
                  </button>
                ))}
              </div>
            </div>
            <div className="pf-stephead">
              <span className="pf-step-ic"><Icon name={profileSteps[ptab].icon} size={20} /></span>
              <div className="min-w-0">
                <p className="pf-eyebrow pf-eyebrow-dark"><T vars={{ n: ptab + 1, t: profileSteps.length }}>{"Step {n} of {t}"}</T></p>
                <h3 className="pf-step-title"><T>{profileSteps[ptab].title}</T></h3>
              </div>
              <div className="pf-dots" aria-hidden>
                {profileSteps.map((s, i) => <span key={s.title} data-on={i <= ptab || undefined} data-now={i === ptab || undefined} />)}
              </div>
            </div>
            <div id="pf-pane" ref={paneRef} className="an-v5-pane pf-pane" role="tabpanel" onTouchStart={onPaneTouchStart} onTouchEnd={onPaneTouchEnd}>

            <div hidden={ptab !== 0} className="an-v5-fields">
              <label className="an-v5-f"><span><T>{"Full name"}</T></span><input name="full_name" defaultValue={p.full_name} maxLength={120} className="an-v5-in" autoComplete="name" /></label>
              <label className="an-v5-f"><span><T>{"Phone (WhatsApp)"}</T></span><input name="phone" defaultValue={p.phone} maxLength={40} className="an-v5-in" type="tel" autoComplete="tel" /></label>
              <label className="an-v5-f"><span><T>{"Work or studies you want"}</T></span><input name="field" defaultValue={p.field} maxLength={80} className="an-v5-in" placeholder={tx("e.g. Nursing, IT, Hotel work")} /></label>
              <label className="an-v5-f"><span><T>{"Gender"}</T></span><select name="gender" defaultValue={p.gender} className="an-v5-in"><option value="">—</option><option value="female">{tx("Female")}</option><option value="male">{tx("Male")}</option><option value="other">{tx("Other")}</option><option value="prefer_not_to_say">{tx("Prefer not to say")}</option></select></label>
              <label className="an-v5-f"><span><T>{"Available from"}</T></span><input name="available" defaultValue={p.available} type="month" className="an-v5-in" /></label>
              <label className="an-v5-f"><span><T>{"Education"}</T></span><select name="education" defaultValue={p.education} className="an-v5-in"><option value="">—</option>{EDU.map((x) => <option key={x} value={x}>{tx(x)}</option>)}</select></label>
              <label className="an-v5-f"><span><T>{"Experience"}</T></span><select name="experience" defaultValue={p.experience} className="an-v5-in"><option value="">—</option>{EXP.map((x) => <option key={x} value={x}>{tx(x)}</option>)}</select></label>
            </div>
            <fieldset hidden={ptab !== 1}><legend className="an-v5-lab mb-2"><T>{"What I want (choose all that fit)"}</T></legend>
              {(["Rwanda", "Abroad"] as const).map((w) => (
                <div key={w} className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="an-v5-lab w-20"><T>{w === "Rwanda" ? "In Rwanda" : "Abroad"}</T></span>
                  {GOALS.filter((g) => g.where === w).map((g) => (
                    <button type="button" key={g.id} aria-pressed={p.goals.includes(g.id)} onClick={() => toggle("goals", g.id, 6)} className="an-v5-chip"><T>{g.label}</T></button>
                  ))}
                </div>
              ))}
              <legend className="an-v5-lab mb-2 mt-3"><T vars={{ n: p.countries.length }}>{"Countries (up to 5) · {n} chosen"}</T></legend>
              <div className="flex flex-wrap gap-2">{destinations.map((d) => (
                <button type="button" key={d.code} aria-pressed={p.countries.includes(d.code)} onClick={() => toggle("countries", d.code, 5)} className="an-v5-chip"><span className={`fi fi-${d.code} rounded-[2px]`} /> <T>{d.country}</T></button>
              ))}</div>
            </fieldset>
            <div hidden={ptab !== 2}>
              <fieldset><legend className="an-v5-lab mb-2"><T>{"Languages I speak"}</T></legend>
                <div className="flex flex-wrap gap-2">{LANGS.map((l) => (
                  <button type="button" key={l} aria-pressed={p.languages.includes(l)} onClick={() => toggle("languages", l, 8)} className="an-v5-chip"><T>{l}</T></button>
                ))}</div>
              </fieldset>
              <div className="mt-4 flex flex-wrap gap-2">
                <p className="an-v5-cs mb-2 w-full"><T>{"Set your level for each language"}</T></p>
                {LANGS.map((l) => (
                  <div key={`${l}-levels`} className="flex flex-wrap items-center gap-1 text-[12px] mb-1">
                    <span className="an-v5-lab w-20"><T>{l}</T></span>
                    {LANGFTS.map((f) => (
                      <button type="button" key={`${l}-${f}`} onClick={() => {
                        const others = p.languages.filter((x) => !x.includes(l + " "));
                        setP({ ...p, languages: [...others, `${l} ${f}`] });
                        haptic("tick");
                      }} className={`an-v5-chip an-v5-chip-sm ${p.languages.includes(`${l} ${f}`) ? "an-v5-chip-on" : ""}`}><T>{f}</T></button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
                        <div hidden={ptab !== 3}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Documents"}</T></legend>
                <p className="an-v5-cs mb-2"><T>{"Add your CV, certificates, diplomas and any other document. KIMO uses them for your applications."}</T></p>
                <div className="an-v5-chips mb-3">
                  {["CV", "Certificate", "Diploma", "Other"].map((kind) => (
                    <button key={kind} type="button" className="an-v5-chip" data-haptic onClick={() => {
                      const newDoc: DocItem = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, name: "", addedAt: new Date().toISOString() };
                      setDocs([...docs, newDoc]);
                      haptic("tick");
                    }}><T>{kind}</T></button>
                  ))}
                </div>
                {docs.length === 0 && <p className="an-v5-cs"><T>{"No documents yet. Tap a type above to add one."}</T></p>}
                {docs.length > 0 && (
                  <div className="an-v5-taglist">
                    {docs.map((doc) => {
                      const hasUrl = !!doc.url && doc.url.trim().length > 0;
                      const uploading = docBusy && docTarget === doc.id;
                      return (
                        <div key={doc.id} className="an-v5-docrow text-[12px]">
                          <span className="an-v5-pill an-pill-info">{doc.kind}</span>
                          {hasUrl ? (
                            <>
                              <a href={doc.url} target="_blank" rel="noopener noreferrer" className="an-v5-change"><T>{"Open document"}</T></a>
                              <span className="an-v5-pill an-pill-ok"><T>{"Uploaded"}</T></span>
                            </>
                          ) : (
                            <>
                              <input type="text" defaultValue={doc.name} placeholder={tx("Document name")} className="an-v5-in" aria-label={tx("Document name")} onChange={(e) => {
                                setDocs(docs.map((d) => d.id === doc.id ? { ...d, name: e.target.value } : d));
                              }} />
                              <button type="button" className="an-v5btn an-v5btn-p an-v5-btn-sm" data-haptic disabled={docBusy} onClick={() => {
                                setDocTarget(doc.id);
                                docInput.current?.click();
                              }}><T>{uploading ? "Uploading…" : "Upload"}</T></button>
                            </>
                          )}
                          <button type="button" className="an-v5btn an-ghost an-v5-btn-xs" data-haptic onClick={() => {
                            setDocs(docs.filter((d) => d.id !== doc.id));
                            haptic("tick");
                          }} aria-label={tx("Remove document")}>×</button>
                        </div>
                      );
                    })}
                  </div>
                )}
                {docMsg && <p role="status" className="an-v5-err">{docMsg}</p>}
                <p className="an-v5-cs mt-2"><T>{"You can upload a PDF or an image."}</T></p>
                <input ref={docInput} type="file" accept="image/*,application/pdf" className="sr-only" onChange={readDoc} aria-label={tx("Choose a document")} />
              </fieldset>
            </div>
            <div hidden={ptab !== 4}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"References (2 or more required)"}</T></legend>
                <p className="an-v5-cs mb-2"><T>{"Add people who can vouch for you. KIMO may contact them by email, phone or WhatsApp."}</T></p>
                {refs.length === 0 && <p className="an-v5-cs mb-2"><T>{"No references yet. Add at least 2."}</T></p>}
                {refs.map((r, i) => (
                  <div key={r.id} className="an-v5-rowbox mb-3">
                    <p className="an-v5-rowhead mb-1"><T vars={{ n: i + 1 }}>{"Person {n}"}</T></p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input type="text" value={r.name} placeholder={"Name"} className="an-v5-in" onChange={(e) => setRefs(refs.map((x) => x.id === r.id ? { ...x, name: e.target.value } : x))} />
                      <input type="email" value={r.email} placeholder={"Email"} className="an-v5-in" onChange={(e) => setRefs(refs.map((x) => x.id === r.id ? { ...x, email: e.target.value } : x))} />
                      <input type="text" value={r.job} placeholder={"Job title"} className="an-v5-in" onChange={(e) => setRefs(refs.map((x) => x.id === r.id ? { ...x, job: e.target.value } : x))} />
                      <input type="tel" value={r.phone} placeholder={"Phone"} className="an-v5-in" onChange={(e) => setRefs(refs.map((x) => x.id === r.id ? { ...x, phone: e.target.value } : x))} />
                      <label className="an-v5-consent"><input type="checkbox" checked={r.whatsapp} onChange={(e) => setRefs(refs.map((x) => x.id === r.id ? { ...x, whatsapp: e.target.checked } : x))} /><T>{"Can reach on WhatsApp"}</T></label>
                    </div>
                    <button type="button" className="an-v5btn an-ghost an-v5-btn-xs mt-1" onClick={() => { setRefs(refs.filter((x) => x.id !== r.id)); haptic("tick"); }}>×</button>
                  </div>
                ))}
                <button type="button" className="an-v5btn an-v5btn-p an-v5-btn-sm" data-haptic onClick={() => { setRefs([...refs, { id: Date.now().toString(), name: "", email: "", job: "", phone: "", whatsapp: false }]); haptic("tick"); }}><T>{"Add reference"}</T></button>
              </fieldset>
            </div>
            <div hidden={ptab !== 5}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Contact & identity"}</T></legend>
                <div className="an-v5-fields">
                  <label className="an-v5-f"><span><T>{"WhatsApp number"}</T></span><input name="extra-whatsapp" defaultValue={extra.whatsapp} type="tel" className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Emergency name"}</T></span><input name="extra-emergency-name" defaultValue={extra.emergencyName} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Emergency phone"}</T></span><input name="extra-emergency-phone" defaultValue={extra.emergencyPhone} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"ID or passport"}</T></span><input name="extra-id-number" defaultValue={extra.idNumber} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Date of birth"}</T></span><input name="extra-date-of-birth" defaultValue={extra.dateOfBirth} type="date" className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Nationality"}</T></span><input name="extra-nationality" defaultValue={extra.nationality} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"City or district"}</T></span><input name="extra-city" defaultValue={extra.city || ""} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Preferred language"}</T></span><select name="extra-pref-lang" defaultValue={extra.prefLang || ""} className="an-v5-in"><option value="">—</option>{LANGS.map((l) => <option key={l} value={l}>{l}</option>)}</select></label>
                </div>
              </fieldset>
            </div>
            <div hidden={ptab !== 6}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Skills & work"}</T></legend>
                <div className="an-v5-fields">
                  <label className="an-v5-f"><span><T>{"Current job"}</T></span><input name="extra-current-job" defaultValue={extra.currentJob} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Current employer"}</T></span><input name="extra-current-employer" defaultValue={extra.currentEmployer} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Notice period"}</T></span><input name="extra-notice-period" defaultValue={extra.noticePeriod} className="an-v5-in" placeholder={"e.g. 1 month"} /></label>
                  <div className="an-v5-f"><span><T>{"Shift preference (tick all that fit)"}</T></span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {(["morning", "afternoon", "evening", "night"] as const).map((s) => (
                        <label key={s} className="an-v5-chkrow"><input type="checkbox" name="extra-shift" value={s} checked={extra.shiftPref.split(",").map((x) => x.trim()).includes(s)} onChange={(e) => {
                          const cur = extra.shiftPref.split(",").map((x) => x.trim()).filter((x) => x && x !== s);
                          setExtra({ ...extra, shiftPref: (e.target.checked ? [...cur, s] : cur).join(", ") });
                        }} className="an-v5-chk" /><T>{s.charAt(0).toUpperCase() + s.slice(1)}</T></label>
                      ))}
                    </div>
                  </div>
                  <label className="an-v5-f"><span><T>{"Salary expectation"}</T></span><input name="extra-salary" defaultValue={extra.salaryExpect} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"LinkedIn"}</T></span><input name="extra-linkedin" defaultValue={extra.linkedin} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Portfolio"}</T></span><input name="extra-portfolio" defaultValue={extra.portfolio} className="an-v5-in" /></label>
                  <label className="an-v5-f"><span><T>{"Skills (comma separated)"}</T></span><input name="extra-skills" defaultValue={extra.skills.join(", ")} className="an-v5-in" placeholder={"e.g. Excel, Nursing, Driving"} /></label>
                  <label className="an-v5-f"><span><T>{"Best time to call"}</T></span><input name="extra-best-time" defaultValue={extra.bestTime} className="an-v5-in" placeholder={"e.g. Morning"} /></label>
                  <div className="an-v5-f"><span><T>{"Contact method (tick all that fit)"}</T></span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {(["whatsapp", "phone", "email"] as const).map((m) => (
                        <label key={m} className="an-v5-chkrow"><input type="checkbox" name="extra-contact-method" value={m} checked={extra.contactMethod.split(",").map((x) => x.trim()).includes(m)} onChange={(e) => {
                          const cur = extra.contactMethod.split(",").map((x) => x.trim()).filter((x) => x && x !== m);
                          setExtra({ ...extra, contactMethod: (e.target.checked ? [...cur, m] : cur).join(", ") });
                        }} className="an-v5-chk" /><T>{m === "whatsapp" ? "WhatsApp" : m === "phone" ? "Phone call" : "Email"}</T></label>
                      ))}
                    </div>
                  </div>
                  <label className="an-v5-consent"><input type="checkbox" name="extra-willing-to-relocate" checked={extra.willingToRelocate} onChange={(e) => setExtra({ ...extra, willingToRelocate: e.target.checked })} className="an-v5-chk" /><span><T>{"Willing to relocate"}</T></span></label>
                </div>
              </fieldset>
            </div>
            <div hidden={ptab !== 7}>
                <label className="an-v5-f mt-4"><span><T>{"About me (optional)"}</T></span><textarea name="about" defaultValue={p.about} maxLength={1200} rows={3} className="an-v5-in" /></label>
              </div>
            <div hidden={ptab !== 8}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Education history"}</T></legend>
                <p className="an-v5-cs mb-2"><T>{"Add each school or university you attended. KIMO uses this for study and work plans."}</T></p>
                {eduRecords.map((ed, i) => (
                  <div key={ed.id} className="an-v5-rowbox mb-2 text-[12px]">
                    <div className="an-v5-rowhead mb-1"><span><T vars={{ n: i + 1 }}>{"Record {n}"}</T></span><button type="button" className="an-v5btn an-ghost an-v5-btn-xs" onClick={() => { setEduRecords(eduRecords.filter((x) => x.id !== ed.id)); haptic("tick"); }}>×</button></div>
                    <p className="an-v5-cs">{ed.institution} · {ed.degree} · {ed.field} · {ed.yearFrom}–{ed.yearTo} {ed.grade && `· ${ed.grade}`}</p>
                  </div>
                ))}
                {!showAddEdu ? (
                  <button type="button" className="an-v5btn an-v5btn-p an-v5-btn-sm" data-haptic onClick={() => { setShowAddEdu(true); setNewEdu({ id: Date.now().toString(), institution: "", degree: "", field: "", yearFrom: "", yearTo: "", grade: "" }); haptic("tick"); }}><T>{"Add education"}</T></button>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 mt-2">
                    <input type="text" placeholder={"Institution"} className="an-v5-in" value={newEdu.institution} onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })} />
                    <input type="text" placeholder={"Degree"} className="an-v5-in" value={newEdu.degree} onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })} />
                    <input type="text" placeholder={"Field of study"} className="an-v5-in" value={newEdu.field} onChange={(e) => setNewEdu({ ...newEdu, field: e.target.value })} />
                    <input type="text" placeholder={"From year"} className="an-v5-in" value={newEdu.yearFrom} onChange={(e) => setNewEdu({ ...newEdu, yearFrom: e.target.value })} />
                    <input type="text" placeholder={"To year"} className="an-v5-in" value={newEdu.yearTo} onChange={(e) => setNewEdu({ ...newEdu, yearTo: e.target.value })} />
                    <input type="text" placeholder={"Grade / GPA"} className="an-v5-in" value={newEdu.grade} onChange={(e) => setNewEdu({ ...newEdu, grade: e.target.value })} />
                    <div className="flex gap-2 sm:col-span-2">
                      <button type="button" className="an-v5btn an-v5btn-p an-v5-btn-sm" data-haptic onClick={() => { if (newEdu.institution) { setEduRecords([...eduRecords, newEdu]); setShowAddEdu(false); haptic("success"); } }}><T>{"Save record"}</T></button>
                      <button type="button" className="an-v5btn an-ghost an-v5-btn-sm" data-haptic onClick={() => setShowAddEdu(false)}><T>{"Cancel"}</T></button>
                    </div>
                  </div>
                )}
              </fieldset>
              <fieldset className="mt-4"><legend className="an-v5-lab mb-2"><T>{"Work experience"}</T></legend>
                <p className="an-v5-cs mb-2"><T>{"Add each job you have held. KIMO uses this to match you to roles."}</T></p>
                {workRecords.map((w, i) => (
                  <div key={w.id} className="an-v5-rowbox mb-2 text-[12px]">
                    <div className="an-v5-rowhead mb-1"><span><T vars={{ n: i + 1 }}>{"Job {n}"}</T></span><button type="button" className="an-v5btn an-ghost an-v5-btn-xs" onClick={() => { setWorkRecords(workRecords.filter((x) => x.id !== w.id)); haptic("tick"); }}>×</button></div>
                    <p className="an-v5-cs">{w.title} at {w.employer} · {w.from}–{w.current ? "present" : w.to}</p>
                    {w.description && <p className="an-v5-cs mt-1">{w.description}</p>}
                  </div>
                ))}
                {!showAddWork ? (
                  <button type="button" className="an-v5btn an-v5btn-p an-v5-btn-sm" data-haptic onClick={() => { setShowAddWork(true); setNewWork({ id: Date.now().toString(), employer: "", title: "", from: "", to: "", description: "", current: false }); haptic("tick"); }}><T>{"Add work"}</T></button>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 mt-2">
                    <input type="text" placeholder={"Job title"} className="an-v5-in" value={newWork.title} onChange={(e) => setNewWork({ ...newWork, title: e.target.value })} />
                    <input type="text" placeholder={"Employer"} className="an-v5-in" value={newWork.employer} onChange={(e) => setNewWork({ ...newWork, employer: e.target.value })} />
                    <input type="text" placeholder={"From"} className="an-v5-in" value={newWork.from} onChange={(e) => setNewWork({ ...newWork, from: e.target.value })} />
                    <input type="text" placeholder={"To"} className="an-v5-in" value={newWork.to} disabled={newWork.current} onChange={(e) => setNewWork({ ...newWork, to: e.target.value })} />
                    <label className="an-v5-consent an-v5-span2"><input type="checkbox" checked={newWork.current} onChange={(e) => setNewWork({ ...newWork, current: e.target.checked })} /><T>{"I still work here"}</T></label>
                    <textarea placeholder={"Description"} className="an-v5-in an-v5-span2" rows={2} value={newWork.description} onChange={(e) => setNewWork({ ...newWork, description: e.target.value })} />
                    <div className="flex gap-2 sm:col-span-2">
                      <button type="button" className="an-v5btn an-v5btn-p an-v5-btn-sm" data-haptic onClick={() => { if (newWork.title && newWork.employer) { setWorkRecords([...workRecords, newWork]); setShowAddWork(false); haptic("success"); } }}><T>{"Save record"}</T></button>
                      <button type="button" className="an-v5btn an-ghost an-v5-btn-sm" data-haptic onClick={() => setShowAddWork(false)}><T>{"Cancel"}</T></button>
                    </div>
                  </div>
                )}
              </fieldset>
            </div>
            <div hidden={ptab !== 9}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Travel & passport"}</T></legend>
                <div className="an-v5-fields">
                  <label className="an-v5-consent"><input type="checkbox" checked={travel.hasPassport} onChange={(e) => setTravel({ ...travel, hasPassport: e.target.checked })} className="an-v5-chk" /><span><T>{"I have a passport"}</T></span></label>
                  <label className="an-v5-f"><span><T>{"Passport number"}</T></span><input className="an-v5-in" value={travel.passportNumber} onChange={(e) => setTravel({ ...travel, passportNumber: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Passport country"}</T></span><input className="an-v5-in" value={travel.passportCountry} onChange={(e) => setTravel({ ...travel, passportCountry: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Passport expiry"}</T></span><input type="date" className="an-v5-in" value={travel.passportExpiry} onChange={(e) => setTravel({ ...travel, passportExpiry: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Visa history"}</T></span><textarea className="an-v5-in" rows={2} value={travel.visaHistory} onChange={(e) => setTravel({ ...travel, visaHistory: e.target.value })} placeholder={"List visas you have held"} /></label>
                  <label className="an-v5-f"><span><T>{"Travel experience"}</T></span><select className="an-v5-in" value={travel.travelExperience} onChange={(e) => setTravel({ ...travel, travelExperience: e.target.value })}><option value="">—</option><option value="none">Never travelled abroad</option><option value="some">Travelled 1–2 times</option><option value="frequent">Travelled often</option></select></label>
                  <label className="an-v5-f an-v5-span2"><span><T>{"Countries visited"}</T></span><input className="an-v5-in" value={travel.countriesVisited} onChange={(e) => setTravel({ ...travel, countriesVisited: e.target.value })} placeholder={"e.g. Kenya, Uganda, UAE"} /></label>
                </div>
              </fieldset>
            </div>
            <div hidden={ptab !== 10}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Health & family"}</T></legend>
                <div className="an-v5-fields">
                  <label className="an-v5-f"><span><T>{"Vaccinations"}</T></span><textarea className="an-v5-in" rows={2} value={health.vaccinations} onChange={(e) => setHealth({ ...health, vaccinations: e.target.value })} placeholder={"e.g. Yellow fever, COVID-19, Hepatitis B"} /></label>
                  <label className="an-v5-f"><span><T>{"Medical conditions"}</T></span><textarea className="an-v5-in" rows={2} value={health.medicalConditions} onChange={(e) => setHealth({ ...health, medicalConditions: e.target.value })} placeholder={"None, or list them"} /></label>
                  <label className="an-v5-f"><span><T>{"Allergies"}</T></span><input className="an-v5-in" value={health.allergies} onChange={(e) => setHealth({ ...health, allergies: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Blood group"}</T></span><select className="an-v5-in" value={health.bloodGroup} onChange={(e) => setHealth({ ...health, bloodGroup: e.target.value })}><option value="">—</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></label>
                  <label className="an-v5-f"><span><T>{"Health insurance"}</T></span><input className="an-v5-in" value={health.insurance} onChange={(e) => setHealth({ ...health, insurance: e.target.value })} placeholder={"Provider or none"} /></label>
                  <label className="an-v5-f"><span><T>{"Disability or special needs"}</T></span><input className="an-v5-in" value={health.disability} onChange={(e) => setHealth({ ...health, disability: e.target.value })} placeholder={"None, or describe"} /></label>
                </div>
              </fieldset>
              <fieldset className="mt-4"><legend className="an-v5-lab mb-2"><T>{"Family & guarantor"}</T></legend>
                <div className="an-v5-fields">
                  <label className="an-v5-f"><span><T>{"Marital status"}</T></span><select className="an-v5-in" value={family.maritalStatus} onChange={(e) => setFamily({ ...family, maritalStatus: e.target.value })}><option value="">—</option><option>Single</option><option>Married</option><option>Divorced</option><option>Widowed</option></select></label>
                  <label className="an-v5-f"><span><T>{"Children"}</T></span><input className="an-v5-in" value={family.children} onChange={(e) => setFamily({ ...family, children: e.target.value })} placeholder={"Number"} /></label>
                  <label className="an-v5-f"><span><T>{"Dependents"}</T></span><input className="an-v5-in" value={family.dependents} onChange={(e) => setFamily({ ...family, dependents: e.target.value })} placeholder={"Number"} /></label>
                  <label className="an-v5-f"><span><T>{"Sponsor"}</T></span><input className="an-v5-in" value={family.sponsor} onChange={(e) => setFamily({ ...family, sponsor: e.target.value })} placeholder={"Who funds your trip"} /></label>
                  <label className="an-v5-f"><span><T>{"Guarantor name"}</T></span><input className="an-v5-in" value={family.guarantorName} onChange={(e) => setFamily({ ...family, guarantorName: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Guarantor phone"}</T></span><input className="an-v5-in" value={family.guarantorPhone} onChange={(e) => setFamily({ ...family, guarantorPhone: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Guarantor email"}</T></span><input className="an-v5-in" value={family.guarantorEmail} onChange={(e) => setFamily({ ...family, guarantorEmail: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Guarantor relation"}</T></span><input className="an-v5-in" value={family.guarantorRelation} onChange={(e) => setFamily({ ...family, guarantorRelation: e.target.value })} placeholder={"e.g. Parent, Employer"} /></label>
                </div>
              </fieldset>
            </div>
            <div hidden={ptab !== 11}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Verification & consent"}</T></legend>
                <div className="grid gap-2">
                  <label className="an-v5-consent"><input type="checkbox" checked={verify.idVerified} onChange={(e) => setVerify({ ...verify, idVerified: e.target.checked })} className="an-v5-chk" /><span><T>{"My ID or passport is verified by KIMO"}</T></span></label>
                  <label className="an-v5-consent"><input type="checkbox" checked={verify.photoVerified} onChange={(e) => setVerify({ ...verify, photoVerified: e.target.checked })} className="an-v5-chk" /><span><T>{"My profile photo is verified"}</T></span></label>
                  <label className="an-v5-consent"><input type="checkbox" checked={verify.refsVerified} onChange={(e) => setVerify({ ...verify, refsVerified: e.target.checked })} className="an-v5-chk" /><span><T>{"My references are verified"}</T></span></label>
                  <label className="an-v5-consent"><input type="checkbox" checked={verify.backgroundConsent} onChange={(e) => setVerify({ ...verify, backgroundConsent: e.target.checked })} className="an-v5-chk" /><span><T>{"I consent to a background check"}</T></span></label>
                  <label className="an-v5-consent"><input type="checkbox" checked={verify.termsAccepted} onChange={(e) => setVerify({ ...verify, termsAccepted: e.target.checked })} className="an-v5-chk" /><span><T>{"I accept the terms and conditions"}</T></span></label>
                  <label className="an-v5-consent"><input type="checkbox" checked={verify.dataConsent} onChange={(e) => setVerify({ ...verify, dataConsent: e.target.checked })} className="an-v5-chk" /><span><T>{"I consent to data processing (Rwanda law 058/2021)"}</T></span></label>
                  <label className="an-v5-consent"><input type="checkbox" checked={verify.interviewReady} onChange={(e) => setVerify({ ...verify, interviewReady: e.target.checked })} className="an-v5-chk" /><span><T>{"I am ready for interviews at short notice"}</T></span></label>
                </div>
                <p className="an-v5-cs mt-2"><T>{"Tick a box only after KIMO confirms it. These build your trust score."}</T></p>
              </fieldset>
            </div>
            <div hidden={ptab !== 12}>
                <fieldset><legend className="an-v5-lab mb-2"><T>{"Availability"}</T></legend>
                <div className="an-v5-fields">
                  <label className="an-v5-f"><span><T>{"Start date"}</T></span><input type="date" className="an-v5-in" value={avail.startDate} onChange={(e) => setAvail({ ...avail, startDate: e.target.value })} /></label>
                  <label className="an-v5-f"><span><T>{"Timezone"}</T></span><input className="an-v5-in" value={avail.timezone} onChange={(e) => setAvail({ ...avail, timezone: e.target.value })} placeholder={"e.g. Africa/Kigali"} /></label>
                  <label className="an-v5-f"><span><T>{"Preferred interview days"}</T></span><input className="an-v5-in" value={avail.preferredDays} onChange={(e) => setAvail({ ...avail, preferredDays: e.target.value })} placeholder={"e.g. Mon–Fri"} /></label>
                  <label className="an-v5-f"><span><T>{"Preferred interview time"}</T></span><input className="an-v5-in" value={avail.preferredTime} onChange={(e) => setAvail({ ...avail, preferredTime: e.target.value })} placeholder={"e.g. Morning"} /></label>
                  <label className="an-v5-f an-v5-span2"><span><T>{"Interview slots"}</T></span><textarea className="an-v5-in" rows={2} value={avail.interviewSlots} onChange={(e) => setAvail({ ...avail, interviewSlots: e.target.value })} placeholder={"e.g. Mon 9–12, Wed 14–17"} /></label>
                  <label className="an-v5-consent an-v5-span2"><input type="checkbox" checked={avail.flexible} onChange={(e) => setAvail({ ...avail, flexible: e.target.checked })} className="an-v5-chk" /><span><T>{"I am flexible with dates"}</T></span></label>
                </div>
              </fieldset>
            </div>
          </div>
            {!p.consent_at && (
              <label className="an-v5-consent"><input type="checkbox" name="consent" />
                <span><T>{"I agree that KIMO keeps my details to help with my plans, as in the"}</T> <button type="button" className="underline" onClick={(e) => { e.preventDefault(); go("privacy"); }}><T>{"privacy notice"}</T></button>.</span></label>
            )}
            <div className="pf-foot">
              <button type="button" className="pf-btn pf-btn-ghost" disabled={ptab === 0} onClick={() => goStep(ptab - 1)}><Icon name="arrow" size={16} className="rotate-180" /><T>{"Back"}</T></button>
              <div className="pf-foot-mid">
                {msg ? <span role="status" className="pf-msg">{msg}</span> : <span className="pf-foot-hint"><T>{"Your answers save to your account."}</T></span>}
              </div>
              <div className="pf-foot-actions">
                <button type="submit" className="pf-btn pf-btn-save" disabled={busy}><Icon name="check" size={16} /><T>{busy ? "Saving…" : "Save"}</T></button>
                {ptab < profileSteps.length - 1 && (
                  <button type="button" className="pf-btn pf-btn-next" onClick={() => goStep(ptab + 1)}><T>{"Next"}</T><Icon name="arrow" size={16} /></button>
                )}
              </div>
            </div>
          </div>
        </form>
      )}

      {view === "abroad" && <AbroadRoom jobs={abroadJobs} now={now.getTime()} applied={apps.has} onApply={applyJob} onExplore={goExplore} onPlan={(f) => openPlan(f)} />}
      {view === "jobs" && <JobsRoom jobs={rwJobs} now={now.getTime()} applied={apps.has} onApply={applyJob} onPlan={(f) => openPlan(f)} />}
      {view === "applications" && (
        <ApplicationsRoom apps={apps.items} onWithdraw={apps.withdraw} onRestore={apps.restore} onRemove={apps.remove}
          onBrowse={() => go("jobs")} onAbroad={() => go("abroad")} onPlan={(f) => openPlan(f)} onExplore={goExplore} />
      )}
      {view === "requests" && <MyRequests requests={mine} reload={() => void loadMine()} onPlan={() => openPlan("work")} />}
      {view === "explore" && <InsideGuide key={guideTab ?? "world"} initialTab={guideTab} onPlan={(f, d) => openPlan(f, d ?? "")} />}
      {view === "saved" && (
        <section className="pt-glass pt-card pt-rooms">
          <h2 className="pt-h"><T>{"Saved"}</T></h2>
          <p className="pt-sub"><T vars={{ n: saved.length }}>{"{n} saved here in your account."}</T></p>
          {saved.length === 0 ? (
            <div className="pt-empty">
              <Icon name="heart" size={26} />
              <p className="pt-empty-h"><T>{"Nothing saved yet."}</T></p>
              <p className="pt-sub"><T>{"Save a country or a trip while you explore. It stays here, in your account."}</T></p>
              <button type="button" className="pt-btn mt-2" data-haptic onClick={() => goExplore("world")}><T>{"Explore countries"}</T><Icon name="arrow" size={16} /></button>
            </div>
          ) : (
            <div className="pt-guide-list">
              {destinations.filter((d) => saved.some((x) => x.kind === "place" && x.id === d.code)).map((d) => (
                <article key={d.code} className="pt-guide-row">
                  <div className="min-w-0">
                    <p className="pt-guide-h"><span className={`fi fi-${d.code} rounded-[2px]`} /> <T>{d.country}</T></p>
                    <p className="pt-guide-sub">{d.city} · {d.currency} · {d.language}</p>
                  </div>
                  <div className="pt-guide-acts">
                    <button type="button" className="pt-mini" data-haptic onClick={() => openPlan("work", d.country)}><T>{"Plan for this country"}</T></button>
                    <button type="button" className="pt-mini pt-mini-danger" data-haptic onClick={() => toggleSaved({ kind: "place", id: d.code })}><T>{"Remove"}</T></button>
                  </div>
                </article>
              ))}
              {tours.filter((t) => saved.some((x) => x.kind === "tour" && x.id === t.slug)).map((t) => (
                <article key={t.slug} className="pt-guide-row">
                  <div className="min-w-0">
                    <p className="pt-guide-h"><T>{t.name}</T></p>
                    <p className="pt-guide-sub">{t.start} → {t.end} · {t.days} <T>{"days"}</T></p>
                    <p className="pt-guide-p">{t.summary}</p>
                  </div>
                  <div className="pt-guide-acts">
                    <button type="button" className="pt-mini" data-haptic onClick={() => openPlan("travel", t.name)}><T>{"Plan this trip"}</T></button>
                    <button type="button" className="pt-mini pt-mini-danger" data-haptic onClick={() => toggleSaved({ kind: "tour", id: t.slug })}><T>{"Remove"}</T></button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {view === "messages" && (
        <section className="pt-glass pt-card pt-rooms">
          <div className="pt-roomhead">
            <span className="pt-roomic"><Icon name="chat" size={20} /></span>
            <div className="min-w-0">
              <h2 className="pt-h"><T>{"Messages"}</T></h2>
              <p className="pt-sub"><T>{"Replies from KIMO and changes on your applications. Everything stays in your account."}</T></p>
            </div>
          </div>
          {replies.length === 0 && notifs.length === 0 && apps.items.filter((a) => a.status !== "submitted" && a.status !== "withdrawn").length === 0 ? (
            <p className="text-white/70"><T>{"No messages yet. Our advisors write here after you send your plan."}</T></p>
          ) : (
            <ul className="pt-reqs">
              {notifs.map((n) => (
                <li key={`n${n.id}`} className="pt-reqreply" style={{ opacity: n.read ? 0.6 : 1 }}>
                  <p className="pt-tl"><Icon name="doc" size={13} /> <T>{"KIMO update"}</T> · {when(n.created_at)}</p>
                  <p className="font-semibold">{n.title}</p>
                  {n.body && <p className="mt-1 text-[13px] text-white/75 whitespace-pre-wrap">{n.body}</p>}
                  {!n.read && <button type="button" className="pt-mini mt-1" onClick={() => void markNotifRead(n.id)}><T>{"Mark read"}</T></button>}
                </li>
              ))}
              {replies.map((r) => {
                const prog = planProgress(r);
                return (
                  <li key={`r${r.id}`} className="pt-reqreply">
                    <p className="pt-tl"><Icon name="chat" size={13} /> <T>{"KIMO reply"}</T>{r.replied_by ? ` · ${r.replied_by}` : ""}{r.replied_at ? ` · ${when(r.replied_at)}` : ""}</p>
                    <p className="whitespace-pre-wrap">{r.reply}</p>
                    <ol className="pt-reqtrack pt-reqtrack-msg" aria-label={tx("Progress")}>
                      {prog.steps.map((s, n) => (
                        <li key={s.key} data-on={s.done || undefined} data-now={s.now || undefined} data-result={n === prog.steps.length - 1 ? prog.final ?? undefined : undefined}>
                          <span className="pt-reqdot" /><span><T>{s.label}</T></span>
                        </li>
                      ))}
                    </ol>
                    {(prog.final === "served" || prog.final === "not-served") && (
                      <div className="pt-reqresult" data-result={prog.final} role="status">
                        <span className="pt-reqresult-ic"><Icon name={prog.final === "served" ? "check" : "x"} size={15} strokeWidth={2.6} /></span>
                        <div><b><T>{prog.final === "served" ? "Result: Served" : "Result: Not served"}</T></b></div>
                      </div>
                    )}
                    <p className="mt-1 text-[12px] text-white/55">{r.ref ?? `#${r.id}`} · {tx(PURPOSE[r.purpose ?? r.kind] ?? r.kind)} · <T>{planStatusClientLabel(r.status)}</T></p>
                  </li>
                );
              })}
              {apps.items.filter((a) => a.status !== "submitted" && a.status !== "withdrawn").map((a) => (
                <li key={`a${a.id}`} className="pt-reqreply">
                  <p className="pt-tl"><Icon name="doc" size={13} /> <T>{"Application update"}</T> · {when(a.appliedAt)}</p>
                  <p>{a.title} · {a.employer}</p>
                  <p className="mt-1 text-[13px] text-white/75"><T>{APP_STATUS_TEXT[a.status] ?? a.status}</T></p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="pt-btn" data-haptic onClick={() => openPlan("work")}><T>{"Send my plan"}</T></button>
            {company.whatsapp && <a href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener" className="pt-btn pt-btn-ghost"><T>{"WhatsApp us"}</T></a>}
          </div>
        </section>
      )}

      {view === "privacy" && (
        <section className="pt-glass pt-card">
          <h2 className="pt-h"><T>{"Privacy"}</T></h2>
          <p className="mb-4 text-white/70"><T>{"Your data is yours. See it, take it, or delete it — Rwanda's data law (058/2021)."}</T></p>
          <div className="flex flex-wrap gap-2">
            <button className="pt-btn" onClick={download}><T>{"Download my data"}</T></button>
            <button className="pt-btn pt-btn-ghost" onClick={() => { void signOut(); }}><T>{"Sign out"}</T></button>
            <button className="pt-btn pt-btn-ghost" onClick={() => { setMenuOpen(true); setMenuView("privacy"); setConfirmDelete(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}><T>{"Account menu"}</T></button>
          </div>
          <details className="mt-6"><summary className="cursor-pointer text-[#E9A58D]"><T>{"Delete my account"}</T></summary>
            <form onSubmit={del} className="mt-3 grid gap-2">
              <p className="text-[14px] text-white/70"><T>{"This removes your account and profile for good. Type DELETE to confirm."}</T></p>
              <div className="flex flex-wrap gap-2"><input name="confirm" className="pt-in flex-1" autoComplete="off" /><button className="pt-btn pt-danger"><T>{"Delete for good"}</T></button></div>
              {msg && <span role="status" className="text-[14px] text-[#E9A58D]">{msg}</span>}
            </form>
          </details>
        </section>
      )}
    </>
  );

  const planSheet = planFor ? (
    <div className="pt-plan-sheet" role="dialog" aria-modal="true" aria-label={tx("Send my plan")}>
      <button type="button" className="pt-plan-backdrop" aria-label={tx("Close")} onClick={() => setPlanFor(null)} />
      <div className="pt-glass pt-plan-card" ref={planCardRef}>
        <div className="pt-plan-head">
          <div className="min-w-0">
            <h2 className="pt-h"><T>{"Send my plan"}</T></h2>
            <p className="pt-sub"><T>{"You get a written price before you pay. An advisor replies in Messages."}</T></p>
          </div>
          <button type="button" className="pt-ic" aria-label={tx("Close")} data-haptic onClick={() => setPlanFor(null)}><Icon name="x" size={18} /></button>
        </div>
        <InsidePlan key={`${planFor}-${planDest}`} userId={user.id} email={user.email} profileName={p.full_name} purpose={planFor} destination={planDest}
          onDone={() => setPlanFor(null)} onSent={() => { setView("requests"); history.replaceState(null, "", "#requests"); void loadMine(); }} onPrivacy={() => go("privacy")} />
      </div>
    </div>
  ) : null;

  /* ───────────────────────── PHONE: native app look ───────────────────────── */
  if (isPhone) {
    const liveCards: { pill: string; tone: string; title: string; text: string; label: string; act: () => void }[] = [];
    replies.slice(0, 1).forEach((r) => liveCards.push({
      pill: tx("KIMO replied"), tone: "good",
      title: `${r.ref ?? `#${r.id}`} · ${tx(PURPOSE[r.purpose ?? r.kind] ?? r.kind)}${r.destination ? ` · ${r.destination}` : ""}`,
      text: r.reply ?? "", label: tx("Open message"), act: () => go("messages"),
    }));
    apps.items.filter((a) => a.status === "offer").slice(0, 1).forEach((a) => liveCards.push({
      pill: tx("Offer sent"), tone: "good", title: `${a.title} · ${a.employer}`,
      text: tx("KIMO sent your file to the employer. Read the offer in My applications."), label: tx("View all"), act: () => go("applications"),
    }));
    mine.filter((r) => !r.reply && !planIsFinal(r.status)).slice(0, 1).forEach((r) => liveCards.push({
      pill: tx(planStatusClientLabel(r.status)), tone: "need",
      title: `${r.ref ?? `#${r.id}`} · ${tx(PURPOSE[r.purpose ?? r.kind] ?? r.kind)}${r.destination ? ` · ${r.destination}` : ""}`,
      text: tx("An advisor is looking at your request. The reply will appear here."), label: tx("Track my requests"), act: () => go("requests"),
    }));
    if (liveCards.length === 0) liveCards.push({
      pill: tx("Welcome"), tone: "idle", title: tx("Send your first plan"),
      text: tx("Tell KIMO what you want. You get a written price before you pay."), label: tx("Send my plan"), act: () => openPlan("work"),
    });

    return (
      <div className="pt-stage al-root al-portal" data-mode="phone" data-view={view}>
        <div className="al-ph-app">
          <div className="al-ph-scroll" ref={scrollRef}>
            <div className="al-ph-head">
              <div className="pt-user-menu" ref={userMenuRef}>
                <button type="button" className="al-av" aria-haspopup="menu" aria-expanded={menuOpen} aria-label={tx("Account menu")} onClick={toggleMenu}>
                  {savedPhoto ? (/* eslint-disable-next-line @next/next/no-img-element -- the person's own profile photo */ <img src={savedPhoto} alt="" />) : initials}
                </button>
                {menuDrop}
              </div>
              <div className="al-ph-head-txt">
                <small><T>{greet}</T>,</small>
                <strong>{p.full_name || user.email}</strong>
              </div>
              <button type="button" className={`al-ph-ic${hasNews ? "" : " al-nodot"}`} aria-label={tx("Messages")} onClick={() => go("messages")}><Icon name="chat" size={18} /></button>
            </div>

            {view === "overview" ? (
              <>
                <button type="button" className="al-ph-search" data-haptic onClick={() => goExplore("world")}>
                  <Icon name="search" size={16} /><span><T>{"Search countries, trips, scholarships…"}</T></span>
                </button>

                <section className="al-ph-hero" aria-label={tx("Your journey")}>
                  <div className="al-ph-hero-top">
                    <span className="al-ph-ring" style={{ background: `conic-gradient(#D4AF37 0 ${pct}%, rgb(255 255 255 / .18) ${pct}% 100%)` }}><b className="tnum">{pct}%</b></span>
                    <div>
                      <small><T>{"Your journey"}</T></small>
                      <strong><T vars={{ n: stepsDone, t: steps.length }}>{"{n} of {t} steps done"}</T></strong>
                      <p>{next ? <T vars={{ k: next.k }}>{"Next: {k}"}</T> : <T>{"All done — we'll be in touch"}</T>}</p>
                    </div>
                  </div>
                  {next && (
                    <button type="button" className="al-ph-hero-btn" data-haptic onClick={() => next.k.startsWith("Send") ? openPlan("work") : go("profile")}>
                      <span><T>{next.k.startsWith("Send") ? "Send my plan" : "Continue my profile"}</T></span><Icon name="arrow" size={16} />
                    </button>
                  )}
                </section>

                <div className="al-ph-tiles">
                  <button type="button" className="al-ph-tile" data-haptic onClick={() => go("applications")}><span className="al-ki"><Icon name="doc" size={17} /></span><div><b className="tnum">{apps.items.length}</b><small><T>{"Applications"}</T></small></div></button>
                  <button type="button" className="al-ph-tile" data-haptic onClick={() => go("requests")}><span className="al-ki"><Icon name="clock" size={17} /></span><div><b className="tnum">{mine.length}</b><small><T>{"My requests"}</T></small></div></button>
                  <button type="button" className="al-ph-tile" data-haptic onClick={() => go("saved")}><span className="al-ki"><Icon name="heart" size={17} /></span><div><b className="tnum">{saved.length}</b><small><T>{"Saved"}</T></small></div></button>
                  <button type="button" className="al-ph-tile" data-haptic onClick={() => go("profile")}><span className="al-ki"><Icon name="globe" size={17} /></span><div><b className="tnum">{chosen.length}</b><small><T>{"Countries"}</T></small></div></button>
                </div>

                <div>
                  <div className="al-ph-sec"><h3><T>{"Live now"}</T></h3><button type="button" data-haptic onClick={() => go("messages")}><T>{"See all"}</T></button></div>
                  <div className="al-ph-live">
                    {liveCards.map((c, i) => (
                      <article key={i} className="al-ph-lcard">
                        <span className={`al-pill al-pill-${c.tone}`}>{c.pill}</span>
                        <strong>{c.title}</strong>
                        <p>{c.text.length > 130 ? `${c.text.slice(0, 130)}…` : c.text}</p>
                        <button type="button" className="al-ph-lmore" data-haptic onClick={c.act}>{c.label}<Icon name="arrow" size={13} /></button>
                      </article>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="al-ph-sec"><h3><T>{"KIMO helpers"}</T></h3></div>
                  <div className="al-ph-help">
                    {helpers.map((h) => {
                      const inner = (
                        <>
                          <span className={`al-ric al-ric-${h.color}`}><Icon name={h.icon} size={17} /></span>
                          <div className="al-rmid"><strong><T>{h.title}</T></strong><span><T>{h.desc}</T></span></div>
                          <Icon name="arrow" size={15} className="al-hcar" />
                        </>
                      );
                      return h.href
                        ? <a key={h.id} className="al-ph-hrow" href={h.href} target="_blank" rel="noopener">{inner}</a>
                        : <button key={h.id} type="button" className="al-ph-hrow" data-haptic onClick={h.act}>{inner}</button>;
                    })}
                  </div>
                </div>

                <div>
                  <div className="al-ph-sec"><h3><T>{"My applications"}</T></h3><button type="button" data-haptic onClick={() => go("applications")}><T>{"View all"}</T></button></div>
                  {apps.items.length === 0 ? (
                    <div className="al-ph-card al-ph-empty">
                      <p><T>{"No application yet. Open Jobs & gigs and apply in one tap."}</T></p>
                      <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => go("jobs")}><T>{"Find a job"}</T></button>
                    </div>
                  ) : (
                    <div className="al-ph-card">{apps.items.slice(0, 3).map((a) => <AppRow key={a.id} app={a} label={tx(APP_STATUS_TEXT[a.status] ?? a.status)} />)}</div>
                  )}
                </div>

                <div>
                  <div className="al-ph-sec"><h3><T>{"My requests"}</T></h3><button type="button" data-haptic onClick={() => go("requests")}><T>{"View all"}</T></button></div>
                  {mine.length === 0 ? (
                    <div className="al-ph-card al-ph-empty">
                      <p><T>{"No request yet."}</T></p>
                      <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => openPlan("work")}><T>{"Send my plan"}</T></button>
                    </div>
                  ) : (
                    <div className="al-ph-card">{mine.slice(0, 2).map((r) => <ReqBlock key={r.id} r={r} />)}</div>
                  )}
                </div>
              </>
            ) : (
              <div className="al-room" key={view}>{room}</div>
            )}
          </div>

          <nav className="al-ph-nav" aria-label={tx("Portal")}>
            <button type="button" className="al-ph-tab" aria-current={view === "overview" ? "page" : undefined} data-haptic onClick={() => go("overview")}><Icon name="home" size={22} /><span><T>{"Home"}</T></span></button>
            <button type="button" className="al-ph-tab" aria-current={view === "jobs" ? "page" : undefined} data-haptic onClick={() => go("jobs")}><Icon name="work" size={22} /><span><T>{"Jobs"}</T></span></button>
            <button type="button" className="al-ph-fab" aria-label={tx("Send my plan")} data-haptic onClick={() => openPlan("work")}><Icon name="doc" size={22} /></button>
            <button type="button" className="al-ph-tab" aria-current={view === "requests" ? "page" : undefined} data-haptic onClick={() => go("requests")}><Icon name="clock" size={22} /><span><T>{"Requests"}</T></span></button>
            <button type="button" className="al-ph-tab" aria-current={view === "profile" ? "page" : undefined} data-haptic onClick={() => go("profile")}><Icon name="users" size={22} /><span><T>{"Profile"}</T></span></button>
          </nav>
        </div>
        {planSheet}
      </div>
    );
  }

  /* ───────────────────────── COMPUTER: office dashboard look ───────────────────────── */
  const sideGroups: { group: string; items: { id: View; label: string; icon: string; badge?: number; hot?: boolean }[] }[] = [
    { group: "Workspace", items: [
      { id: "overview", label: "Overview", icon: "home" },
      { id: "applications", label: "My applications", icon: "doc", badge: apps.items.length },
      { id: "requests", label: "My requests", icon: "clock", badge: mine.length, hot: true },
      { id: "messages", label: "Messages", icon: "chat", badge: replies.length },
    ] },
    { group: "Explore", items: [
      { id: "jobs", label: "Jobs & gigs", icon: "work" },
      { id: "abroad", label: "Abroad", icon: "plane" },
      { id: "explore", label: "Explore", icon: "globe" },
      { id: "saved", label: "Saved", icon: "heart", badge: saved.length },
    ] },
    { group: "My account", items: [
      { id: "profile", label: "My profile", icon: "users" },
      { id: "privacy", label: "Privacy", icon: "shield" },
    ] },
  ];

  return (
    <div className="pt-stage al-root al-portal" data-mode="computer" data-view={view}>
      <div className="al-dash">
        <aside className="al-side">
          <div className="al-brand">
            <BadgeLogo size={34} />
            <div><strong>KIMO</strong><span><T>{"Account centre"}</T></span></div>
          </div>
          {sideGroups.map((g) => (
            <div key={g.group} className="al-side-group">
              <p className="al-sg"><T>{g.group}</T></p>
              {g.items.map((it) => (
                <button key={it.id} type="button" className="al-si" aria-current={view === it.id ? "page" : undefined} data-haptic onClick={() => go(it.id)}>
                  <Icon name={it.icon} size={17} />
                  <span><T>{it.label}</T></span>
                  {it.badge ? <span className={`al-sib${it.hot && it.badge > 0 ? " al-sib-hot" : ""}`}>{it.badge}</span> : null}
                </button>
              ))}
            </div>
          ))}
          <div className="al-side-group">
            <p className="al-sg"><T>{"KIMO helpers"}</T></p>
            <button type="button" className="al-si" data-haptic onClick={() => openPlan("work")}><Icon name="spark" size={17} /><span><T>{"Send a plan"}</T></span></button>
            {company.whatsapp && <a className="al-si" href={`https://wa.me/${company.whatsapp}`} target="_blank" rel="noopener"><Icon name="chat" size={17} /><span><T>{"Talk to KIMO"}</T></span><span className="al-live"><T>{"Live"}</T></span></a>}
          </div>
          <div className="al-plan">
            <strong><T>{"Journey plan"}</T></strong>
            <T vars={{ p: pct }}>{"Profile {p}%"}</T> · <T vars={{ n: stepsDone, t: steps.length }}>{"{n} of {t} steps"}</T>
            <div className="al-plan-bar"><i style={{ width: `${pct}%` }} /></div>
            {next ? <T vars={{ k: next.k }}>{"Next: {k}"}</T> : <T>{"All done — we'll be in touch"}</T>}
          </div>
        </aside>

        <div className="al-main" ref={scrollRef}>
          <div className="al-top">
            <button type="button" className="al-search" data-haptic onClick={() => goExplore("world")}>
              <Icon name="search" size={16} /><span><T>{"Search countries, trips, scholarships…"}</T></span>
            </button>
            <Link href="/" className="al-btn al-btn-ghost al-btn-sm al-site" onClick={() => { try { window.sessionStorage.setItem("kimo-in-account", "1"); } catch {} }}>
              <Icon name="arrow" size={13} className="rotate-180" /><span><T>{"Website"}</T></span>
            </Link>
            <div className="pt-user-menu" ref={userMenuRef}>
              <button type="button" className="pt-glass pt-user" data-haptic aria-haspopup="menu" aria-expanded={menuOpen} onClick={toggleMenu} aria-label={tx("Account menu")}>
                {savedPhoto ? (/* eslint-disable-next-line @next/next/no-img-element -- the person's own profile photo */ <img src={savedPhoto} alt="" className="pt-avatar-img" />) : <span className="pt-avatar-fallback">{initials}</span>}
                <span className="hidden leading-tight sm:block"><span className="block text-[14px] font-bold text-white">{p.full_name || user.email}</span><span className="block text-[12px] font-bold text-white/60"><T>{isStaff ? "Staff" : "Jobseeker"}</T></span></span>
                <Icon name="chevron" size={16} className={`pt-user-chev${menuOpen ? " pt-user-chev-open" : ""}`} />
              </button>
              {menuDrop}
            </div>
          </div>

          {view === "overview" ? (
            <>
              <div className="al-hello">
                <div>
                  <small>{dateLine} · {needYou > 0 ? (needYou === 1 ? tx("1 thing needs your attention") : tx("{n} things need your attention", { n: needYou })) : tx("You are all caught up")}</small>
                  <h1><T vars={{ n: first }}>{`${greet}, {n}`}</T></h1>
                </div>
                <div className="al-acts">
                  <button type="button" className="al-btn al-btn-ghost" data-haptic onClick={() => go("jobs")}><T>{"Explore jobs"}</T></button>
                  <button type="button" className="al-btn" data-haptic onClick={() => openPlan("work")}>+ <T>{"Send my plan"}</T></button>
                </div>
              </div>

              <div className="al-kpis">
                <div className="al-card al-kpi">
                  <div className="al-kpi-top"><span className="al-kl"><T>{"Profile"}</T></span><span className="al-ring" style={{ background: `conic-gradient(#1f5fae 0 ${pct}%, #e4ebf4 ${pct}% 100%)` }} aria-hidden /></div>
                  <span className="al-kv tnum">{pct}%</span>
                  <span className={`al-kd${pct < 100 ? " al-kd-warn" : ""}`}>{next ? <T>{next.k}</T> : <T>{"Profile complete"}</T>}</span>
                </div>
                <div className="al-card al-kpi">
                  <div className="al-kpi-top"><span className="al-kl"><T>{"Applications"}</T></span><span className="al-ki"><Icon name="doc" size={16} /></span></div>
                  <span className="al-kv tnum">{apps.items.length}</span>
                  <span className="al-kd">{apps.items.length === 0 ? <T>{"No application yet"}</T> : <T vars={{ o: openCount, f: offerCount }}>{"{o} open · {f} offer"}</T>}</span>
                </div>
                <div className="al-card al-kpi">
                  <div className="al-kpi-top"><span className="al-kl"><T>{"My requests"}</T></span><span className="al-ki"><Icon name="clock" size={16} /></span></div>
                  <span className="al-kv tnum">{mine.length}</span>
                  <span className={`al-kd${waiting > 0 ? " al-kd-warn" : ""}`}>{waiting > 0 ? <T vars={{ n: waiting }}>{"{n} waiting for KIMO"}</T> : <T>{"Nothing waiting"}</T>}</span>
                </div>
                <div className="al-card al-kpi">
                  <div className="al-kpi-top"><span className="al-kl"><T>{"Saved"}</T></span><span className="al-ki"><Icon name="heart" size={16} /></span></div>
                  <span className="al-kv tnum">{saved.length} <small><T>{"items"}</T></small></span>
                  <span className="al-kd"><T vars={{ c: countriesSaved, t: tripsSaved }}>{"{c} countries · {t} trips"}</T></span>
                </div>
              </div>

              <div className="al-cols">
                <section className="al-card">
                  <div className="al-kpi-top">
                    <div><h2 className="al-ct"><T>{"Your applications"}</T></h2><p className="al-sub"><T>{"Every job you applied to, and where it stands"}</T></p></div>
                    <button type="button" className="al-btn al-btn-ghost al-btn-sm" data-haptic onClick={() => go("applications")}><T>{"View all"}</T> <Icon name="arrow" size={13} /></button>
                  </div>
                  {apps.items.length === 0 ? (
                    <div className="al-blank">
                      <p><T>{"No application yet."}</T></p>
                      <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => go("jobs")}><T>{"Find a job"}</T></button>
                    </div>
                  ) : (
                    <div style={{ marginTop: ".45rem" }}>{apps.items.slice(0, 3).map((a) => <AppRow key={a.id} app={a} label={tx(APP_STATUS_TEXT[a.status] ?? a.status)} />)}</div>
                  )}
                </section>

                <section className="al-card">
                  <div className="al-adv">
                    <span className="al-adv-orb"><i><Icon name="spark" size={18} /></i></span>
                    <div><strong><T>{"Your KIMO advisor"}</T></strong><span><T>{"Replies come in Messages and My requests"}</T></span></div>
                  </div>
                  <div className="al-advstats">
                    <div><b className="tnum">{mine.length}</b><span><T>{"requests"}</T></span></div>
                    <div><b className="tnum">{replies.length}</b><span><T>{"replies"}</T></span></div>
                    <div><b className="tnum">{waiting}</b><span><T>{"waiting"}</T></span></div>
                  </div>
                  {replies[0] ? (
                    <>
                      <p className="al-ct" style={{ fontSize: ".78rem" }}><T>{"Latest reply"}</T></p>
                      <div className="al-okrow">
                        <span className="al-ric al-ric-gold"><Icon name="chat" size={16} /></span>
                        <p>{replies[0].reply && replies[0].reply.length > 110 ? `${replies[0].reply.slice(0, 110)}…` : replies[0].reply}<small>{replies[0].ref ?? `#${replies[0].id}`}{replies[0].replied_by ? ` · ${replies[0].replied_by}` : ""}{replies[0].replied_at ? ` · ${when(replies[0].replied_at)}` : ""}</small></p>
                        <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => go("requests")}><T>{"Open"}</T></button>
                      </div>
                    </>
                  ) : mine[0] ? (
                    <>
                      <p className="al-ct" style={{ fontSize: ".78rem" }}><T>{"Latest request"}</T></p>
                      <div className="al-okrow">
                        <span className="al-ric al-ric-gold"><Icon name="clock" size={16} /></span>
                        <p>{mine[0].ref ?? `#${mine[0].id}`} · {tx(PURPOSE[mine[0].purpose ?? mine[0].kind] ?? mine[0].kind)}<small>{tx(planStatusClientLabel(mine[0].status))} · {when(mine[0].created_at)}</small></p>
                        <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => go("requests")}><T>{"Open"}</T></button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="al-ct" style={{ fontSize: ".78rem" }}><T>{"Start here"}</T></p>
                      <div className="al-okrow">
                        <span className="al-ric al-ric-gold"><Icon name="doc" size={16} /></span>
                        <p><T>{"Tell KIMO what you want. An advisor replies in Messages."}</T></p>
                        <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => openPlan("work")}><T>{"Send my plan"}</T></button>
                      </div>
                    </>
                  )}
                </section>
              </div>

              <div className="al-cols al-cols-even">
                <section className="al-card">
                  <div className="al-kpi-top">
                    <div><h2 className="al-ct"><T>{"Journey plan"}</T></h2><p className="al-sub"><T vars={{ n: stepsDone, t: steps.length }}>{"{n} of {t} steps done · one step at a time"}</T></p></div>
                    <span className={`al-pill ${next ? "al-pill-work" : "al-pill-good"}`}><T>{next ? "On track" : "All done"}</T></span>
                  </div>
                  <div className="al-steps">
                    {steps.map((s, i) => (
                      <div key={s.k} className="al-step" data-done={s.ok || undefined} data-now={next?.k === s.k || undefined}>
                        <i>{s.ok ? <Icon name="check" size={11} strokeWidth={2.6} /> : i + 1}</i>
                        <span><T>{s.k}</T></span>
                      </div>
                    ))}
                  </div>
                  {next && (
                    <button type="button" className="al-btn al-btn-sm" style={{ marginTop: ".75rem" }} data-haptic onClick={() => next.k.startsWith("Send") ? openPlan("work") : go("profile")}>
                      <T>{"Continue"}</T> <Icon name="arrow" size={13} />
                    </button>
                  )}
                </section>

                <section className="al-card">
                  <div className="al-kpi-top">
                    <div><h2 className="al-ct"><T>{"My requests"}</T></h2><p className="al-sub"><T>{"Plans and questions you sent to KIMO"}</T></p></div>
                    <button type="button" className="al-btn al-btn-ghost al-btn-sm" data-haptic onClick={() => go("requests")}><T>{"View all"}</T> <Icon name="arrow" size={13} /></button>
                  </div>
                  {mine.length === 0 ? (
                    <div className="al-blank">
                      <p><T>{"No request yet."}</T></p>
                      <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => openPlan("work")}><T>{"Send my plan"}</T></button>
                    </div>
                  ) : mine.slice(0, 2).map((r) => <ReqBlock key={r.id} r={r} />)}
                </section>
              </div>

              <section className="al-card">
                <div className="al-kpi-top">
                  <div><h2 className="al-ct"><T>{"KIMO helpers"}</T></h2><p className="al-sub"><T>{"Short links to the things you do most"}</T></p></div>
                  <div className="al-acts">
                    <button type="button" className="al-btn al-btn-sm" data-haptic onClick={() => openPlan("work")}><T>{"Send my plan"}</T></button>
                  </div>
                </div>
                <div className="al-help">
                  {helpers.map((h) => {
                    const inner = (
                      <>
                        <span className={`al-ric al-ric-${h.color}`}><Icon name={h.icon} size={17} /></span>
                        <div className="al-rmid"><strong><T>{h.title}</T></strong><span><T>{h.desc}</T></span></div>
                        <Icon name="chevron" size={15} className="al-hcar" />
                      </>
                    );
                    return h.href
                      ? <a key={h.id} className="al-hcard" href={h.href} target="_blank" rel="noopener">{inner}</a>
                      : <button key={h.id} type="button" className="al-hcard" data-haptic onClick={h.act}>{inner}</button>;
                  })}
                </div>
              </section>
            </>
          ) : (
            <div className="al-room" key={view}>{room}</div>
          )}
        </div>
      </div>
      {planSheet}
    </div>
  );
}
