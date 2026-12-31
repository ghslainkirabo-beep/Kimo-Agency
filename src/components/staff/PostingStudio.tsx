"use client";
import { useState, useEffect, useRef, type FormEvent, type ChangeEvent } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { supa } from "@/lib/supabase";
import { destinations } from "@/content/site";
import { jobPhotos, timeLeft, useNow, type Job } from "@/lib/jobs";
import { parseJobDetails } from "@/lib/jobDetails";
import { ABROAD_FIELDS, parseAbroad, type AbroadExtra } from "@/lib/jobDetails";
import { JobCard } from "@/components/jobs/JobCard";
import { seedJobs } from "@/content/jobs";
import { type StaffData } from "./data";
import { RWANDA_DISTRICTS, sectorsOf } from "@/lib/rwanda";
import { loadGsap } from "@/lib/gsap";

const MAIN = [
  { id: "jobs", label: "Jobs & gigs" },
  { id: "abroad", label: "Abroad" },
  { id: "freights", label: "Freights" },
  { id: "trips", label: "Trips" },
] as const;

const STATUS = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "urgent", label: "Urgent" },
  { id: "closed", label: "Closed" },
] as const;

const COUNTRIES = [{ code: "rw", country: "Rwanda" }, ...destinations.map((d) => ({ code: d.code, country: d.country }))];

const CATEGORIES = [
  "Hospitality", "Information technology", "Surveying", "Finance", "Healthcare", "Education", "Childcare",
  "Construction", "Agriculture", "Logistics", "Customer service", "Administration", "Engineering",
  "Marketing", "Legal", "Tourism", "Other",
];

const NO_EXTRA: AbroadExtra = { period: "", length: "", costs: "", level: "", hours: "", daysOff: "", confirmed: "" };
const CURRENCIES = ["RWF", "USD", "EUR", "AED", "QAR", "SAR"];

const QUALS = [
  "Secondary school", "TVET certificate", "Diploma", "Bachelor's degree", "Master's degree", "Doctorate",
  "Professional certificate", "No qualification needed",
];

const DOCS = ["CV", "ID / passport", "Certificate", "Diploma", "Degree", "References", "Cover letter", "Police clearance", "Medical certificate"];

const BENEFITS = ["Meals", "Uniform", "Transport", "Housing", "Medical insurance", "Performance bonus", "Training", "Phone / EBM", "Tips allowed"];

const EMP_TYPES = ["Full time", "Part time", "Contract", "Temporary", "Internship"];

const EXPERIENCE = ["Under 1 year", "1 to 2 years", "3 years", "5 years", "More than 5 years"];

const GENDERS = ["Everyone", "Male only", "Female only"];

const WORKPLACES = ["Restaurant", "Motel / Hotel", "Bar", "Salon", "Company", "Shop / Supermarket", "Office", "Guest house", "School", "Hospital / Clinic", "Warehouse", "Factory", "Construction site", "Farm", "Family home", "Other"];

const REQ_OPTS = ["Experience 1+ yr", "Experience 3+ yr", "Driver's licence", "Work permit"];

const RESP_OPTS = ["Customer service", "Cleaning", "Cooking", "Driving", "Teaching", "Sales", "Administration", "IT support", "Security", "Warehouse work", "Caregiving", "Construction"];

const SKILL_OPTS = ["Communication", "Teamwork", "Problem solving", "Time management", "Computer literacy", "Physical stamina", "Attention to detail", "Leadership", "Languages", "Driving"];

type Tpl = { requirements: string[]; responsibilities: string[]; skills: string[]; about: string };

