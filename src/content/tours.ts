// Tour packages. Places, routes and drive times are real; prices are quoted per
// trip in writing (park permits are set by the authorities and change).

export type Comfort = "Budget" | "Mid-range" | "Luxury";

export type Tour = {
  slug: string;
  name: string;
  days: number;
  countries: string[]; // ISO codes for flags
  start: string;
  end: string;
  style: string[]; // e.g. Primates, Wildlife
  comfort: Comfort[];
  summary: string;
  highlights: string[];
  itinerary: { day: string; title: string; text: string }[];
  includes: string[];
  excludes: string[];
  bestTime: string;
  art: [string, string]; // two colours for the cover art
};

const commonIncludes = [
  "Private 4×4 vehicle with a professional driver-guide",
  "Accommodation in your chosen comfort level",
  "Meals as listed in the plan",
  "Park entrance fees and activity permits named in the plan",
  "Drinking water in the vehicle",
];
const commonExcludes = ["International flights", "Visa fees", "Travel insurance", "Tips and personal items", "Drinks other than water"];

export const tours: Tour[] = [
  {
    slug: "gorilla-day-trek",
    name: "1-Day Gorilla Trek",
    days: 1,
    countries: ["rw"],
    start: "Kigali",
    end: "Kigali",
    style: ["Primates"],
    comfort: ["Mid-range", "Luxury"],
    summary: "Leave Kigali before dawn, spend an hour with a mountain gorilla family in Volcanoes National Park, and be back the same evening.",
    highlights: ["One hour with a habituated gorilla family", "Scenic drive through the hills to Musanze", "Ideal for short business trips"],
    itinerary: [
      { day: "Day 1", title: "Kigali → Volcanoes National Park → Kigali", text: "Pick-up around 4:30 am, about 2.5 hours' drive to the park headquarters in Kinigi for the 7:00 am briefing. Trek to your assigned gorilla family (1–6 hours depending on the family), one hour with the gorillas, lunch, then drive back to Kigali." },
    ],
    includes: ["Gorilla trekking permit", ...commonIncludes.filter((x) => !x.startsWith("Accommodation"))],
    excludes: commonExcludes,
    bestTime: "All year. June–September and December–February are drier, so trails are easier.",
    art: ["#6B7F5B", "#2E3A2F"],
  },
  {
    slug: "gorillas-golden-monkeys-3-days",
    name: "3-Day Gorillas & Golden Monkeys",
    days: 3,
    countries: ["rw"],
    start: "Kigali",
    end: "Kigali",
    style: ["Primates", "Culture"],
    comfort: ["Budget", "Mid-range", "Luxury"],
    summary: "Two primate treks in the Virunga volcanoes — mountain gorillas and the playful golden monkeys — without rushing.",
    highlights: ["Mountain gorilla trek", "Golden monkey trek in the bamboo forest", "Iby'Iwacu cultural village or Musanze caves"],
    itinerary: [
      { day: "Day 1", title: "Kigali → Musanze", text: "Morning pick-up, optional stop at the Kigali Genocide Memorial, then drive north to Musanze. Afternoon cultural visit. Overnight near the park." },
      { day: "Day 2", title: "Gorilla trekking", text: "Early briefing at Kinigi, trek to your gorilla family and spend one hour with them. Afternoon free to rest." },
      { day: "Day 3", title: "Golden monkeys → Kigali", text: "Morning golden monkey trek in the bamboo zone, lunch, and drive back to Kigali or to the airport." },
    ],
    includes: ["Gorilla and golden monkey permits", ...commonIncludes],
    excludes: commonExcludes,
    bestTime: "All year; drier months June–September and December–February.",
    art: ["#D9C9B2", "#6B7F5B"],
  },
  {
    slug: "akagera-big-five-2-days",
    name: "2-Day Akagera Big Five Safari",
    days: 2,
    countries: ["rw"],
    start: "Kigali",
    end: "Kigali",
    style: ["Wildlife"],
    comfort: ["Budget", "Mid-range", "Luxury"],
    summary: "Savannah, lakes and the Big Five in Rwanda's east — game drives plus a boat trip on Lake Ihema.",
    highlights: ["Game drives for lions, elephants, rhinos, buffaloes and leopards", "Boat trip among hippos and crocodiles", "Sunset over the savannah"],
    itinerary: [
      { day: "Day 1", title: "Kigali → Akagera", text: "About 2.5 hours' drive east. Game drive through the southern park on the way to your lodge, afternoon boat trip on Lake Ihema." },
      { day: "Day 2", title: "Northern plains → Kigali", text: "Early game drive on the northern plains where large animals gather, then drive back to Kigali in the afternoon." },
    ],
    includes: ["Park entrance and boat trip", ...commonIncludes],
    excludes: commonExcludes,
    bestTime: "June–September is best for game viewing.",
    art: ["#C96F4F", "#2E3A2F"],
  },
  {
    slug: "nyungwe-chimps-canopy-3-days",
    name: "3-Day Nyungwe Chimps & Canopy Walk",
    days: 3,
    countries: ["rw"],
    start: "Kigali",
    end: "Kigali",
    style: ["Primates", "Nature"],
    comfort: ["Budget", "Mid-range", "Luxury"],
    summary: "One of Africa's oldest rainforests: track chimpanzees at dawn and walk the canopy bridge above the trees.",
    highlights: ["Chimpanzee tracking", "Canopy walkway high above the forest", "Tea plantations on the way"],
    itinerary: [
      { day: "Day 1", title: "Kigali → Nyungwe", text: "Drive south-west (about 5–6 hours) via Huye, with a stop at the Ethnographic Museum. Overnight near the forest." },
      { day: "Day 2", title: "Chimps & canopy walk", text: "Very early chimpanzee tracking, then the canopy walkway in the afternoon." },
      { day: "Day 3", title: "Nyungwe → Kigali", text: "Optional short forest trail or tea plantation visit, then drive back to Kigali." },
    ],
    includes: ["Chimpanzee tracking and canopy walk permits", ...commonIncludes],
    excludes: commonExcludes,
    bestTime: "All year; drier June–September makes tracking easier.",
    art: ["#4F6142", "#1E241F"],
  },
  {
    slug: "lake-kivu-escape-3-days",
    name: "3-Day Lake Kivu Escape",
    days: 3,
    countries: ["rw"],
    start: "Kigali",
    end: "Kigali",
    style: ["Relax", "Culture"],
    comfort: ["Budget", "Mid-range", "Luxury"],
    summary: "Beaches, boat trips and coffee islands on Rwanda's great lake — the easy way to rest after a busy trip.",
    highlights: ["Boat trip to islands on Lake Kivu", "Coffee farm visit", "Sunset in Rubavu"],
    itinerary: [
      { day: "Day 1", title: "Kigali → Rubavu", text: "About 3 hours' drive west to Rubavu (Gisenyi). Afternoon on the lakeshore." },
      { day: "Day 2", title: "On the lake", text: "Boat trip to the islands and a coffee farm, swimming and free time." },
      { day: "Day 3", title: "Rubavu → Kigali", text: "Relaxed morning, then the drive back to Kigali." },
    ],
    includes: ["Boat trip and coffee visit", ...commonIncludes],
    excludes: commonExcludes,
    bestTime: "All year.",
    art: ["#D9C9B2", "#4F6142"],
  },
  {
    slug: "kigali-city-day",
    name: "Kigali City Day",
    days: 1,
    countries: ["rw"],
    start: "Kigali",
    end: "Kigali",
    style: ["Culture", "History"],
    comfort: ["Budget", "Mid-range"],
    summary: "The capital in one day: remembrance, markets, art and food — perfect on arrival or before a flight.",
    highlights: ["Kigali Genocide Memorial", "Kimironko market and local crafts", "Art galleries and the car-free zone"],
    itinerary: [
      { day: "Day 1", title: "Around Kigali", text: "Morning at the Kigali Genocide Memorial, Kimironko market, lunch in town, galleries and the car-free zone in the afternoon." },
    ],
    includes: ["Private vehicle and guide", "Entrance fees named in the plan", "Lunch"],
    excludes: ["Personal shopping", "Tips"],
    bestTime: "All year.",
    art: ["#C96F4F", "#D9C9B2"],
  },
  {
    slug: "rwanda-classic-7-days",
    name: "7-Day Rwanda Classic",
    days: 7,
    countries: ["rw"],
    start: "Kigali",
    end: "Kigali",
    style: ["Primates", "Wildlife", "Relax"],
    comfort: ["Mid-range", "Luxury"],
    summary: "The whole country in a week: gorillas, Lake Kivu, the Nyungwe rainforest and Akagera's savannah.",
    highlights: ["Gorilla trek", "Lake Kivu", "Chimpanzees and canopy walk", "Big Five game drive"],
    itinerary: [
      { day: "Day 1", title: "Kigali", text: "Arrival, city tour and the Genocide Memorial." },
      { day: "Day 2", title: "Kigali → Musanze", text: "Drive north, cultural afternoon." },
      { day: "Day 3", title: "Gorilla trekking", text: "One hour with a mountain gorilla family." },
      { day: "Day 4", title: "Musanze → Lake Kivu", text: "Drive to Rubavu, afternoon by the lake." },
      { day: "Day 5", title: "Lake Kivu → Nyungwe", text: "Scenic Congo-Nile road along the lake to Nyungwe." },
      { day: "Day 6", title: "Chimps & canopy", text: "Chimpanzee tracking and the canopy walkway." },
      { day: "Day 7", title: "Nyungwe → Kigali", text: "Drive back to Kigali or the airport. (Add 2 days to include Akagera.)" },
    ],
    includes: ["Gorilla, chimpanzee and canopy permits", ...commonIncludes],
    excludes: commonExcludes,
    bestTime: "June–September and December–February.",
    art: ["#2E3A2F", "#C96F4F"],
  },
  {
    slug: "rwanda-uganda-gorillas-8-days",
    name: "8-Day Rwanda & Uganda Gorillas",
    days: 8,
    countries: ["rw", "ug"],
    start: "Kigali",
    end: "Entebbe",
    style: ["Primates", "Wildlife", "Multi-country"],
    comfort: ["Mid-range", "Luxury"],
    summary: "Gorillas on both sides of the border — Volcanoes in Rwanda and Bwindi in Uganda — then Queen Elizabeth's savannah.",
    highlights: ["Two gorilla treks in two countries", "Tree-climbing lions in Queen Elizabeth National Park", "Kazinga Channel boat trip"],
    itinerary: [
      { day: "Day 1", title: "Kigali", text: "Arrival and city tour." },
      { day: "Day 2", title: "Gorillas in Volcanoes NP", text: "Gorilla trek in Rwanda." },
      { day: "Day 3", title: "Cross into Uganda", text: "Border crossing at Cyanika, drive to Bwindi." },
      { day: "Day 4", title: "Gorillas in Bwindi", text: "Second gorilla trek in the Impenetrable Forest." },
      { day: "Day 5", title: "Bwindi → Queen Elizabeth", text: "Drive through Ishasha, home of tree-climbing lions." },
      { day: "Day 6", title: "Game drive & Kazinga Channel", text: "Morning game drive, afternoon boat trip." },
      { day: "Day 7", title: "→ Lake Mburo", text: "Drive east, walking safari possible." },
      { day: "Day 8", title: "→ Entebbe", text: "Drive to Entebbe for your flight." },
    ],
    includes: ["Gorilla permits in both countries", "Park entries and boat trip", ...commonIncludes],
    excludes: [...commonExcludes, "Uganda visa (East African Tourist Visa possible)"],
    bestTime: "June–September and December–February.",
    art: ["#6B7F5B", "#C96F4F"],
  },
];

export const tourStyles = Array.from(new Set(tours.flatMap((t) => t.style)));
