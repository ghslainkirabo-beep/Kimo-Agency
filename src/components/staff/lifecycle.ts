// Lifecycles KIMO staff follow, one per service (5 Dec 2026). A case sits on one step; staff move it
// forward when the step is really finished, and every move is written to the case timeline and the activity log.
export type Service = { id: string; label: string; who: "customer" | "employer" | "partner"; region: "rwanda" | "abroad" | "both"; steps: string[]; docs: string[] };

export const SERVICES: Service[] = [
  { id: "study", label: "Study abroad", who: "customer", region: "abroad",
    steps: ["First talk", "Choose school & course", "Documents ready", "Application sent", "Offer received", "Visa applied", "Visa decision", "Before departure", "Travelled", "Settled in (follow-up)"],
    docs: ["Passport", "Academic transcripts", "Diploma or certificate", "Language test (IELTS / TOEFL / DELF)", "Motivation letter", "Recommendation letters", "Proof of funds", "Police clearance", "Medical / vaccination", "Admission letter"] },
  { id: "work", label: "Work abroad", who: "customer", region: "abroad",
    steps: ["First talk", "CV & profile ready", "Employer & licence checked", "Applied / matched", "Interview", "Offer & contract read with client", "Work permit / visa", "Before departure", "Travelled", "Check-in after 3 months"],
    docs: ["Passport", "CV", "Diplomas", "Work references", "Police clearance", "Medical", "Signed contract", "Work permit"] },
  { id: "live", label: "Live & relocate", who: "customer", region: "abroad",
    steps: ["First talk", "Route chosen", "Documents ready", "Application sent", "Decision", "Move planned", "Moved", "Settled in"],
    docs: ["Passport", "Birth certificate", "Marriage certificate", "Proof of funds", "Police clearance", "Medical", "Translations"] },
  { id: "visit", label: "Visit / visa", who: "customer", region: "abroad",
    steps: ["First talk", "Documents ready", "Appointment booked", "Application submitted", "Decision", "Travelled"],
    docs: ["Passport", "Photos", "Invitation letter", "Bank statements", "Travel insurance", "Flight booking", "Hotel booking"] },
  { id: "job-rwanda", label: "Job in Rwanda", who: "customer", region: "rwanda",
    steps: ["Registered", "CV ready", "Matched to jobs", "Applied", "Interview", "Placed", "Check-in after 3 months"],
    docs: ["National ID", "CV", "Diplomas", "References"] },
  { id: "recruit", label: "Employer hiring", who: "employer", region: "both",
    steps: ["Request received", "Job description agreed", "Posted (two-person check)", "Shortlist sent", "Interviews", "Hired", "Guarantee period ended"],
    docs: ["Company registration (RDB)", "Job description", "Signed service agreement"] },
  { id: "partner", label: "Partnership", who: "partner", region: "both",
    steps: ["First contact", "Meeting", "Agreement drafted", "Agreement signed", "Active", "Yearly review"],
    docs: ["Registration / licence", "Signed agreement", "Contact list"] },
  { id: "documents", label: "Documents service", who: "customer", region: "rwanda",
    steps: ["Request", "Prepared", "Checked by a second person", "Delivered"],
    docs: ["National ID", "Supporting papers"] },
  { id: "flight", label: "Flight", who: "customer", region: "both",
    steps: ["Request", "Fares sent", "Chosen", "Paid", "Ticket issued", "Travelled"],
    docs: ["Passport", "Visa (if needed)"] },
  { id: "tour", label: "Rwanda trip", who: "customer", region: "rwanda",
    steps: ["Request", "Written quote sent", "Confirmed", "Deposit paid", "Permits & bookings", "Trip done", "Feedback asked"],
    docs: ["Passport", "Permit bookings", "Travel insurance"] },
];
export const svc = (id: string) => SERVICES.find((s) => s.id === id) ?? SERVICES[0];
export const DOC_STATUS = [
  { id: "needed", label: "Needed" }, { id: "seen", label: "Seen (original shown)" }, { id: "verified", label: "Verified" },
  { id: "expired", label: "Expired" }, { id: "not-needed", label: "Not needed" },
] as const;
export const NOTE_KINDS = ["note", "call", "whatsapp", "email", "meeting", "visit"] as const;
export const KIND_LABEL: Record<string, string> = { customer: "Customer", employer: "Employer", partner: "Partner" };