const TPL: Record<string, Tpl> = {
  Waiter: {
    requirements: ["Customer service & communication", "Physical stamina & pace", "Hygiene & grooming", "Basic math & order handling", "Schedule & work eligibility"],
    responsibilities: ["Guest Service", "Orders & Menu Knowledge", "Food & Drink Delivery", "Payments & Billing", "Dining Area Upkeep", "Problem Solving"],
    skills: ["Friendly communication, active listening, and strong customer service instincts", "Ability to stay calm, organized, and fast-paced during busy rushes", "Comfort using POS ordering systems and handling basic math and cash transactions", "Physical stamina for standing and carrying trays over shifts", "Flexibility to work evenings, weekends, and holidays"],
    about: "Greets guests, takes food and drink orders, and serves meals while keeping tables running smoothly.",
  },
  Waitress: {
    requirements: ["Customer service & communication", "Physical stamina & pace", "Hygiene & grooming", "Basic math & order handling", "Schedule & work eligibility"],
    responsibilities: ["Guest Service", "Orders & Menu Knowledge", "Food & Drink Delivery", "Payments & Billing", "Dining Area Upkeep", "Problem Solving"],
    skills: ["Friendly communication, active listening, and strong customer service instincts", "Ability to stay calm, organized, and fast-paced during busy rushes", "Comfort using POS ordering systems and handling basic math and cash transactions", "Physical stamina for standing and carrying trays over shifts", "Flexibility to work evenings, weekends, and holidays"],
    about: "Greets guests, takes food and drink orders, and serves meals while keeping tables running smoothly.",
  },
  Cook: {
    requirements: ["Food safety & hygiene", "Menu preparation", "Kitchen stamina", "Time management", "Team coordination"],
    responsibilities: ["Menu Preparation", "Food Safety & Hygiene", "Cooking & Plating", "Stock & Inventory", "Kitchen Cleaning", "Team Coordination"],
    skills: ["Strong knowledge of food preparation, cooking techniques, and kitchen safety", "Ability to work under pressure and manage multiple orders", "Attention to hygiene, cleanliness, and food quality", "Physical stamina for long shifts on your feet", "Teamwork and clear communication in a busy kitchen"],
    about: "Prepares meals, keeps the kitchen clean and safe, and delivers quality food on time.",
  },
  Cleaner: {
    requirements: ["Attention to detail", "Physical stamina", "Hygiene standards", "Reliability", "Time management"],
    responsibilities: ["Cleaning & Sanitising", "Restocking Supplies", "Waste Disposal", "Reporting Issues", "Following Schedules"],
    skills: ["Thoroughness and attention to detail in cleaning tasks", "Physical stamina for bending, lifting, and standing", "Knowledge of cleaning products and safety", "Reliability and punctuality", "Ability to work independently with minimal supervision"],
    about: "Keeps spaces clean, safe, and welcoming for staff and visitors.",
  },
  Driver: {
    requirements: ["Valid driving licence", "Road safety awareness", "Vehicle care", "Punctuality", "Communication"],
    responsibilities: ["Safe Driving", "Vehicle Maintenance", "Route Planning", "Passenger / Cargo Care", "Record Keeping"],
    skills: ["Valid driving licence and clean driving record", "Knowledge of traffic rules and defensive driving", "Basic vehicle maintenance and inspection", "Punctuality and reliability", "Good communication and customer service"],
    about: "Drives safely, keeps the vehicle in good condition, and transports people or goods on time.",
  },
  Nurse: {
    requirements: ["Nursing qualification", "Patient care", "Medical knowledge", "Empathy", "Confidentiality"],
    responsibilities: ["Patient Assessment", "Medication Administration", "Care Planning", "Health Education", "Record Keeping", "Emergency Response"],
    skills: ["Qualified nursing credential and clinical knowledge", "Compassion and strong patient communication", "Attention to detail in medication and records", "Ability to work under pressure in emergencies", "Team collaboration with doctors and staff"],
    about: "Provides patient care, supports treatment plans, and promotes health and recovery.",
  },
  Teacher: {
    requirements: ["Teaching qualification", "Subject knowledge", "Classroom management", "Communication", "Patience"],
    responsibilities: ["Lesson Planning", "Classroom Instruction", "Student Assessment", "Parent Communication", "Classroom Management"],
    skills: ["Strong subject knowledge and teaching methods", "Clear and engaging communication", "Classroom management and student motivation", "Patience and adaptability", "Organisation and planning"],
    about: "Plans lessons, teaches clearly, and supports students to learn and grow.",
  },
  "IT Technician": {
    requirements: ["IT qualification", "Hardware & software support", "Troubleshooting", "Networking basics", "Customer service"],
    responsibilities: ["Technical Support", "Hardware Maintenance", "Software Installation", "Network Troubleshooting", "User Training", "Documentation"],
    skills: ["Hands-on experience with hardware, software, and networks", "Strong problem-solving and troubleshooting", "Clear communication with non-technical users", "Organisation and documentation", "Ability to prioritise and work under pressure"],
    about: "Supports users, fixes technical issues, and keeps systems running reliably.",
  },
  Accountant: {
    requirements: ["Accounting qualification", "Numeracy", "Attention to detail", "Software skills", "Confidentiality"],
    responsibilities: ["Bookkeeping", "Financial Reporting", "Payroll", "Tax Compliance", "Budgeting", "Audit Support"],
    skills: ["Strong numeracy and attention to detail", "Knowledge of accounting principles and software", "Organisation and time management", "Confidentiality and integrity", "Clear reporting and communication"],
    about: "Manages financial records, reports, and compliance with accuracy.",
  },
  "Security guard": {
    requirements: ["Security training", "Physical fitness", "Vigilance", "Communication", "Integrity"],
    responsibilities: ["Patrol & Monitoring", "Access Control", "Incident Reporting", "Emergency Response", "Log Keeping"],
    skills: ["Vigilance and attention to surroundings", "Physical fitness and stamina", "Clear communication and reporting", "Integrity and reliability", "Calm response in emergencies"],
    about: "Protects people and property through vigilance and quick response.",
  },
  "Sales officer": {
    requirements: ["Sales experience", "Communication", "Negotiation", "Target-driven", "Customer service"],
    responsibilities: ["Lead Generation", "Client Meetings", "Product Presentation", "Closing Sales", "After-sales Support", "Reporting"],
    skills: ["Strong communication and persuasion", "Negotiation and closing skills", "Customer-focused attitude", "Organisation and target management", "Resilience and motivation"],
    about: "Finds customers, presents products, and closes sales to meet targets.",
  },
  "Warehouse worker": {
    requirements: ["Physical stamina", "Attention to detail", "Teamwork", "Safety awareness", "Reliability"],
    responsibilities: ["Loading & Unloading", "Stock Organisation", "Inventory Counts", "Safety Compliance", "Equipment Handling"],
    skills: ["Physical stamina for lifting and moving goods", "Attention to detail in stock and labels", "Teamwork and communication", "Safety awareness and compliance", "Reliability and punctuality"],
    about: "Handles goods, keeps stock organised, and maintains a safe warehouse.",
  },
  "Hotel staff": {
    requirements: ["Hospitality training", "Customer service", "Communication", "Presentation", "Teamwork"],
    responsibilities: ["Guest Welcome", "Room Service", "Housekeeping Support", "Complaint Handling", "Team Coordination"],
    skills: ["Warm and professional guest interaction", "Attention to presentation and cleanliness", "Communication across languages where possible", "Teamwork and flexibility", "Problem solving and calm under pressure"],
    about: "Welcomes guests and delivers friendly, reliable hotel service.",
  },
  "Construction worker": {
    requirements: ["Physical fitness", "Safety awareness", "Tool handling", "Teamwork", "Reliability"],
    responsibilities: ["Site Preparation", "Material Handling", "Tool Operation", "Safety Compliance", "Task Execution"],
    skills: ["Physical strength and stamina", "Knowledge of construction tools and safety", "Teamwork and following instructions", "Reliability and punctuality", "Attention to safety and detail"],
    about: "Supports construction work safely and efficiently on site.",
  },
  Dentist: {
    requirements: ["Dental degree or equivalent", "Professional registration / licence", "Clinical experience", "Patient care", "Hygiene & infection control"],
    responsibilities: ["Patient Assessment", "Dental Procedures", "Treatment Planning", "Infection Control", "Record Keeping", "Patient Education"],
    skills: ["Clinical dental skills and procedures", "Patient communication and empathy", "Attention to detail and precision", "Knowledge of infection control standards", "Ability to work under pressure"],
    about: "Examines, diagnoses and treats dental conditions, and helps patients keep healthy teeth and gums.",
  },
  Doctor: {
    requirements: ["Medical degree", "Medical council registration", "Clinical experience", "Patient care", "Confidentiality"],
    responsibilities: ["Patient Diagnosis", "Treatment Planning", "Prescription & Medication", "Health Education", "Record Keeping", "Emergency Response"],
    skills: ["Medical knowledge and diagnosis", "Patient communication and empathy", "Attention to detail in records", "Calm response in emergencies", "Team collaboration"],
    about: "Diagnoses and treats illness, and promotes patient health and recovery.",
  },
  Nanny: {
    requirements: ["Childcare experience", "First aid knowledge", "Patience", "Reliability", "Communication"],
    responsibilities: ["Child Supervision", "Meal Preparation", "Hygiene & Safety", "Learning Support", "Household Help", "Parent Communication"],
    skills: ["Warmth and patience with children", "Safety awareness and first aid", "Meal preparation and hygiene", "Organisation and routine", "Clear communication with parents"],
    about: "Cares for children, keeps them safe and supports their daily routine and learning.",
  },
  "Software developer": {
    requirements: ["Relevant degree or equivalent experience", "Programming skills", "Problem solving", "Teamwork", "Communication"],
    responsibilities: ["Software Development", "Code Review", "Testing & Debugging", "Documentation", "Collaboration"],
    skills: ["Proficiency in one or more programming languages", "Analytical thinking and problem solving", "Version control (Git)", "Attention to detail", "Ability to learn new technologies"],
    about: "Designs, builds and maintains software to meet user and business needs.",
  },
  "Electrician": {
    requirements: ["Trade certificate or equivalent", "Electrical safety knowledge", "Hands-on experience", "Problem solving", "Reliability"],
    responsibilities: ["Installation", "Maintenance & Repair", "Safety Inspection", "Troubleshooting", "Documentation"],
    skills: ["Electrical installation and repair", "Reading wiring diagrams", "Safety and compliance awareness", "Problem solving", "Physical stamina"],
    about: "Installs, maintains and repairs electrical systems safely and reliably.",
  },
  "Plumber": {
    requirements: ["Trade certificate or equivalent", "Plumbing experience", "Problem solving", "Physical fitness", "Reliability"],
    responsibilities: ["Pipe Installation", "Leak Repair", "Fixture Fitting", "Maintenance", "Customer Service"],
    skills: ["Pipe fitting and repair", "Reading blueprints", "Troubleshooting", "Physical stamina", "Customer communication"],
    about: "Installs and repairs water, drainage and heating systems.",
  },
  "Cashier": {
    requirements: ["Basic numeracy", "Customer service", "Attention to detail", "Reliability", "Communication"],
    responsibilities: ["Transaction Handling", "Customer Service", "Cash Reconciliation", "Stock Support", "Record Keeping"],
    skills: ["Accuracy with money and numbers", "Friendly customer interaction", "Attention to detail", "Honesty and reliability", "Basic computer use"],
    about: "Handles payments and supports customers at the point of sale.",
  },
  "Receptionist": {
    requirements: ["Communication skills", "Organisation", "Customer service", "Computer literacy", "Professionalism"],
    responsibilities: ["Greeting Visitors", "Phone & Email Handling", "Appointment Scheduling", "Record Keeping", "Administrative Support"],
    skills: ["Clear and polite communication", "Organisation and multitasking", "Basic office software", "Customer service", "Attention to detail"],
    about: "Welcomes visitors and supports front-desk and office operations.",
  },
  "Marketing officer": {
    requirements: ["Marketing knowledge", "Communication", "Creativity", "Analytical thinking", "Teamwork"],
    responsibilities: ["Campaign Planning", "Content Creation", "Market Research", "Performance Tracking", "Brand Promotion"],
    skills: ["Communication and copywriting", "Digital marketing tools", "Data analysis", "Creativity", "Project management"],
    about: "Plans and runs marketing activities to grow awareness and sales.",
  },
  "Human resources officer": {
    requirements: ["HR knowledge", "Communication", "Confidentiality", "Organisation", "Problem solving"],
    responsibilities: ["Recruitment", "Employee Records", "Onboarding", "Policy Support", "Communication"],
    skills: ["Interpersonal communication", "Confidentiality and discretion", "Organisation", "Basic labour law awareness", "Problem solving"],
    about: "Supports hiring, employee records and workplace policies.",
  },
};

