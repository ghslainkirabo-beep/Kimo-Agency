/** Strict rules for a jobseeker profile. One source of truth for the profile form,
 *  the apply sheet and the completeness score. The database copies the same rules
 *  (migration 0024) and blocks an application unless the profile passes them.
 *  A profile with rules_version below PROFILE_RULES_VERSION must be checked and
 *  saved again before the person can apply. */

export const PROFILE_RULES_VERSION = 2;
export const PROFILE_MIN_SCORE = 85;

export const PROFILE_GOALS = ["job-rw", "work-rw", "study-rw", "live-rw", "work-abroad", "study-abroad", "live-abroad"] as const;
export const PROFILE_LANGS = ["English", "French", "Kinyarwanda", "Swahili", "German", "Arabic"] as const;
export const PROFILE_EDU = ["Secondary school", "Diploma (A1)", "Bachelor's degree", "Master's degree", "Doctorate"] as const;
export const PROFILE_EXP = ["No experience yet", "Less than 1 year", "1–3 years", "3–5 years", "More than 5 years"] as const;
export const PROFILE_COUNTRIES = ["ca", "us", "gb", "fr", "de", "be", "pl", "mt", "cy", "tr", "ae", "qa", "my", "mu", "cn", "au"] as const;
export const PROFILE_DOC_KINDS = ["CV", "Certificate", "Diploma", "Other"] as const;
export const PROFILE_GENDERS = ["female", "male", "other", "prefer_not_to_say"] as const;

export type ProfileDoc = { id?: string; kind?: string; name?: string; url?: string; addedAt?: string };
export type ProfileEdu = { id?: string; institution?: string; degree?: string; field?: string; yearFrom?: string; yearTo?: string; grade?: string };
export type ProfileWork = { id?: string; employer?: string; title?: string; from?: string; to?: string; description?: string; current?: boolean };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const inList = (v: string, allowed: readonly string[]) => allowed.includes(v);

/** Phone digits without spaces, dots, dashes or brackets. */
export const normPhone = (v: unknown) => str(v).replace(/[\s\-().]/g, "");

/** Rwanda mobile (07…, 2507…, +2507…) or any international number with a + and 8–15 digits. */
export function phoneOk(v: unknown): boolean {
  const s = normPhone(v);
  if (/^0[23789]\d{8}$/.test(s)) return true;
  if (/^(?:\+?250)[23789]\d{8}$/.test(s)) return true;
  return /^\+[1-9]\d{7,14}$/.test(s);
}

