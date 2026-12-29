import type { Job } from "@/lib/jobs";

/** Who may apply: female only, male only, or everyone. */
export type JobGender = "everyone" | "male" | "female";

/** The facts the posting form writes inside the job text. */
export type JobMeta = {
  benefits: string[];
  employment: string[];
  workplace: string | null;
  fixedApplicants: number | null;
  gender: JobGender;
  experience: string | null;
  district: string | null;
  sector: string | null;
};

/** Everything the posting form keeps inside the job text. */
export type JobDetails = JobMeta & {
  requirements: string[]; responsibilities: string[]; skills: string[];
  qualifications: string[]; documents: string[]; mandatory: string[];
  tips: string[];
};

const splitList = (value: string) => value.split(",").map((s) => s.trim()).filter(Boolean);

/** Read one "Label: value." part from the job text. */
function field(requirements: string, ...labels: string[]): string {
  for (const label of labels) {
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = requirements.match(new RegExp(`(?:^| )${esc}: (.*?)\\.(?: |$)`));
    if (m) return m[1].trim();
  }
  return "";
}

/** The words the posting form uses for the gender choice. */
export function genderWord(gender: JobGender): string {
  return gender === "female" ? "Female only" : gender === "male" ? "Male only" : "Everyone";
}

/** Read the flags a job card shows: benefits, employment, workplace, fixed applicants, gender. */
export function parseJobMeta(requirements?: string | null): JobMeta {
  const text = (requirements ?? "").trim();
  const empty: JobMeta = { benefits: [], employment: [], workplace: null, fixedApplicants: null, gender: "everyone", experience: null, district: null, sector: null };
  if (!text) return empty;
  const genderText = field(text, "Gender", "Gender allowed to apply");
  const gender: JobGender = /female|woman|women/i.test(genderText) ? "female" : /male|man\b|men\b/i.test(genderText) ? "male" : "everyone";
  const fixed = field(text, "Fixed applicants").replace(/[^\d]/g, "");
  return {
    benefits: splitList(field(text, "Benefits")),
    employment: splitList(field(text, "Employment", "Employment type", "Job type")),
    workplace: field(text, "Workplace", "Workplace type", "Type of workplace") || null,
    fixedApplicants: fixed ? Math.max(1, parseInt(fixed, 10)) : null,
    gender,
    experience: field(text, "Experience required", "Experience") || null,
    district: field(text, "District") || null,
    sector: field(text, "Sector") || null,
  };
}

/** Read every part of the job text (used by the card, the detail sheet and the edit form). */
export function parseJobDetails(requirements?: string | null): JobDetails {
  const text = (requirements ?? "").trim();
  const base: JobDetails = {
    ...parseJobMeta(requirements),
    requirements: [], responsibilities: [], skills: [], qualifications: [],
    documents: [], mandatory: [], tips: [],
  };
  if (!text) return base;
  return {
    ...base,
    requirements: splitList(field(text, "Requirements")),
    responsibilities: splitList(field(text, "Responsibilities")),
    skills: splitList(field(text, "Skills")),
    qualifications: splitList(field(text, "Qualifications")),
    documents: splitList(field(text, "Documents").replace(/\s*\(mandatory where marked\)/i, "")),
    mandatory: splitList(field(text, "Mandatory documents")),
    tips: splitList(field(text, "Requested tips")),
  };
}

/** Public name of the job poster. A staff personal name never shows on the site. */
export function publicEmployer(job: Pick<Job, "employer"> & Partial<Pick<Job, "posted_by" | "checked_by">>): string {
  const name = (job.employer ?? "").trim();
  const staff = [job.posted_by, job.checked_by].map((x) => (x ?? "").trim().toLowerCase()).filter(Boolean);
  if (!name || staff.includes(name.toLowerCase())) return "KIMO staff";
  return name;
}

/** Extra facts for jobs abroad, saved in the job text as "Label: value." */
export const ABROAD_FIELDS = { period: "Pay period", length: "Contract length", costs: "Costs to applicant", level: "Language level", hours: "Working hours", daysOff: "Days off", confirmed: "Employer confirmed" } as const;
export type AbroadExtra = Record<keyof typeof ABROAD_FIELDS, string>;
export function parseAbroad(requirements?: string | null): AbroadExtra {
  const text = (requirements ?? "").trim();
  return Object.fromEntries(Object.entries(ABROAD_FIELDS).map(([k, label]) => [k, field(text, label)])) as AbroadExtra;
}