// Resolve a template for any job title: exact, then case-insensitive, then keyword match, then a generic fallback.
function resolveTpl(title: string): Tpl | null {
  const t = (title || "").trim();
  if (t.length < 3) return null;
  if (TPL[t]) return TPL[t];
  const lower = t.toLowerCase();
  for (const k of Object.keys(TPL)) {
    if (k.toLowerCase() === lower) return TPL[k];
  }
  for (const k of Object.keys(TPL)) {
    const kl = k.toLowerCase();
    if (lower.includes(kl) || kl.includes(lower)) return TPL[k];
  }
  // keyword family match
  const families: Array<[RegExp, string]> = [
    [/nurs|doctor|dentist|medic|clinic|health/i, "Nurse"],
    [/teach|lectur|instructor/i, "Teacher"],
    [/cook|chef|kitchen/i, "Cook"],
    [/clean|housekeep/i, "Cleaner"],
    [/driver|chauffeur/i, "Driver"],
    [/guard|security/i, "Security guard"],
    [/account|finance/i, "Accountant"],
    [/sales|marketing/i, "Sales officer"],
    [/warehouse/i, "Warehouse worker"],
    [/hotel|hospitality/i, "Hotel staff"],
    [/construct|builder|mason/i, "Construction worker"],
    [/it |tech|developer|programmer|software/i, "IT Technician"],
    [/waiter|waitress|barista/i, "Waiter"],
    [/nanny|babysit|childcare/i, "Nanny"],
  ];
  for (const [re, key] of families) {
    if (re.test(t) && TPL[key]) return TPL[key];
  }
  // generic fallback built from the title
  return {
    requirements: ["Relevant experience", "Good communication", "Reliability", "Teamwork", "Attention to detail"],
    responsibilities: ["Core Duties", "Planning & Execution", "Quality & Safety", "Record Keeping", "Team Coordination"],
    skills: ["Role-specific knowledge and skills", "Communication and teamwork", "Problem solving", "Time management", "Attention to detail"],
    about: `We are looking for a ${t} to join our team and contribute to our goals.`,
  };
}

