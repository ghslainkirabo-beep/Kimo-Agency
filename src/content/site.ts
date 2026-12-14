import type { PhotoName } from "./photos";
// ─────────────────────────────────────────────────────────────
// KIMO SAFARIS — every company fact lives here.
// Anything set to null is simply not shown, so we never publish a fake
// phone, address, licence or number. Fill it in and it appears everywhere.
// ─────────────────────────────────────────────────────────────

export const SITE_URL = "https://kimotravelagency.com";

export const company = {
  name: "KIMO Travel Agency",
  // The wordmark alternates between these, every 3 seconds.
  wordmark: ["TRAVEL AGENCY", "SAFARIS"],
  tagline: "Study, work, visit and travel — from Rwanda to the world.",
  phone: "+250 736 151 515" as string | null,
  whatsapp: "250736151515" as string | null, // digits only, for wa.me links
  // First address is the main one. Add the professional addresses here when bought.
  emails: ["kimoagency0@gmail.com"] as string[],
  address: "Prince House, 2nd floor, Remera, Kigali" as string | null,
  hours: "Mon–Sat 09:00 – 18:00" as string | null, // from the Google Business Profile (Sunday closed)
  // Recruitment-abroad licence number from MIFOTRA. Placeholder: shown only once filled in.
  licence: null as string | null,
};

// Google Business Profile "Kimo Travel Agency" (live since 28 Nov 2026, Prince House, Remera).
// cid = Google's own number for the place; placeId is built from it (ChIJ…).
export const google = {
  cid: "2772036548636523150",
  placeId: "ChIJdbp3ss-n3BkRjjrh2Y1AeCY",
  maps: "https://maps.google.com/?cid=2772036548636523150",
  review: "https://search.google.com/local/writereview?placeid=ChIJdbp3ss-n3BkRjjrh2Y1AeCY",
};

// Licences, accreditations and memberships — shown only once real (e.g. RDB, RTTA, IATA).
export const memberships: { name: string; detail: string }[] = [];

// Current offers — shown on the home page only when there is at least one.
export const offers: { title: string; text: string; until?: string; href: string }[] = [];

