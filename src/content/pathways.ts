// Abroad pathways (5 Dec 2026). Facts only, each with its official page. Rules, deadlines and amounts change every
// year — the site always says so and sends people to the official page. KIMO helps prepare the file; it does not
// award scholarships or visas.

export type Scholarship = {
  id: string; name: string; country: string; code: string; level: string;
  cover: "Full" | "Partial" | "Full or partial"; note: string; url: string;
};

export const scholarships: Scholarship[] = [
  { id: "chevening", name: "Chevening Scholarships", country: "United Kingdom", code: "gb", level: "Master's (1 year)", cover: "Full", note: "UK government awards for future leaders: tuition, living allowance and flights.", url: "https://www.chevening.org/scholarships/" },
  { id: "commonwealth", name: "Commonwealth Scholarships", country: "United Kingdom", code: "gb", level: "Master's · PhD", cover: "Full", note: "For citizens of Commonwealth countries — Rwanda is a member.", url: "https://cscuk.fcdo.gov.uk/scholarships/" },
  { id: "daad", name: "DAAD Scholarships", country: "Germany", code: "de", level: "Master's · PhD · research", cover: "Full or partial", note: "Germany's academic exchange service — search its database by subject and level.", url: "https://www.daad.de/en/studying-in-germany/scholarships/" },
  { id: "erasmus", name: "Erasmus Mundus Joint Masters", country: "European Union", code: "eu", level: "Master's", cover: "Full", note: "Study in two or more European countries; scholarships for the best applicants.", url: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en" },
  { id: "fulbright", name: "Fulbright Foreign Student Program", country: "United States", code: "us", level: "Master's · PhD", cover: "Full", note: "Applied through the U.S. Embassy's Fulbright office in your country.", url: "https://foreign.fulbrightonline.org/" },
  { id: "mastercard", name: "Mastercard Foundation Scholars", country: "Africa & worldwide", code: "un", level: "Bachelor's · Master's", cover: "Full", note: "For talented young Africans with financial need, at partner universities.", url: "https://mastercardfdn.org/en/what-we-do/our-programs/mastercard-foundation-scholars-program/" },
  { id: "turkiye", name: "Türkiye Bursları", country: "Türkiye", code: "tr", level: "Bachelor's · Master's · PhD", cover: "Full", note: "Turkish government scholarship: tuition, stipend, housing, flights and Turkish course.", url: "https://www.turkiyeburslari.gov.tr/" },
  { id: "hungary", name: "Stipendium Hungaricum", country: "Hungary", code: "hu", level: "Bachelor's · Master's · PhD", cover: "Full", note: "Hungarian government scholarship for partner countries — check the country list.", url: "https://stipendiumhungaricum.hu/" },
  { id: "japan", name: "MEXT Japanese Government Scholarship", country: "Japan", code: "jp", level: "Bachelor's · Master's · PhD", cover: "Full", note: "Usually applied through the Japanese embassy.", url: "https://www.studyinjapan.go.jp/en/" },
  { id: "korea", name: "Global Korea Scholarship (GKS)", country: "South Korea", code: "kr", level: "Bachelor's · Master's · PhD", cover: "Full", note: "Korean government scholarship with a Korean-language year.", url: "https://www.studyinkorea.go.kr/" },
  { id: "china", name: "Chinese Government Scholarship", country: "China", code: "cn", level: "Bachelor's · Master's · PhD", cover: "Full or partial", note: "Through Campus China or the Chinese embassy.", url: "https://www.campuschina.org/" },
  { id: "australia", name: "Australia Awards Africa", country: "Australia", code: "au", level: "Master's · short courses", cover: "Full", note: "Australian government awards for African professionals — check eligible countries.", url: "https://www.australiaawardsafrica.org/" },
  { id: "sweden", name: "Swedish Institute Scholarships", country: "Sweden", code: "se", level: "Master's", cover: "Full", note: "For global professionals from eligible countries.", url: "https://si.se/en/apply/scholarships/" },
  { id: "holland", name: "Holland Scholarship", country: "Netherlands", code: "nl", level: "Bachelor's · Master's", cover: "Partial", note: "A one-off amount for students from outside Europe, at Dutch universities.", url: "https://www.studyinnl.org/finances/holland-scholarship" },
];

export type Relocate = { code: string; country: string; benefits: string[]; url: string; source: string };

// Benefits are general and well known; the official page decides who qualifies.
export const relocate: Relocate[] = [
  { code: "ca", country: "Canada", benefits: ["Permanent-residence routes for skilled workers and graduates", "Public healthcare for residents", "Study permits that can lead to work after graduation"], url: "https://www.canada.ca/en/immigration-refugees-citizenship.html", source: "Government of Canada (IRCC)" },
  { code: "de", country: "Germany", benefits: ["EU Blue Card for qualified workers", "Opportunity Card to look for work", "Free or low tuition at public universities"], url: "https://www.make-it-in-germany.com/en/", source: "Make it in Germany (federal government)" },
  { code: "gb", country: "United Kingdom", benefits: ["Skilled Worker visa with a licensed employer", "Graduate route after a UK degree", "English-speaking work and study"], url: "https://www.gov.uk/browse/visas-immigration", source: "GOV.UK" },
  { code: "fr", country: "France", benefits: ["Talent passport for skilled profiles", "Low public university fees", "French-speaking — a plus for Rwandans"], url: "https://france-visas.gouv.fr/", source: "France-Visas (official)" },
  { code: "ae", country: "United Arab Emirates", benefits: ["Employer-sponsored work residence", "No personal income tax", "Direct flights from Kigali"], url: "https://icp.gov.ae/en/", source: "UAE Federal Authority (ICP)" },
  { code: "us", country: "United States", benefits: ["Student visas with practical training after study", "Employer-sponsored work visas", "Large university choice"], url: "https://travel.state.gov/content/travel/en/us-visas.html", source: "U.S. Department of State" },
  { code: "au", country: "Australia", benefits: ["Skilled-migration programmes", "Post-study work visas", "Strong student support"], url: "https://immi.homeaffairs.gov.au/", source: "Australian Department of Home Affairs" },
];

/** Documents most countries ask for when someone moves to live, work or study. The official page lists the exact set. */
export const relocateDocs = [
  "Valid passport (usually 6+ months left)",
  "Visa or residence-permit application form",
  "Job contract, admission letter or invitation",
  "Proof of money: bank statements or a sponsor letter",
  "Police clearance (criminal record certificate)",
  "Medical certificate or insurance",
  "Proof of where you will live",
  "Birth and marriage certificates, if family moves too",
  "Diplomas and transcripts, sometimes recognised or translated",
];

export type DocService = { id: string; icon: string; title: string; text: string; free?: boolean; links?: { label: string; url: string }[] };

export const docServices: DocService[] = [
  { id: "visa", icon: "visa", title: "Visa application", text: "We check which visa fits, list every document, fill the forms with you and book the appointment.", links: [{ label: "Visa finder", url: "/visas" }] },
  { id: "passport", icon: "doc", title: "Passport application", text: "Rwandan passports are applied for online on Irembo and handled by the Directorate General of Immigration and Emigration. We help you prepare and submit.", links: [{ label: "Irembo (official)", url: "https://irembo.gov.rw/" }, { label: "Immigration (official)", url: "https://www.migration.gov.rw/" }] },
  { id: "cv", icon: "work", title: "CV preparation", text: "Build your CV here in minutes: one clean template is free, premium designs unlock for $1–$3." },
  { id: "cover", icon: "chat", title: "Cover letter", text: "A free, well-designed cover letter template that fits the job you apply for.", free: true },
  { id: "police", icon: "shield", title: "Police clearance", text: "Criminal record certificate, often asked for visas and jobs abroad — requested on Irembo.", links: [{ label: "Irembo (official)", url: "https://irembo.gov.rw/" }] },
  { id: "translate", icon: "globe", title: "Translations & certified copies", text: "Diplomas, birth and marriage certificates prepared in the language and form the embassy asks for." },
];