/** 3–120 characters, letters only (with accents, spaces, apostrophe, hyphen, dot), at least two words. */
export function fullNameOk(v: unknown): boolean {
  const s = str(v);
  if (s.length < 3 || s.length > 120) return false;
  if (!/^[\p{L}][\p{L}\p{M}' .-]*$/u.test(s)) return false;
  return s.split(/\s+/).filter(Boolean).length >= 2;
}

export function fieldOk(v: unknown): boolean {
  const s = str(v);
  if (s.length < 2 || s.length > 80) return false;
  return /^[\p{L}\p{N}][\p{L}\p{N}\p{M} &/(),.+-]*$/u.test(s);
}

export function aboutOk(v: unknown): boolean {
  const s = str(v);
  return s.length >= 20 && s.length <= 1200;
}

const maxYear = () => new Date().getFullYear() + 5;

/** YYYY-MM, from 2020-01 up to five years ahead. */
export function availableOk(v: unknown): boolean {
  const s = str(v);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) return false;
  return s >= "2020-01" && s <= `${maxYear()}-12`;
}

export function urlOk(v: unknown): boolean {
  return /^https?:\/\/\S+\.\S+/.test(str(v));
}

export function docOk(d: unknown): boolean {
  if (!d || typeof d !== "object") return false;
  const x = d as ProfileDoc;
  const kind = str(x.kind);
  if (!inList(kind, PROFILE_DOC_KINDS)) return false;
  if (!urlOk(x.url)) return false;
  if (kind === "Other" && str(x.name).length < 2) return false;
  return str(x.name).length <= 160;
}

/** A CV counts only when the file is uploaded to KIMO storage. */
export function hasUploadedCv(docs: unknown): boolean {
  return Array.isArray(docs) && docs.some((d) => docOk(d) && str((d as ProfileDoc).kind) === "CV");
}

const yearOk = (v: string) => {
  if (!v) return true;
  if (!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(v)) return false;
  const y = Number(v.slice(0, 4));
  return y >= 1950 && y <= maxYear();
};
const spanOk = (from: string, to: string, current?: boolean) => {
  if (!yearOk(from) || (!current && !yearOk(to))) return false;
  if (from && to && !current && to < from) return false;
  return true;
};

export function eduRecordOk(r: unknown): boolean {
  if (!r || typeof r !== "object") return false;
  const x = r as ProfileEdu;
  if (str(x.institution).length < 2 || str(x.institution).length > 120) return false;
  if (str(x.degree).length > 80 || str(x.field).length > 80 || str(x.grade).length > 40) return false;
  return spanOk(str(x.yearFrom), str(x.yearTo));
}

export function workRecordOk(r: unknown): boolean {
  if (!r || typeof r !== "object") return false;
  const x = r as ProfileWork;
  if (str(x.title).length < 2 || str(x.title).length > 100) return false;
  if (str(x.employer).length < 2 || str(x.employer).length > 120) return false;
  if (str(x.description).length > 1000) return false;
  return spanOk(str(x.from), str(x.to), !!x.current);
}

type ProfileLike = Record<string, unknown>;
type Details = { docs?: unknown; extra?: unknown; edu?: unknown; work?: unknown };

export type ProfileItemKey =
  | "full_name" | "phone" | "field" | "photo" | "goals" | "countries" | "languages"
  | "education" | "experience" | "available" | "cv" | "about" | "consent";

export type ProfileItem = { key: ProfileItemKey; step: number; label: string; pts: number; done: boolean };

export type ProfileCheck = {
  score: number;
  band: "red" | "purple" | "navy" | "creamy" | "green";
  color: string;
  label: string;
  /** Score is 85% or more, the CV is uploaded and consent is given. */
  ready: boolean;
  cv: boolean;
  items: ProfileItem[];
  missing: ProfileItem[];
  /** Human-readable problems with filled values (empty = every value is valid). */
  errors: string[];
};

/** Check every profile value and compute the score. Only valid values add points. */
export function evaluateProfile(p: ProfileLike | null | undefined): ProfileCheck {
  const row = p ?? {};
  const details: Details = row.details && typeof row.details === "object" && !Array.isArray(row.details) ? (row.details as Details) : {};
  const docs = Array.isArray(details.docs) ? details.docs : [];
  const extra = details.extra && typeof details.extra === "object" && !Array.isArray(details.extra) ? (details.extra as Record<string, unknown>) : {};
  const edu = Array.isArray(details.edu) ? details.edu : [];
  const work = Array.isArray(details.work) ? details.work : [];

  const goals = list(row.goals);
  const countries = list(row.countries);
  const languages = list(row.languages);
  const gender = str(row.gender);
  const skills = list(extra.skills);

  const nameDone = fullNameOk(row.full_name);
  const phoneDone = phoneOk(row.phone);
  const fieldDone = fieldOk(row.field);
  const photoDone = urlOk(row.avatar_url);
  const goalsDone = goals.length > 0 && goals.length <= 6 && goals.every((g) => inList(g, PROFILE_GOALS));
  const countriesDone = countries.length > 0 && countries.length <= 5 && countries.every((c) => inList(c, PROFILE_COUNTRIES));
  const langsDone = languages.length > 0 && languages.length <= 8 && languages.every((l) => inList(l, PROFILE_LANGS));
  const eduDone = inList(str(row.education), PROFILE_EDU);
  const expDone = inList(str(row.experience), PROFILE_EXP);
  const availDone = availableOk(row.available);
  const cvDone = hasUploadedCv(docs);
  const aboutDone = aboutOk(row.about);
  const consentDone = !!row.consent_at;

  const items: ProfileItem[] = [
    { key: "full_name", step: 0, label: "Full name", pts: 10, done: nameDone },
    { key: "phone", step: 0, label: "Phone (WhatsApp)", pts: 10, done: phoneDone },
    { key: "field", step: 0, label: "Work or studies you want", pts: 8, done: fieldDone },
    { key: "photo", step: 0, label: "Profile photo", pts: 5, done: photoDone },
    { key: "goals", step: 1, label: "What I want", pts: 10, done: goalsDone },
    { key: "countries", step: 1, label: "Countries", pts: 8, done: countriesDone },
    { key: "languages", step: 2, label: "Languages I speak", pts: 8, done: langsDone },
    { key: "education", step: 3, label: "Education", pts: 8, done: eduDone },
    { key: "experience", step: 3, label: "Experience", pts: 8, done: expDone },
    { key: "available", step: 3, label: "Available from", pts: 8, done: availDone },
    { key: "cv", step: 4, label: "CV uploaded (required)", pts: 0, done: cvDone },
    { key: "about", step: 5, label: "About me (20 characters or more)", pts: 10, done: aboutDone },
    { key: "consent", step: 5, label: "Privacy consent", pts: 7, done: consentDone },
  ];

  const score = Math.min(100, items.reduce((n, i) => n + (i.done ? i.pts : 0), 0));
  let band: ProfileCheck["band"]; let color: string;
  if (score < 50) { band = "red"; color = "#dc2626"; }
  else if (score < 65) { band = "purple"; color = "#7c3aed"; }
  else if (score < 75) { band = "navy"; color = "#03203D"; }
  else if (score < 85) { band = "creamy"; color = "#7aa8c7"; }
  else { band = "green"; color = "#16a34a"; }

  // Filled values that break the rules. Empty values are not errors; they only lose points.
  const errors: string[] = [];
  if (str(row.full_name) && !nameDone) errors.push("Full name: use your real first and last name, letters only.");
  if (str(row.phone) && !phoneDone) errors.push("Phone: use a real number, for example 078… or +250 78….");
  if (str(row.field) && !fieldDone) errors.push("Work or studies you want: 2–80 letters.");
  if (str(row.about) && !aboutDone) errors.push("About me: write 20–1200 characters.");
  if (str(row.available) && !availDone) errors.push("Available from: choose a month from 2020 to five years ahead.");
  if (str(row.education) && !eduDone) errors.push("Education: choose one of the listed levels.");
  if (str(row.experience) && !expDone) errors.push("Experience: choose one of the listed ranges.");
  if (gender && !inList(gender, PROFILE_GENDERS)) errors.push("Gender: choose one of the listed options.");
  if (goals.some((g) => !inList(g, PROFILE_GOALS))) errors.push("What I want: choose only the listed options.");
  if (countries.some((c) => !inList(c, PROFILE_COUNTRIES))) errors.push("Countries: choose only the listed countries.");
  if (languages.some((l) => !inList(l, PROFILE_LANGS))) errors.push("Languages: choose only the listed languages.");
  if (skills.length > 20 || skills.some((s) => s.length < 1 || s.length > 40)) errors.push("Skills: up to 20 skills, each 40 characters or fewer.");
  if (str(extra.city).length > 80) errors.push("City or district: 80 characters or fewer.");
  if (str(extra.salaryExpect).length > 60) errors.push("Salary expectation: 60 characters or fewer.");
  if (docs.some((d) => !docOk(d))) errors.push("Documents: every document needs a file uploaded and a valid type.");
  if (edu.some((e) => !eduRecordOk(e))) errors.push("Education history: check the school, degree and years.");
  if (work.some((w) => !workRecordOk(w))) errors.push("Work experience: check the job title, employer and dates.");

  const ready = score >= PROFILE_MIN_SCORE && cvDone && consentDone && errors.length === 0;
  return { score, band, color, label: `${score}%`, ready, cv: cvDone, items, missing: items.filter((i) => !i.done), errors };
}

/** True when the saved account row passed the strict rules and was saved under the current version. */
export function profileReadyForApply(row: ProfileLike | null | undefined, version?: unknown): boolean {
  if (!row) return false;
  const v = version ?? row.rules_version;
  if ((Number(v) || 0) < PROFILE_RULES_VERSION) return false;
  return evaluateProfile(row).ready;
}