// Social accounts. A null link shows the logo greyed out and not clickable.
export const socials: { id: "whatsapp" | "instagram" | "tiktok" | "linkedin"; label: string; href: string | null }[] = [
  { id: "whatsapp", label: "WhatsApp Channel", href: null },
  { id: "whatsapp", label: "WhatsApp Group", href: null },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/kimo_travel_agency" },
  { id: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@first_option_int" },
  { id: "linkedin", label: "LinkedIn", href: null },
];

export type Purpose = "study" | "work" | "visit" | "travel" | "live";

export const purposes: { id: Purpose; label: string; verb: string; href: string }[] = [
  { id: "study", label: "Study", verb: "Study abroad", href: "/study" },
  { id: "work", label: "Work", verb: "Work abroad", href: "/work" },
  { id: "visit", label: "Visit", verb: "Get a visa", href: "/visas" },
  { id: "travel", label: "Travel", verb: "Fly & explore", href: "/travel" },
  { id: "live", label: "Live", verb: "Move & settle", href: "/plan?for=live" },
];

export type Destination = {
  code: string; // ISO 3166-1 alpha-2, lowercase (flag-icons)
  iata: string; // main airport
  city: string;
  country: string;
  tz: string;
  currency: string;
  language: string;
  for: Purpose[];
};

// Popular destinations for people leaving Rwanda. Facts only: time zone,
// money, language. Which services we offer there is confirmed per case.
export const destinations: Destination[] = [
  { code: "ca", iata: "YYZ", city: "Toronto", country: "Canada", tz: "America/Toronto", currency: "CAD", language: "English · French", for: ["study", "work", "visit", "live"] },
  { code: "us", iata: "JFK", city: "New York", country: "United States", tz: "America/New_York", currency: "USD", language: "English", for: ["study", "visit"] },
  { code: "gb", iata: "LHR", city: "London", country: "United Kingdom", tz: "Europe/London", currency: "GBP", language: "English", for: ["study", "visit", "work"] },
  { code: "fr", iata: "CDG", city: "Paris", country: "France", tz: "Europe/Paris", currency: "EUR", language: "French", for: ["study", "visit"] },
  { code: "de", iata: "FRA", city: "Frankfurt", country: "Germany", tz: "Europe/Berlin", currency: "EUR", language: "German", for: ["study", "work", "visit"] },
  { code: "be", iata: "BRU", city: "Brussels", country: "Belgium", tz: "Europe/Brussels", currency: "EUR", language: "French · Dutch", for: ["study", "visit"] },
  { code: "pl", iata: "WAW", city: "Warsaw", country: "Poland", tz: "Europe/Warsaw", currency: "PLN", language: "Polish", for: ["study", "work"] },
  { code: "mt", iata: "MLA", city: "Valletta", country: "Malta", tz: "Europe/Malta", currency: "EUR", language: "English · Maltese", for: ["study", "work"] },
  { code: "cy", iata: "LCA", city: "Nicosia", country: "Cyprus", tz: "Asia/Nicosia", currency: "EUR", language: "Greek · English", for: ["study"] },
  { code: "tr", iata: "IST", city: "Istanbul", country: "Türkiye", tz: "Europe/Istanbul", currency: "TRY", language: "Turkish", for: ["study", "visit"] },
  { code: "ae", iata: "DXB", city: "Dubai", country: "United Arab Emirates", tz: "Asia/Dubai", currency: "AED", language: "Arabic · English", for: ["work", "visit", "travel"] },
  { code: "qa", iata: "DOH", city: "Doha", country: "Qatar", tz: "Asia/Qatar", currency: "QAR", language: "Arabic · English", for: ["work", "visit"] },
  { code: "my", iata: "KUL", city: "Kuala Lumpur", country: "Malaysia", tz: "Asia/Kuala_Lumpur", currency: "MYR", language: "Malay · English", for: ["study"] },
  { code: "mu", iata: "MRU", city: "Port Louis", country: "Mauritius", tz: "Indian/Mauritius", currency: "MUR", language: "English · French", for: ["study", "travel"] },
  { code: "cn", iata: "PVG", city: "Shanghai", country: "China", tz: "Asia/Shanghai", currency: "CNY", language: "Mandarin", for: ["study", "visit"] },
  { code: "au", iata: "SYD", city: "Sydney", country: "Australia", tz: "Australia/Sydney", currency: "AUD", language: "English", for: ["study", "visit"] },
];

// Country pages (/destinations/<slug>): one page per destination with everything about going there.
export const destSlug = (country: string) => country.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const destPhoto: Partial<Record<string, PhotoName>> = { ca: "toronto", us: "new-york", gb: "london", fr: "paris", de: "frankfurt", ae: "dubai", tr: "istanbul", cn: "shanghai", au: "sydney", mu: "mauritius" };
export const destRegion: Record<string, string> = { ca: "North America", us: "North America", gb: "Europe", fr: "Europe", de: "Europe", be: "Europe", pl: "Europe", mt: "Europe", cy: "Europe", tr: "Middle East & Türkiye", ae: "Middle East & Türkiye", qa: "Middle East & Türkiye", my: "Asia & Pacific", cn: "Asia & Pacific", au: "Asia & Pacific", mu: "Africa & islands" };

// Destinations grouped by region, each with real photos of its cities (src/content/photos.ts).
export const regions: { name: string; cities: string; photos: PhotoName[]; href: string }[] = [
  { name: "Europe", cities: "Paris · London · Frankfurt · Brussels · Warsaw · Malta · Cyprus", photos: ["london", "paris-sunset"], href: "/plan?to=fr" },
  { name: "North America", cities: "New York · Toronto", photos: ["new-york", "manhattan"], href: "/plan?to=us" },
  { name: "Middle East & Türkiye", cities: "Dubai · Doha · Istanbul", photos: ["dubai", "istanbul"], href: "/plan?to=ae" },
  { name: "Asia & Pacific", cities: "Shanghai · Kuala Lumpur · Sydney", photos: ["shanghai", "sydney"], href: "/plan?to=cn" },
  { name: "Africa & islands", cities: "Mauritius · Kenya · Tanzania", photos: ["mauritius", "serengeti"], href: "/plan?to=mu" },
];

// Rwanda experiences — real places. Prices are quoted per trip, never invented.
export const rwandaTrips = [
  { href: "/tours/gorillas-golden-monkeys-3-days", photo: "gorilla-rwanda" as const, photos: ["gorilla-rwanda", "gorilla-leaves"] as PhotoName[], name: "Gorilla trekking", place: "Volcanoes National Park", days: "1–3 days", note: "Permits are limited and sell out — book early." },
  { href: "/tours/akagera-big-five-2-days", photo: "akagera" as const, photos: ["akagera", "safari-elephant"] as PhotoName[], name: "Big Five safari", place: "Akagera National Park", days: "1–2 days", note: "Savannah game drives in the east of Rwanda." },
  { href: "/tours/nyungwe-chimps-canopy-3-days", photo: "nyungwe" as const, photos: ["nyungwe"] as PhotoName[], name: "Canopy walk & chimps", place: "Nyungwe National Park", days: "2–3 days", note: "Rainforest walkway high above the trees." },
  { href: "/tours/lake-kivu-escape-3-days", photo: "lake-kivu" as const, photos: ["lake-kivu"] as PhotoName[], name: "Lake Kivu escape", place: "Rubavu · Karongi", days: "2–4 days", note: "Beaches, boat trips and coffee islands." },
  { href: "/tours/kigali-city-day", photo: "kigali-street" as const, photos: ["kigali-street", "kigali"] as PhotoName[], name: "Kigali city day", place: "Kigali", days: "1 day", note: "Memorial, markets, art and the car-free zone." },
];

export const faqs = [
  {
    q: "How long does a visa take?",
    a: "It depends on the country and the visa type. Tourist visas can take days to weeks; student visas and work permits often take several weeks. We tell you the expected time for your case before you pay anything.",
  },
  {
    q: "Do you guarantee my visa?",
    a: "No one honest can. The embassy or immigration office decides. What we do is make your application complete, correct and on time — and tell you plainly if your case is weak before you spend money.",
  },
  {
    q: "What does it cost?",
    a: "It depends on the service and the destination. You get a written price before we start: our fee, embassy fees and any other costs, each shown separately. No hidden fees.",
  },
  {
    q: "Can you find me a job abroad?",
    a: "We only share jobs we have checked with the employer. You will never pay to 'reserve' a job. If anyone asks you to, that is a scam — see our Safety page.",
  },
  {
    q: "Which documents do I need?",
    a: "Usually: a valid passport, photos, and proof for your purpose (admission letter, job contract or invitation), plus proof of money. We give you a personal checklist for your exact case.",
  },
  {
    q: "Can I start online?",
    a: "Yes. Tell us your plan on the Plan page; an advisor calls or messages you, usually the same working day.",
  },
];

export const steps = [
  { n: "01", title: "Tell us your plan", text: "Where, why and when. Two minutes, online or at the office." },
  { n: "02", title: "Get a clear plan & price", text: "Your options, documents, timeline and full cost, in writing." },
  { n: "03", title: "We prepare everything", text: "Applications, forms, appointments, bookings — checked twice." },
  { n: "04", title: "Track every step", text: "You always know what is done and what is next." },
  { n: "05", title: "Fly, land, settle", text: "Tickets, arrival tips and someone to call when you get there." },
];

// Our team. Only facts the person gave us; anything not given yet stays null and shows as a calm placeholder.
// Photos: put the file in public/team/ (e.g. public/team/ceo.webp) and set photo: "/team/ceo.webp".
export type TeamSocial = "instagram" | "facebook" | "tiktok" | "x";
export type TeamMember = {
  role: string; tier: "lead" | "senior" | "staff";
  name: string | null; initials?: string; photo: string | null; about?: string; extra?: string;
  phone?: string; whatsapp?: string; emails?: string[]; sites?: string[];
  socials?: Record<TeamSocial, string | null>;
};
export const team: TeamMember[] = [
  { role: "CEO", tier: "lead", name: null, photo: null },
  {
    role: "IT Lead", tier: "senior", name: "ISHIMWE KIRABO Gyslain", initials: "IK", photo: null,
    about: "Builds and runs this website and our systems.", extra: "Founder of Kinya Inc.",
    phone: "+250793547662", whatsapp: "250793547662",
    emails: ["ghslainkirabo@gmail.com", "kesmok33@gmail.com"],
    sites: ["elitejobsrwanda.com", "kimotravelagency.com", "kinyavibe.net"],
    socials: { instagram: null, facebook: null, tiktok: null, x: null },
  },
  { role: "Manager", tier: "senior", name: null, photo: null },
  { role: "IT Assistant", tier: "staff", name: null, photo: null },
  { role: "Receptionist", tier: "staff", name: null, photo: null },
  { role: "Sales Officer", tier: "staff", name: null, photo: null },
];
