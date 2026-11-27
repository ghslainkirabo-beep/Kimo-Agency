// Visa types by destination and purpose, with the official government page.
// Whether a visa is needed at all depends on the passport — we never guess:
// the finder points to the official checker and an advisor confirms in writing.

export type VisaPurpose = "visit" | "study" | "work";

export type VisaInfo = {
  code: string; // ISO
  country: string;
  zone?: string; // e.g. "Schengen area"
  visit: string;
  study: string;
  work: string;
  official: { label: string; url: string };
  note?: string;
};

export const VISA_UPDATED = "November 2026";

export const visaInfo: VisaInfo[] = [
  { code: "ca", country: "Canada", visit: "Visitor visa (temporary resident visa) or eTA, depending on passport", study: "Study permit (plus visitor visa or eTA to enter)", work: "Work permit — usually needs a job offer and often an employer LMIA", official: { label: "Government of Canada — IRCC", url: "https://www.canada.ca/en/immigration-refugees-citizenship.html" } },
  { code: "us", country: "United States", visit: "B-1/B-2 visitor visa (or ESTA for visa-waiver passports)", study: "F-1 student visa (I-20 from the school)", work: "Employer-sponsored work visa (e.g. H-1B, H-2A, H-2B) — the employer files first", official: { label: "U.S. Department of State — Travel.State.Gov", url: "https://travel.state.gov/content/travel/en/us-visas.html" }, note: "An interview at the U.S. Embassy is usually required." },
  { code: "gb", country: "United Kingdom", visit: "Standard Visitor visa (or ETA for some passports)", study: "Student visa (CAS from the university)", work: "Skilled Worker visa — needs a licensed UK sponsor", official: { label: "GOV.UK — Check if you need a UK visa", url: "https://www.gov.uk/check-uk-visa" } },
  { code: "fr", country: "France", zone: "Schengen area", visit: "Schengen short-stay visa (type C, up to 90 days)", study: "Long-stay student visa (type D)", work: "Long-stay work visa (type D) with an approved work authorisation", official: { label: "France-Visas (official)", url: "https://france-visas.gouv.fr" } },
  { code: "de", country: "Germany", zone: "Schengen area", visit: "Schengen short-stay visa (type C)", study: "National visa for study (type D)", work: "National work visa (type D), e.g. skilled worker or EU Blue Card", official: { label: "German Federal Foreign Office — Visa", url: "https://www.auswaertiges-amt.de/en/visa-service" } },
  { code: "be", country: "Belgium", zone: "Schengen area", visit: "Schengen short-stay visa (type C)", study: "Long-stay student visa (type D)", work: "Single permit / long-stay work visa (type D)", official: { label: "Belgium — Foreign Affairs (visas)", url: "https://diplomatie.belgium.be/en" } },
  { code: "pl", country: "Poland", zone: "Schengen area", visit: "Schengen short-stay visa (type C)", study: "National student visa (type D)", work: "National work visa (type D) with a work permit from the employer", official: { label: "Poland — gov.pl (visas)", url: "https://www.gov.pl/web/diplomacy/visas" } },
  { code: "mt", country: "Malta", zone: "Schengen area", visit: "Schengen short-stay visa (type C)", study: "National student visa (type D)", work: "Single permit (work and residence) via the employer", official: { label: "Identità Malta (official)", url: "https://identita.gov.mt" } },
  { code: "cy", country: "Cyprus", visit: "Cyprus short-stay visa (Cyprus is not yet in Schengen)", study: "Student entry and residence permit", work: "Employment permit via the employer", official: { label: "Republic of Cyprus — Ministry of Foreign Affairs", url: "https://www.mfa.gov.cy" } },
  { code: "tr", country: "Türkiye", visit: "e-Visa or sticker visa, depending on passport", study: "Student visa, then residence permit", work: "Work permit requested by the employer, then work visa", official: { label: "Republic of Türkiye e-Visa (official)", url: "https://www.evisa.gov.tr" } },
  { code: "ae", country: "United Arab Emirates", visit: "Tourist / visit visa (often arranged by an airline, hotel or sponsor)", study: "Student residence visa sponsored by the university", work: "Employment visa and residence sponsored by the employer", official: { label: "UAE — ICP (official)", url: "https://icp.gov.ae" } },
  { code: "qa", country: "Qatar", visit: "Visit visa or visa on arrival, depending on passport", study: "Student residence permit via the university", work: "Work visa and residence permit via the employer", official: { label: "Qatar Ministry of Interior", url: "https://portal.moi.gov.qa" } },
  { code: "my", country: "Malaysia", visit: "Visit pass / eVISA, depending on passport", study: "Student Pass through EMGS (the university applies)", work: "Employment Pass via the employer", official: { label: "Education Malaysia Global Services (students)", url: "https://educationmalaysia.gov.my" } },
  { code: "mu", country: "Mauritius", visit: "Visitor entry, depending on passport", study: "Student visa / permit", work: "Occupation or work permit", official: { label: "Mauritius Passport & Immigration Office", url: "https://passport.govmu.org" } },
  { code: "cn", country: "China", visit: "Tourist visa (L)", study: "Student visa (X1 long / X2 short)", work: "Work visa (Z) with an employer work permit", official: { label: "Chinese Visa Application Service Center", url: "https://www.visaforchina.cn" } },
  { code: "au", country: "Australia", visit: "Visitor visa (subclass 600) or ETA/eVisitor for some passports", study: "Student visa (subclass 500)", work: "Employer-sponsored skilled visa", official: { label: "Australian Department of Home Affairs", url: "https://immi.homeaffairs.gov.au" } },
  { code: "ke", country: "Kenya", visit: "Electronic Travel Authorisation (eTA); the East African Tourist Visa also covers Kenya, Uganda and Rwanda", study: "Student pass", work: "Work permit through the employer", official: { label: "Kenya eTA (official)", url: "https://www.etakenya.go.ke" } },
  { code: "ug", country: "Uganda", visit: "e-Visa, or the East African Tourist Visa (Uganda, Kenya, Rwanda)", study: "Student pass", work: "Work permit through the employer", official: { label: "Uganda e-Immigration (official)", url: "https://visas.immigration.go.ug" } },
  { code: "tz", country: "Tanzania", visit: "e-Visa or visa on arrival, depending on passport", study: "Student residence permit", work: "Work and residence permits through the employer", official: { label: "Tanzania e-Visa (official)", url: "https://visa.immigration.go.tz" } },
  { code: "rw", country: "Rwanda", visit: "Visa on arrival is available to nationals of all countries", study: "Student permit (after admission)", work: "Work permit through Rwanda's Directorate General of Immigration", official: { label: "Rwanda — Directorate General of Immigration and Emigration", url: "https://www.migration.gov.rw" } },
];

// Passports offered in the finder (most common for our clients first).
export const nationalities = [
  "rw", "bi", "cd", "ug", "ke", "tz", "ss", "et", "so", "ng", "gh", "cm", "za", "zm", "zw", "mw", "mz", "sn", "ci", "eg", "ma",
  "us", "ca", "gb", "fr", "de", "be", "nl", "it", "es", "pl", "se", "ch", "tr", "ae", "qa", "sa", "in", "cn", "jp", "kr", "my", "au", "br",
];

export const docsFor: Record<VisaPurpose, string[]> = {
  visit: ["Passport valid 6+ months with blank pages", "Photos to the embassy's size", "Bank statements or a sponsor's letter", "Return ticket on hold and accommodation booking", "Invitation letter if visiting someone", "Proof of ties to home: job, studies, family"],
  study: ["Admission or acceptance letter", "Proof you can pay tuition and living costs", "Transcripts and diplomas (often translated)", "Language test results if required", "Passport, photos and the application form", "Medical check or insurance if required"],
  work: ["Signed job offer or contract from a real employer", "Employer's sponsorship or work permit approval", "Diplomas and work certificates", "Police clearance certificate", "Medical certificate", "Passport and photos"],
};