export function PostingStudio({ d, reload }: { d: StaffData; reload: () => void }) {
  const tx = useT();
  const now = useNow();
  const [main, setMain] = useState<string>("jobs");
  const [status, setStatus] = useState<string>("all");
  const [posting, setPosting] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // form state
  const [part, setPart] = useState(1);
  const [title, setTitle] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [category, setCategory] = useState("");
  const [empTypes, setEmpTypes] = useState<string[]>([]);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [currency, setCurrency] = useState("RWF");
  const [country, setCountry] = useState("rw");
  const [district, setDistrict] = useState("");
  const [sector, setSector] = useState("");
  const [city, setCity] = useState("");
  const [fixedApplicants, setFixedApplicants] = useState("");
  const [gender, setGender] = useState("Everyone");
  const [workplace, setWorkplace] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineHour, setDeadlineHour] = useState("17");
  const [extra, setExtra] = useState<AbroadExtra>(NO_EXTRA);
  // On the Abroad tab a new job starts outside Rwanda, so the abroad fields show from step 1.
  useEffect(() => {
    if (main === "abroad" && posting && !editingId && country === "rw") setCountry(COUNTRIES.find((c) => c.code === "ae")?.code ?? COUNTRIES[1].code);
  }, [main, posting, editingId, country]);
  const [benefits, setBenefits] = useState<string[]>([]);
  const [requirements, setRequirements] = useState<string[]>([]);
  const [experience, setExperience] = useState("");
  const [requestedTips, setRequestedTips] = useState<string[]>([]);
  const [tipInput, setTipInput] = useState("");
  const [responsibilities, setResponsibilities] = useState<string[]>([]);
  const [qualifications, setQualifications] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [documents, setDocuments] = useState<string[]>([]);
  const [mandatoryMap, setMandatoryMap] = useState<Record<string, boolean>>({});
  const [photos, setPhotos] = useState<string[]>([]); // file names
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [about, setAbout] = useState("");
  const [reqInput, setReqInput] = useState("");
  const [respInput, setRespInput] = useState("");
  const [qualInput, setQualInput] = useState("");
  const [skillInput, setSkillInput] = useState("");

  // filters
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const jobTitle = (customTitle || title).trim();

  // validation state (MIFOTRA-style strict validation)
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const touch = (field: string) => setTouched((t) => ({ ...t, [field]: true }));

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!jobTitle.trim()) e.title = tx("Job title is required.");
    else if (jobTitle.trim().length < 3) e.title = tx("Job title must be at least 3 characters.");
    if (!category) e.category = tx("Category is required.");
    if (!country) e.country = tx("Country is required.");
    if (country === "rw") {
      if (!district) e.district = tx("District is required for Rwanda jobs.");
      if (district && !sector) e.sector = tx("Sector is required.");
    }
    if (!deadlineDate) e.deadline = tx("Closing date is required.");
    else {
      const d = new Date(`${deadlineDate}T${deadlineHour.padStart(2, "0")}:00:00`);
      if (isNaN(d.getTime())) e.deadline = tx("Closing date is invalid.");
      else if (now > 0 && d.getTime() <= now) e.deadline = tx("Closing date must be in the future.");
    }
    if (salaryMin && (isNaN(Number(salaryMin)) || Number(salaryMin) < 0)) e.salaryMin = tx("Salary min must be a positive number.");
    if (salaryMax && (isNaN(Number(salaryMax)) || Number(salaryMax) < 0)) e.salaryMax = tx("Salary max must be a positive number.");
    if (salaryMin && salaryMax && Number(salaryMax) < Number(salaryMin)) e.salaryMax = tx("Salary max must be greater than min.");
    if (fixedApplicants && (isNaN(Number(fixedApplicants)) || Number(fixedApplicants) < 1 || !Number.isInteger(Number(fixedApplicants)))) e.fixedApplicants = tx("Fixed applicants must be a positive whole number.");
    if (about && about.length > 600) e.about = tx("About must be 600 characters or fewer.");
    if (requestedTips.some((t) => t.length > 60)) e.tips = tx("Each requested item must be 60 characters or fewer.");
    return e;
  };

  const stepValid = (n: number): boolean => {
    const e = validate();
    if (n === 1) return !e.title && !e.category;
    if (n === 2) return !e.salaryMin && !e.salaryMax;
    if (n === 3) return !e.country && !e.district && !e.sector && !e.fixedApplicants && !e.deadline;
    if (n === 6) return true;
    if (n === 7) return !e.about;
    return true;
  };

  // re-validate on relevant state changes
  useEffect(() => {
    setErrors(validate());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobTitle, category, country, district, sector, deadlineDate, deadlineHour, salaryMin, salaryMax, fixedApplicants, photoUrls, about, requestedTips]);


  const appliedTplRef = useRef<string | null>(null);
  // auto-fill templates when title changes; clear stale template content when switching to a different title
  useEffect(() => {
    const tpl = resolveTpl(jobTitle);
    const prevTpl = appliedTplRef.current ? resolveTpl(appliedTplRef.current) : null;
    const sameArr = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
    if (!tpl) {
      if (prevTpl) {
        setRequirements((cur) => (sameArr(cur, prevTpl.requirements) ? [] : cur));
        setResponsibilities((cur) => (sameArr(cur, prevTpl.responsibilities) ? [] : cur));
        setSkills((cur) => (sameArr(cur, prevTpl.skills) ? [] : cur));
        setAbout((cur) => (cur.trim() === prevTpl.about.trim() ? "" : cur));
      }
      appliedTplRef.current = null;
      return;
    }
    setRequirements((cur) => (cur.length === 0 || (prevTpl ? sameArr(cur, prevTpl.requirements) : false) ? [...tpl.requirements] : cur));
    setResponsibilities((cur) => (cur.length === 0 || (prevTpl ? sameArr(cur, prevTpl.responsibilities) : false) ? [...tpl.responsibilities] : cur));
    setSkills((cur) => (cur.length === 0 || (prevTpl ? sameArr(cur, prevTpl.skills) : false) ? [...tpl.skills] : cur));
    setAbout((cur) => (cur.trim() === "" || (prevTpl ? cur.trim() === prevTpl.about.trim() : false) ? tpl.about : cur));
    appliedTplRef.current = jobTitle;
  }, [jobTitle]);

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

  const resetForm = () => {
    setPart(1); setTitle(""); setCustomTitle(""); setCategory(""); setEmpTypes([]); setSalaryMin(""); setSalaryMax(""); setCurrency("RWF");
    setCountry("rw"); setDistrict(""); setSector(""); setCity(""); setFixedApplicants(""); setGender("Everyone"); setWorkplace("");
    setDeadlineDate(""); setDeadlineHour("17"); setExtra(NO_EXTRA); setBenefits([]); setRequirements([]); setExperience("");
    setRequestedTips([]); setTipInput(""); setResponsibilities([]); setQualifications([]); setSkills([]);
    setReqInput(""); setRespInput(""); setQualInput(""); setSkillInput("");
    setDocuments([]); setMandatoryMap({}); setPhotos([]); setPhotoUrls([]); setAbout(""); setEditingId(null); setMsg(""); setErrors({}); setTouched({});
  };

  const openEdit = (j: Job) => {
    const info = parseJobDetails(j.requirements);
    setEditingId(j.id);
    if (Object.keys(TPL).includes(j.title)) { setTitle(j.title); setCustomTitle(""); } else { setTitle(""); setCustomTitle(j.title); }
    setCategory(j.category ?? "");
    setEmpTypes(info.employment);
    setWorkplace(info.workplace ?? "");
    setGender(info.gender === "female" ? "Female only" : info.gender === "male" ? "Male only" : "Everyone");
    setFixedApplicants(info.fixedApplicants ? String(info.fixedApplicants) : "");
    setBenefits(info.benefits);
    setRequirements(info.requirements);
    setResponsibilities(info.responsibilities);
    setSkills(info.skills);
    setQualifications(info.qualifications);
    setDocuments(info.documents);
    const mand: Record<string, boolean> = {};
    info.mandatory.forEach((doc) => { mand[doc] = true; });
    setMandatoryMap(mand);
    setRequestedTips(info.tips);
    setExperience(info.experience ?? "");
    setDistrict(info.district ?? "");
    setSector(info.sector ?? "");
    setPhotoUrls(jobPhotos(j.requirements));
    setExtra(parseAbroad(j.requirements));
    setCountry(j.country_code);
    setCity(j.city ?? "");
    setSalaryMin(""); setSalaryMax("");
    if (j.salary_label) {
      const m = j.salary_label.match(/(\w+)\s+([\d,]+)(?:\s*-\s*([\d,]+))?/);
      if (m) { setCurrency(m[1]); setSalaryMin(m[2].replace(/,/g, "")); setSalaryMax(m[3] ? m[3].replace(/,/g, "") : ""); }
    }
    setDeadlineDate(j.deadline ? j.deadline.slice(0, 10) : "");
    setDeadlineHour(j.deadline ? String(new Date(j.deadline).getHours()) : "17");
    setAbout(j.summary ?? "");
    setPosting(true);
    haptic("tap");
  };

  const takedown = async (j: Job) => {
    if (!confirm(tx("Take down this job permanently?"))) return;
    const { error } = await supa().from("jobs").delete().eq("id", j.id);
    if (error) { setMsg(tx("Could not take down: ") + error.message); haptic("error"); return; }
    haptic("success"); reload();
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const e2 = validate();
    setErrors(e2);
    setTouched({ all: true });
    if (Object.keys(e2).length > 0) { setMsg(tx("Please fix the errors before publishing.")); haptic("error"); return; }
    const jt = jobTitle;
    if (!jt) { setMsg(tx("Job title is required.")); haptic("error"); return; }
    if (!category) { setMsg(tx("Category is required.")); haptic("error"); return; }
    if (!deadlineDate) { setMsg(tx("Closing date is required.")); haptic("error"); return; }
    setBusy(true); setMsg("");
    const row = buildRow();

    let error: { message: string } | null = null;
    if (editingId) {
      const { error: e } = await supa().from("jobs").update(row).eq("id", editingId);
      error = e;
    } else {
      const { error: e } = await supa().from("jobs").insert(row);
      error = e;
    }
    setBusy(false);
    if (error) { setMsg(tx("Could not save: ") + error.message); haptic("error"); return; }
    haptic("success"); setMsg(tx(editingId ? "Updated on the website." : "Published on the website."));
    resetForm(); setPosting(false); reload();
  };

  function buildRow() {
    const region: Job["region"] = country === "rw" ? "rwanda" : "abroad";
    const deadline = new Date(deadlineDate ? `${deadlineDate}T${deadlineHour.padStart(2, "0")}:00:00` : now + 7 * 864e5).toISOString();
    const salary = salaryMin || salaryMax
      ? `${currency} ${salaryMin || "0"}${salaryMax ? ` - ${salaryMax}` : ""}`
      : null;
    const reqText = [
      requirements.length ? `Requirements: ${requirements.join(", ")}.` : "",
      responsibilities.length ? `Responsibilities: ${responsibilities.join(", ")}.` : "",
      skills.length ? `Skills: ${skills.join(", ")}.` : "",
      qualifications.length ? `Qualifications: ${qualifications.join(", ")}.` : "",
      documents.length ? `Documents: ${documents.join(", ")}${Object.keys(mandatoryMap).some((k) => mandatoryMap[k]) ? " (mandatory where marked)" : ""}.` : "",
      mandatoryDocsList(),
      benefits.length ? `Benefits: ${benefits.join(", ")}.` : "",
      fixedApplicants ? `Fixed applicants: ${fixedApplicants}.` : "",
      empTypes.length ? `Employment: ${empTypes.join(", ")}.` : "",
      workplace ? `Workplace: ${workplace}.` : "",
      experience ? `Experience: ${experience}.` : "",
      requestedTips.length ? `Requested tips: ${requestedTips.join(", ")}.` : "",
      gender !== "Everyone" ? `Gender: ${gender}.` : "",
      district ? `District: ${district}.` : "",
      sector ? `Sector: ${sector}.` : "",
      // Photos stays last: it is read to the end of the text.
      ...(region === "abroad" ? (Object.keys(ABROAD_FIELDS) as (keyof AbroadExtra)[]).map((k) => {
        const v = extra[k].replace(/\.(?=\s|$)/g, ";").trim();
        return v ? `${ABROAD_FIELDS[k]}: ${v}.` : "";
      }) : []),
      photoUrls.length ? `Photos: ${photoUrls.join("; ")}.` : "",
    ].filter(Boolean).join(" ");

    return {
      title: jobTitle, employer: "KIMO staff", region, country_code: country,
      city: city || sector || district || null, category, kind: main === "jobs" ? "job" : main, summary: about.trim() || null,
      requirements: reqText || null, salary_label: salary, apply_url: null, apply_email: null,
      deadline, published: true, posted_by: d.me?.full_name ?? "staff", checked_by: d.me?.full_name ?? "staff",
    };

  }

  function mandatoryDocsList() {
    const m = documents.filter((doc) => mandatoryMap[doc]);
    return m.length ? `Mandatory documents: ${m.join(", ")}.` : "";
  }

  const dbJobs = d.jobs.filter((j) => !/^SAMPLE\s*·/i.test(j.title));
  const filtered = dbJobs.filter((j) => {
    const t = timeLeft(j.deadline, now);
    // status filter
    if (status === "open") { if (!t.open) return false; }
    else if (status === "closed") { if (t.open) return false; }
    else if (status === "urgent") { if (!t.open || !t.soon) return false; }
    // search
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!j.title.toLowerCase().includes(q) && !(j.city || "").toLowerCase().includes(q)) return false;
    }
    // date filter (created_at day)
    if (dateFilter) {
      const created = (j.created_at || "").slice(0, 10);
      if (created !== dateFilter) return false;
    }
    return true;
  }).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));

  const chipBtn = (label: string, on: boolean, onClick: () => void) => (
    <button key={label} type="button" aria-pressed={on} onClick={onClick}
      className="sd-btn" style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem", background: on ? "var(--sd-blue, #1F6FA8)" : undefined, color: on ? "#fff" : undefined }}>
      {on ? "✓ " : ""}{label}
    </button>
  );

  const parts = [
    { n: 1, label: "Basic info" },
    { n: 2, label: "Type & salary" },
    { n: 3, label: "Location & applicants" },
    { n: 4, label: "Benefits & requirements" },
    { n: 5, label: "Responsibilities & qualifications" },
    { n: 6, label: "Documents" },
    { n: 7, label: "About the job" },
  ];

  // inline validation hints per step
  const stepHint = (n: number) => {
    const hints: Record<number, string> = {
      1: tx("Category and title are required to continue."),
      2: tx("Employment type and salary are optional."),
      3: tx("Country, district and closing date are required."),
      4: tx("At least one benefit and one requirement are recommended."),
      5: tx("Responsibilities and at least one qualification help candidates apply."),
      6: tx("Upload 2-3 job photos (optional); mark mandatory documents."),
      7: tx("A short description helps candidates understand the role."),
    };
    return hints[n] ?? "";
  };

  return (
    <div className="grid gap-4">
      {/* Top bar: main switch + post button */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="sd-seg sd-pillgrow" role="tablist" style={{ flex: "1 1 auto", minWidth: 0, overflowX: "auto" }}>
          {MAIN.map((c) => (
            <button key={c.id} role="tab" aria-selected={main === c.id}
              onClick={() => { setMain(c.id); haptic("tick"); }}
              style={{ whiteSpace: "nowrap" }}>
              <T>{c.label}</T>
            </button>
          ))}
        </div>
        <button className="sd-btn sd-btn-blue" onClick={() => { resetForm(); setPosting(!posting); haptic("tap"); }} style={{ whiteSpace: "nowrap" }}>
          <Icon name={posting ? "x" : "spark"} size={15} />{posting ? <T>{"Cancel"}</T> : <T>{"Post a job"}</T>}
        </button>
      </div>

      {/* Search (left) + status narrow cards + view toggle (right) */}
      <div className="flex flex-wrap items-center gap-2">
        <div style={{ position: "relative", flex: "1 1 260px", minWidth: 200 }}>
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            placeholder={tx("Search jobs…")}
            style={{ width: "100%", height: "2.2rem", padding: "0 .7rem", borderRadius: ".5rem", border: "1px solid var(--sd-line, #ddd)", background: "var(--sd-card, #fff)" }}
          />
          {searchOpen && (
            <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 20, maxHeight: 240, overflowY: "auto", background: "var(--sd-card, #fff)", border: "1px solid var(--sd-line, #ddd)", borderRadius: ".5rem", marginTop: 4, boxShadow: "0 8px 24px rgba(0,0,0,.12)" }}>
              <button type="button" onClick={() => { setSearch(""); setSearchOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: ".5rem .7rem", fontSize: ".85rem", border: "none", background: "transparent", cursor: "pointer" }}>
                {tx("All jobs")}
              </button>
              {dbJobs.map((j) => (
                <button key={j.id} type="button" onClick={() => { setSearch(j.title); setSearchOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: ".5rem .7rem", fontSize: ".85rem", border: "none", background: "transparent", cursor: "pointer" }}>
                  {j.title}{j.city ? ` · ${j.city}` : ""}
                </button>
              ))}
            </div>
          )}
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
          <Icon name="clock" size={16} />
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}
            style={{ height: "2.2rem", padding: "0 .5rem", borderRadius: ".5rem", border: "1px solid var(--sd-line, #ddd)", background: "var(--sd-card, #fff)" }} />
        </label>
        {dateFilter && <button type="button" className="sd-btn" onClick={() => setDateFilter("")} style={{ height: "2.2rem" }}><Icon name="x" size={14} /></button>}
        <div className="flex items-center gap-1 ml-auto">
          {STATUS.map((s) => (
            <button key={s.id} type="button" onClick={() => { setStatus(s.id); haptic("tick"); }}
              style={{
                height: "2rem", padding: "0 .6rem", fontSize: ".75rem", whiteSpace: "nowrap", borderRadius: ".4rem",
                border: "1px solid var(--sd-line, #ddd)",
                background: status === s.id ? "var(--sd-blue, #1F6FA8)" : "var(--sd-card, #fff)",
                color: status === s.id ? "#fff" : "inherit",
                cursor: "pointer",
              }}>
              <T>{s.label}</T>
            </button>
          ))}
          <button type="button" className="sd-btn" onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")} style={{ height: "2rem", padding: "0 .6rem" }}>
            <Icon name={viewMode === "grid" ? "doc" : "spark"} size={14} />
          </button>
        </div>
      </div>

      <p className="text-[13px] text-[var(--sd-mute)]"><T vars={{ n: filtered.length }}>{`{n} jobs in this view.`}</T></p>

      {msg && <p role="status" className="sd-note">{msg}</p>}

      {posting && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)", gap: "1rem" }} className="sd-postgrid">
          {/* Left: form with process bar */}
          <form onSubmit={submit} className="an-v5card pf-form" style={{ display: "grid", gap: "1rem", padding: "1.25rem 1.3rem" }}>
            <ol className="an-v5prog" aria-label={tx("Posting steps")} style={{ marginBottom: ".25rem" }}>
              {parts.map((p, i) => (
                <li key={p.n} data-done={p.n < part || undefined} data-now={p.n === part || undefined}>
                  {i > 0 && <span className="an-v5chev" aria-hidden>›</span>}
                  <span className="an-v5-step">
                    {p.n < part ? <Icon name="check" size={11} strokeWidth={3} /> : <span className="an-v5-stepn">{p.n}</span>}
                    <T>{p.label}</T>
                  </span>
                </li>
              ))}
            </ol>
            <p style={{ fontSize: ".75rem", color: "var(--sd-mute)", margin: "0 0 .5rem" }}><T>{stepHint(part)}</T></p>

            {part === 1 && (
              <div style={{ display: "grid", gap: ".8rem" }}>
                <header className="an-v5-chead">
                  <span className="an-v5-tile"><Icon name="spark" size={18} /></span>
                  <div className="an-v5-ctxt">
                    <h3 className="an-v5-ct"><T>{"Basic info"}</T></h3>
                  </div>
                </header>
                <label className="sd-f"><span><T>{"Category"}</T> *</span>
                  <select value={category} onChange={(e) => { setCategory(e.target.value); touch("category"); }} required>
                    <option value="">{tx("Choose…")}</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {(touched.category || touched.all) && errors.category && <small style={{ color: "#B94A4A", fontSize: ".75rem" }}>{errors.category}</small>}
                </label>
                <label className="sd-f"><span><T>{"Job title"}</T> *</span>
                  <select value={title} onChange={(e) => { setTitle(e.target.value); setCustomTitle(""); touch("title"); }}>
                    <option value="">{tx("Choose a title…")}</option>
                    {Object.keys(TPL).map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
                <label className="sd-f"><span><T>{"Or type a custom title"}</T></span>
                  <input value={customTitle} onChange={(e) => { setCustomTitle(e.target.value); setTitle(""); touch("title"); }} placeholder={tx("e.g. Senior Developer")} />
                </label>
                {(touched.title || touched.all) && errors.title && <p style={{ color: "#B94A4A", fontSize: ".75rem", margin: 0 }}>{errors.title}</p>}
              </div>
            )}

            {part === 2 && (
              <div style={{ display: "grid", gap: ".8rem" }}>
                <header className="an-v5-chead">
                  <span className="an-v5-tile"><Icon name="work" size={18} /></span>
                  <div className="an-v5-ctxt">
                    <h3 className="an-v5-ct"><T>{"Type & salary"}</T></h3>
                  </div>
                </header>
                <div className="sd-f">
                  <span><T>{"Employment type (tick all that apply)"}</T></span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {EMP_TYPES.map((t) => chipBtn(t, empTypes.includes(t), () => toggleArr(empTypes, setEmpTypes, t)))}
                  </div>
                </div>
                <label className="sd-f"><span><T>{"Salary min"}</T></span><input type="number" min={0} value={salaryMin} onChange={(e) => { setSalaryMin(e.target.value); touch("salary"); }} />
                  {(touched.salary || touched.all) && errors.salaryMin && <small style={{ color: "#B94A4A", fontSize: ".75rem" }}>{errors.salaryMin}</small>}
                </label>
                <label className="sd-f"><span><T>{"Salary max"}</T></span><input type="number" min={0} value={salaryMax} onChange={(e) => { setSalaryMax(e.target.value); touch("salary"); }} />
                  {(touched.salary || touched.all) && errors.salaryMax && <small style={{ color: "#B94A4A", fontSize: ".75rem" }}>{errors.salaryMax}</small>}
                </label>
                <label className="sd-f"><span><T>{"Currency"}</T></span>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                </label>
                {country !== "rw" && (<>
                  <label className="sd-f"><span><T>{"Pay period"}</T></span>
                    <select value={extra.period} onChange={(e) => setExtra({ ...extra, period: e.target.value })}><option value="">{tx("Not stated")}</option><option value="a week">{tx("a week")}</option><option value="a month">{tx("a month")}</option><option value="a year">{tx("a year")}</option></select>
                  </label>
                  <label className="sd-f"><span><T>{"Contract length"}</T></span>
                    <select value={extra.length} onChange={(e) => setExtra({ ...extra, length: e.target.value })}><option value="">{tx("Not stated")}</option><option value="6 months">{tx("6 months")}</option><option value="1 year">{tx("1 year")}</option><option value="2 years">{tx("2 years")}</option><option value="3 years">{tx("3 years")}</option></select>
                  </label>
                  <label className="sd-f"><span><T>{"Working hours"}</T></span><input value={extra.hours} onChange={(e) => setExtra({ ...extra, hours: e.target.value })} placeholder={tx("e.g. 8 hours a day")} /></label>
                  <label className="sd-f"><span><T>{"Days off"}</T></span><input value={extra.daysOff} onChange={(e) => setExtra({ ...extra, daysOff: e.target.value })} placeholder={tx("e.g. 1 day a week")} /></label>
                  <label className="sd-f pf-wide"><span><T>{"Costs to applicant"}</T></span><input value={extra.costs} onChange={(e) => setExtra({ ...extra, costs: e.target.value })} placeholder={tx("e.g. Visa fee deducted from salary")} /></label>
                </>)}
              </div>
            )}

            {part === 3 && (
              <div style={{ display: "grid", gap: ".8rem" }}>
                <header className="an-v5-chead">
                  <span className="an-v5-tile"><Icon name="pin" size={18} /></span>
                  <div className="an-v5-ctxt">
                    <h3 className="an-v5-ct"><T>{"Location & applicants"}</T></h3>
                  </div>
                </header>
                <label className="sd-f"><span><T>{"Country"}</T></span>
                  <select value={country} onChange={(e) => { setCountry(e.target.value); setDistrict(""); setSector(""); touch("country"); }}>
                    {COUNTRIES.filter((c) => main !== "abroad" || c.code !== "rw").map((c) => <option key={c.code} value={c.code}>{tx(c.country)}</option>)}
                  </select>
                </label>
                {country === "rw" && (
                  <>
                    <label className="sd-f"><span><T>{"District"}</T></span>
                      <select value={district} onChange={(e) => { setDistrict(e.target.value); setSector(""); touch("district"); }}>
                        <option value="">{tx("Choose a district…")}</option>
                        {RWANDA_DISTRICTS.map((d) => <option key={d.district} value={d.district}>{d.district}</option>)}
                      </select>
                      {(touched.district || touched.all) && errors.district && <p style={{ color: "#B94A4A", fontSize: ".75rem", marginTop: ".2rem" }}>{errors.district}</p>}
                    </label>
                    <label className="sd-f"><span><T>{"Sector"}</T></span>
                      <select value={sector} onChange={(e) => { setSector(e.target.value); touch("sector"); }} disabled={!district}>
                        <option value="">{tx("Choose a sector…")}</option>
                        {sectorsOf(district).map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                      {(touched.sector || touched.all) && errors.sector && <p style={{ color: "#B94A4A", fontSize: ".75rem", marginTop: ".2rem" }}>{errors.sector}</p>}
                    </label>
                  </>
                )}
                <label className="sd-f"><span><T>{"City / place"}</T></span><input value={city} onChange={(e) => setCity(e.target.value)} placeholder={tx("e.g. Remera")} /></label>
                {country !== "rw" && (
                  <label className="pf-check pf-wide"><input type="checkbox" checked={extra.confirmed === "yes"} onChange={(e) => setExtra({ ...extra, confirmed: e.target.checked ? "yes" : "" })} />
                    <span><T>{"I have confirmed this job with the employer"}</T></span>
                  </label>
                )}
                <label className="sd-f"><span><T>{"Fixed applicants (max)"}</T></span><input type="number" min={1} value={fixedApplicants} onChange={(e) => { setFixedApplicants(e.target.value); touch("fixed"); }} placeholder={tx("e.g. 20")} />
                  {(touched.fixed || touched.all) && errors.fixedApplicants && <small style={{ color: "#B94A4A", fontSize: ".75rem" }}>{errors.fixedApplicants}</small>}
                </label>
                <label className="sd-f"><span><T>{"Gender allowed to apply"}</T></span>
                  <select value={gender} onChange={(e) => setGender(e.target.value)}>
                    {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </label>
                <label className="sd-f"><span><T>{"Type of workplace"}</T></span>
                  <select value={workplace} onChange={(e) => setWorkplace(e.target.value)}>
                    <option value="">{tx("Choose…")}</option>
                    {WORKPLACES.map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                </label>
                <label className="sd-f"><span><T>{"Closing date"}</T> *</span><input type="date" value={deadlineDate} onChange={(e) => { setDeadlineDate(e.target.value); touch("deadline"); }} required />
                  {(touched.deadline || touched.all) && errors.deadline && <small style={{ color: "#B94A4A", fontSize: ".75rem" }}>{errors.deadline}</small>}
                </label>
                <label className="sd-f"><span><T>{"Closing hour"}</T></span>
                  <select value={deadlineHour} onChange={(e) => setDeadlineHour(e.target.value)}>
                    {Array.from({ length: 24 }, (_, i) => i).map((h) => <option key={h} value={String(h)}>{String(h).padStart(2, "0")}:00</option>)}
                  </select>
                </label>
              </div>
            )}

            {part === 4 && (
              <div style={{ display: "grid", gap: ".8rem" }}>
                <header className="an-v5-chead">
                  <span className="an-v5-tile"><Icon name="shield" size={18} /></span>
                  <div className="an-v5-ctxt">
                    <h3 className="an-v5-ct"><T>{"Benefits & requirements"}</T></h3>
                  </div>
                </header>
                <div className="sd-f">
                  <span><T>{"Benefits (pick more than one)"}</T></span>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {[...BENEFITS, ...(country !== "rw" ? ["Flight ticket", "Work permit"] : [])].map((b) => chipBtn(b, benefits.includes(b), () => toggleArr(benefits, setBenefits, b)))}
                  </div>
                </div>
                {country !== "rw" && (
                  <div className="sd-f">
                    <span><T>{"Language"}</T></span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {["English", "French", "Arabic", "German"].map((l) => chipBtn(l, skills.includes(l), () => toggleArr(skills, setSkills, l)))}
                    </div>
                  </div>
                )}
                {country !== "rw" && (
                  <label className="sd-f"><span><T>{"Language level"}</T></span>
                    <select value={extra.level} onChange={(e) => setExtra({ ...extra, level: e.target.value })}><option value="">{tx("Not stated")}</option><option value="Basic">{tx("Basic")}</option><option value="Good">{tx("Good")}</option><option value="Fluent">{tx("Fluent")}</option></select>
                  </label>
                )}
                <div className="sd-f">
                  <span><T>{"Requirements (auto-filled by title, edit freely)"}</T></span>
                  <div className="flex flex-wrap gap-2 mt-1 mb-2">
                    {REQ_OPTS.map((r) => chipBtn(r, requirements.includes(r), () => toggleArr(requirements, setRequirements, r)))}
                  </div>
                  <div className="flex gap-2 mt-1">
                    <input value={reqInput} onChange={(e) => setReqInput(e.target.value)} placeholder={tx("Type a requirement and add")} style={{ flex: 1 }} />
                    <button type="button" className="sd-btn sd-btn-blue" onClick={() => { if (reqInput.trim()) { setRequirements([...requirements, reqInput.trim()]); setReqInput(""); haptic("tick"); } }}>
                      <T>{"Add"}</T>
                    </button>
                  </div>
                  {requirements.length > 0 && (
                    <ul style={{ margin: ".4rem 0 0", paddingLeft: "1.2rem", fontSize: ".85rem" }}>
                      {requirements.map((r, i) => (
                        <li key={i} style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
                          <span style={{ color: "var(--sd-blue, #1F6FA8)" }}>•</span> {r}
                          <button type="button" onClick={() => setRequirements(requirements.filter((_, idx) => idx !== i))} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--sd-mute)" }}>×</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <label className="sd-f"><span><T>{"Experience required"}</T></span>
                  <select value={experience} onChange={(e) => setExperience(e.target.value)}>
                    <option value="">{tx("Choose…")}</option>
                    {EXPERIENCE.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </label>
                <div className="sd-f">
                  <span><T>{"Requested tips / extra items"}</T></span>
                  <div className="flex gap-2 mt-1">
                    <input value={tipInput} onChange={(e) => setTipInput(e.target.value)} placeholder={tx("e.g. Driving licence")} style={{ flex: 1 }} />
                    <button type="button" className="sd-btn sd-btn-blue" onClick={() => { if (tipInput.trim()) { setRequestedTips([...requestedTips, tipInput.trim()]); setTipInput(""); haptic("tick"); } }}>
                      <T>{"Add"}</T>
                    </button>
                  </div>
                  {requestedTips.length > 0 && (
                    <ul style={{ margin: ".4rem 0 0", paddingLeft: "1.2rem", fontSize: ".85rem" }}>
                      {requestedTips.map((t, i) => (
                        <li key={i} style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
                          <span style={{ color: "var(--sd-blue, #1F6FA8)" }}>•</span> {t}
                          <button type="button" onClick={() => setRequestedTips(requestedTips.filter((_, idx) => idx !== i))} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--sd-mute)" }}>×</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {part === 5 && (
              <div style={{ display: "grid", gap: ".8rem" }}>
                <header className="an-v5-chead">
                  <span className="an-v5-tile"><Icon name="doc" size={18} /></span>
                  <div className="an-v5-ctxt">
                    <h3 className="an-v5-ct"><T>{"Responsibilities & qualifications"}</T></h3>
                  </div>
                </header>
                <div className="sd-f">
                  <span><T>{"Responsibilities (auto-filled by title, edit freely)"}</T></span>
                  <div className="flex flex-wrap gap-2 mt-1 mb-2">
                    {RESP_OPTS.map((r) => chipBtn(r, responsibilities.includes(r), () => toggleArr(responsibilities, setResponsibilities, r)))}
                  </div>
                  <div className="flex gap-2 mt-1">
                    <input value={respInput} onChange={(e) => setRespInput(e.target.value)} placeholder={tx("Type a responsibility and add")} style={{ flex: 1 }} />
                    <button type="button" className="sd-btn sd-btn-blue" onClick={() => { if (respInput.trim()) { setResponsibilities([...responsibilities, respInput.trim()]); setRespInput(""); haptic("tick"); } }}>
                      <T>{"Add"}</T>
                    </button>
                  </div>
                  {responsibilities.length > 0 && (
                    <ul style={{ margin: ".4rem 0 0", paddingLeft: "1.2rem", fontSize: ".85rem" }}>
                      {responsibilities.map((r, i) => (
                        <li key={i} style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
                          <span style={{ color: "var(--sd-blue, #1F6FA8)" }}>•</span> {r}
                          <button type="button" onClick={() => setResponsibilities(responsibilities.filter((_, idx) => idx !== i))} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--sd-mute)" }}>×</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="sd-f">
                  <span><T>{"Qualifications (pick more than one)"}</T></span>
                  <div className="flex flex-wrap gap-2 mt-1 mb-2">
                    {QUALS.map((q) => chipBtn(q, qualifications.includes(q), () => toggleArr(qualifications, setQualifications, q)))}
                  </div>
                  <div className="flex gap-2 mt-1">
                    <input value={qualInput} onChange={(e) => setQualInput(e.target.value)} placeholder={tx("Type a qualification and add")} style={{ flex: 1 }} />
                    <button type="button" className="sd-btn sd-btn-blue" onClick={() => { if (qualInput.trim()) { setQualifications([...qualifications, qualInput.trim()]); setQualInput(""); haptic("tick"); } }}>
                      <T>{"Add"}</T>
                    </button>
                  </div>
                  {qualifications.length > 0 && (
                    <ul style={{ margin: ".4rem 0 0", paddingLeft: "1.2rem", fontSize: ".85rem" }}>
                      {qualifications.map((q, i) => (
                        <li key={i} style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
                          <span style={{ color: "var(--sd-blue, #1F6FA8)" }}>•</span> {q}
                          <button type="button" onClick={() => setQualifications(qualifications.filter((_, idx) => idx !== i))} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--sd-mute)" }}>×</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="sd-f">
                  <span><T>{"Skills (auto-filled by title, edit freely)"}</T></span>
                  <div className="flex flex-wrap gap-2 mt-1 mb-2">
                    {SKILL_OPTS.map((s) => chipBtn(s, skills.includes(s), () => toggleArr(skills, setSkills, s)))}
                  </div>
                  <div className="flex gap-2 mt-1">
                    <input value={skillInput} onChange={(e) => setSkillInput(e.target.value)} placeholder={tx("Type a skill and add")} style={{ flex: 1 }} />
                    <button type="button" className="sd-btn sd-btn-blue" onClick={() => { if (skillInput.trim()) { setSkills([...skills, skillInput.trim()]); setSkillInput(""); haptic("tick"); } }}>
                      <T>{"Add"}</T>
                    </button>
                  </div>
                  {skills.length > 0 && (
                    <ul style={{ margin: ".4rem 0 0", paddingLeft: "1.2rem", fontSize: ".85rem" }}>
                      {skills.map((s, i) => (
                        <li key={i} style={{ display: "flex", alignItems: "center", gap: ".4rem" }}>
                          <span style={{ color: "var(--sd-blue, #1F6FA8)" }}>•</span> {s}
                          <button type="button" onClick={() => setSkills(skills.filter((_, idx) => idx !== i))} style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--sd-mute)" }}>×</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {part === 6 && (
              <div style={{ display: "grid", gap: ".8rem" }}>
                <header className="an-v5-chead">
                  <span className="an-v5-tile"><Icon name="doc" size={18} /></span>
                  <div className="an-v5-ctxt">
                    <h3 className="an-v5-ct"><T>{"Documents"}</T></h3>
                  </div>
                </header>
                <div className="sd-f">
                  <span><T>{"Documents needed (tick; mark mandatory where required)"}</T></span>
                  <div style={{ display: "grid", gap: ".4rem", marginTop: ".4rem" }}>
                    {DOCS.map((doc) => (
                      <label key={doc} style={{ display: "flex", alignItems: "center", gap: ".5rem", fontSize: ".85rem" }}>
                        <input type="checkbox" checked={documents.includes(doc)} onChange={() => toggleArr(documents, setDocuments, doc)} />
                        <span style={{ flex: 1 }}>{doc}</span>
                        {documents.includes(doc) && (
                          <label style={{ display: "flex", alignItems: "center", gap: ".3rem", fontSize: ".75rem", color: "var(--sd-mute)" }}>
                            <input type="checkbox" checked={!!mandatoryMap[doc]} onChange={(e) => setMandatoryMap({ ...mandatoryMap, [doc]: e.target.checked })} />
                            <T>{"Mandatory"}</T>
                          </label>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
                <label className="sd-f"><span><T>{"Upload job photos (optional, 2 or 3)"}</T></span>
                  <input type="file" accept="image/*" multiple onChange={onPhotos} disabled={uploading} />
                  {(touched.all) && errors.photos && <small style={{ color: "#B94A4A", fontSize: ".75rem" }}>{errors.photos}</small>}
                  {uploading && <small>{tx("Uploading…")}</small>}
                  {photos.length > 0 && <small>{photos.join(", ")}{photoUrls.length ? ` · ${photoUrls.length} uploaded` : ""}</small>}
                </label>
              </div>
            )}

            {part === 7 && (
              <div style={{ display: "grid", gap: ".8rem" }}>
                <header className="an-v5-chead">
                  <span className="an-v5-tile"><Icon name="mail" size={18} /></span>
                  <div className="an-v5-ctxt">
                    <h3 className="an-v5-ct"><T>{"About the job"}</T></h3>
                  </div>
                </header>
                <label className="sd-f"><span><T>{"About the job"}</T></span>
                  <textarea rows={4} value={about} onChange={(e) => { setAbout(e.target.value); touch("about"); }} maxLength={600} placeholder={tx("Short description of the job")} />
                  {(touched.about || touched.all) && errors.about && <small style={{ color: "#B94A4A", fontSize: ".75rem" }}>{errors.about}</small>}
                </label>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {part > 1 && <button type="button" className="sd-btn" onClick={() => { setPart(part - 1); haptic("tick"); }}><T>{"Back"}</T></button>}
              {part < 7 && <button type="button" className="sd-btn sd-btn-blue" disabled={!stepValid(part)} onClick={() => { if (!stepValid(part)) { setTouched((t) => ({ ...t, all: true })); haptic("error"); return; } setPart(part + 1); haptic("tick"); }}><T>{"Next"}</T></button>}
                             {part === 7 && <button type="submit" className="sd-btn sd-btn-blue" disabled={busy || uploading || !stepValid(7) || Object.keys(errors).length > 0} >{busy ? <T>{"Saving…"}</T> : <T>{editingId ? "Update job" : "Publish job"}</T>}</button>}
            </div>
            {(part === 1 && (!jobTitle || !category)) && <p style={{ fontSize: ".75rem", color: "#B94A4A", marginTop: ".4rem" }}><T>{"Job title and category are required."}</T></p>}
            {(part === 3 && (!deadlineDate)) && <p style={{ fontSize: ".75rem", color: "#B94A4A", marginTop: ".4rem" }}><T>{"Closing date is required."}</T></p>}
          </form>

          {/* Right: live preview card */}
          <div className="sd-card" style={{ padding: "1rem", alignSelf: "start", position: "sticky", top: "1rem" }}>
            <h3 style={{ margin: "0 0 .6rem", fontSize: "1rem", fontWeight: 600 }}><T>{"Live preview"}</T></h3>
            {/* The same card visitors see; inert so nothing is sent from the preview. */}
            <div inert>
              <JobCard job={{ ...buildRow(), id: "preview", title: jobTitle || tx("Job title"), created_at: "" }} now={now} />
            </div>
          </div>
        </div>
      )}

      {/* Job cards */}
      <div className={viewMode === "grid" ? "jb-grid" : "grid gap-3"}>
        {filtered.length === 0 && <p className="sd-empty"><T>{"No job here yet."}</T></p>}
        {filtered.map((j) => (
          <div key={j.id} style={{ position: "relative" }}>
            <JobCard job={j} now={now} />
            <div style={{ display: "flex", gap: ".4rem", marginTop: ".4rem", justifyContent: "flex-end" }}>
              <button type="button" className="sd-btn" onClick={() => openEdit(j)} style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem" }}>
                <Icon name="pencil" size={13} /> <T>{"Edit"}</T>
              </button>
              <button type="button" className="sd-btn" onClick={() => takedown(j)} style={{ height: "2rem", padding: "0 .7rem", fontSize: ".8rem", color: "#b91c1c" }}>
                <Icon name="trash" size={13} /> <T>{"Take down"}</T>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
