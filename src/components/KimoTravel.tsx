"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import gsap from "gsap";
import { TravelDetail, type TravelDetailData } from "./TravelDetail";

/** KIMO Travel — the full Skyscanner structure and face on this site, with KIMO help.
 *  One search card (Flights / Hotels / Cars / Trips), a filter rail beside the results,
 *  sort tabs (Best / Cheapest / Fastest), leg-by-leg flight rows, a cheap-day calendar,
 *  and hotel cards with score, stars and perks. Every card opens its full detail inside
 *  the site and the team books it — no outside booking page.
 *  Prices are "from" samples in USD; the real price is confirmed in writing. */

type Tab = "flights" | "hotels" | "cars" | "trips";
type Cabin = "economy" | "business";
type Flight = {
  id: string; photo: string; airline: string; fromCode: string; toCode: string; fromCity: string; toCity: string;
  stops: number; stopCity?: string; depTime: string; arrTime: string; depDate: string; arrDate: string; durMin: number;
  price: number; tag?: string; bags: string; co2: number; cabinPrice: Record<Cabin, number>;
};
type Stay = { id: string; photo: string; name: string; place: string; stars: number; rating: number; reviews: number; price: number; per: string; perks: string[]; land: number };
type Car = { id: string; photo: string; name: string; kind: string; seats: number; price: number; bags: string; fuel: string; gear: string };
type Trip = { id: string; photo: string; name: string; place: string; days: string; price: number; note: string };

const dur = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;

const flights: Flight[] = [
  { id: "london", photo: "px-london", airline: "Kigali Airways partner", fromCode: "KGL", toCode: "LHR", fromCity: "Kigali", toCity: "London", stops: 1, stopCity: "Addis Ababa", depTime: "23:05", arrTime: "06:40", depDate: "Fri 12 Dec", arrDate: "Sat 13 Dec", durMin: 695, price: 640, tag: "Cheapest", bags: "Checked bag included", co2: 842, cabinPrice: { economy: 640, business: 1590 } },
  { id: "dubai", photo: "px-dubai", airline: "Emirates partner", fromCode: "KGL", toCode: "DXB", fromCity: "Kigali", toCity: "Dubai", stops: 0, depTime: "02:15", arrTime: "08:20", depDate: "Thu 11 Dec", arrDate: "Thu 11 Dec", durMin: 365, price: 520, tag: "Fastest", bags: "30 kg checked", co2: 610, cabinPrice: { economy: 520, business: 1380 } },
  { id: "nairobi", photo: "jet-sky", airline: "Kenya Airways partner", fromCode: "KGL", toCode: "NBO", fromCity: "Kigali", toCity: "Nairobi", stops: 0, depTime: "07:30", arrTime: "09:45", depDate: "Daily", arrDate: "Daily", durMin: 135, price: 310, bags: "Checked bag included", co2: 210, cabinPrice: { economy: 310, business: 760 } },
  { id: "berlin", photo: "px-berlin", airline: "European partner", fromCode: "KGL", toCode: "BER", fromCity: "Kigali", toCity: "Berlin", stops: 1, stopCity: "Brussels", depTime: "23:05", arrTime: "10:15", depDate: "Fri 12 Dec", arrDate: "Sat 13 Dec", durMin: 850, price: 715, bags: "Checked bag included", co2: 905, cabinPrice: { economy: 715, business: 1740 } },
  { id: "paris", photo: "paris-aerial-sunset", airline: "Air France partner", fromCode: "KGL", toCode: "CDG", fromCity: "Kigali", toCity: "Paris", stops: 0, depTime: "22:40", arrTime: "06:05", depDate: "Sat 13 Dec", arrDate: "Sun 14 Dec", durMin: 565, price: 690, tag: "Direct", bags: "Checked bag included", co2: 780, cabinPrice: { economy: 690, business: 1820 } },
  { id: "newyork", photo: "new-york", airline: "US partner airline", fromCode: "KGL", toCode: "JFK", fromCity: "Kigali", toCity: "New York", stops: 1, stopCity: "Doha", depTime: "23:05", arrTime: "14:20", depDate: "Fri 12 Dec", arrDate: "Sat 13 Dec", durMin: 1215, price: 980, bags: "2 checked bags", co2: 1420, cabinPrice: { economy: 980, business: 2950 } },
  { id: "london-direct", photo: "airport", airline: "British partner", fromCode: "KGL", toCode: "LHR", fromCity: "Kigali", toCity: "London", stops: 0, depTime: "08:50", arrTime: "16:25", depDate: "Sat 13 Dec", arrDate: "Sat 13 Dec", durMin: 615, price: 755, tag: "Direct", bags: "Checked bag included", co2: 795, cabinPrice: { economy: 755, business: 2010 } },
  { id: "dubai-stop", photo: "jet-sky", airline: "Middle East partner", fromCode: "KGL", toCode: "DXB", fromCity: "Kigali", toCity: "Dubai", stops: 1, stopCity: "Doha", depTime: "19:40", arrTime: "09:10", depDate: "Fri 12 Dec", arrDate: "Sat 13 Dec", durMin: 510, price: 485, tag: "Cheapest", bags: "Checked bag included", co2: 640, cabinPrice: { economy: 485, business: 1290 } },
];

const stays: Stay[] = [
  { id: "kigali-hotel", photo: "hotel-room", name: "Remera Park Hotel", place: "Remera, Kigali · near the airport", stars: 4, rating: 8.7, reviews: 412, price: 58, per: "night", perks: ["Breakfast", "Free shuttle", "Pool"], land: 2.4 },
  { id: "kigali-heights", photo: "apartment", name: "Kigali Heights Serviced Apartments", place: "Kacyiru, Kigali · near embassies", stars: 5, rating: 9.1, reviews: 638, price: 95, per: "night", perks: ["Kitchen", "Long stay discount"], land: 3.1 },
  { id: "dubai-hotel", photo: "hotel-room", name: "Deira Business Hotel", place: "Deira, Dubai · near the metro", stars: 4, rating: 8.4, reviews: 1024, price: 72, per: "night", perks: ["Breakfast", "Metro 3 min"], land: 1.8 },
  { id: "student-room", photo: "apartment", name: "Student Campus Residence", place: "Near your university abroad", stars: 3, rating: 8.2, reviews: 287, price: 320, per: "month", perks: ["All bills included", "Furnished"], land: 0.6 },
  { id: "london-hotel", photo: "hotel-room", name: "Bloomsbury Lodge Hotel", place: "Bloomsbury, London · near the tube", stars: 3, rating: 8.0, reviews: 1893, price: 112, per: "night", perks: ["Breakfast", "Tube 5 min"], land: 4.2 },
];

const cars: Car[] = [
  { id: "suv", photo: "akagera", name: "Toyota Land Cruiser 4x4", kind: "Safari & family trips", seats: 7, price: 120, bags: "6 bags", fuel: "Diesel", gear: "Automatic" },
  { id: "sedan", photo: "kigali-street", name: "Comfort sedan with driver", kind: "City & airport transfer", seats: 4, price: 45, bags: "3 bags", fuel: "Petrol", gear: "Automatic" },
  { id: "van", photo: "office-team", name: "Group van with driver", kind: "Groups & events", seats: 12, price: 160, bags: "10 bags", fuel: "Diesel", gear: "Manual" },
];

const trips: Trip[] = [
  { id: "gorilla", photo: "gorilla-rwanda", name: "Gorilla Day Trek", place: "Volcanoes National Park", days: "1 day", price: 780, note: "Permits, guide and lunch included" },
  { id: "akagera", photo: "akagera", name: "Akagera Big Five", place: "Akagera National Park", days: "2 days", price: 420, note: "Lodge, game drive and boat ride" },
  { id: "nyungwe", photo: "traveler", name: "Nyungwe Forest & Canopy", place: "Nyungwe National Park", days: "3 days", price: 510, note: "Chimpanzee trek and canopy walk" },
];

const money = (tx: (s: string) => string, n: number) => tx("from") + " $" + n.toLocaleString("en-US");
type SortKey = "best" | "cheap" | "fast";
const sortLabel: Record<SortKey, string> = { best: "Best", cheap: "Cheapest", fast: "Fastest" };

/** Cheap-day samples for the calendar: a small walk so prices move day to day. */
function dayPrice(seed: number, base: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  const r = x - Math.floor(x);
  return Math.round(base * (0.78 + r * 0.44));
}

/* ---------------- small pieces ---------------- */

function FromTo({ code, city, time }: { code: string; city: string; time: string }) {
  return (
    <span className="kt-end">
      <b className="tnum">{time}</b>
      <span className="kt-end-city">{city} <small>{code}</small></span>
    </span>
  );
}

function LegLine({ stops, stopCity, durMin }: { stops: number; stopCity?: string; durMin: number }) {
  const dots = stops === 0 ? 0 : 1;
  return (
    <span className="kt-leg">
      <span className="kt-leg-time tnum">{dur(durMin)}</span>
      <span className="kt-leg-track" aria-hidden="true">
        <i className="kt-leg-dot" />
        {Array.from({ length: dots }).map((_, i) => <i key={i} className="kt-leg-dot kt-leg-stop" />)}
        <i className="kt-leg-dot" />
      </span>
      <span className="kt-leg-stops">{stops === 0 ? <T>{"Direct"}</T> : <><span className="tnum">{stops}</span> <T>{"stop"}</T>{stopCity ? ` · ${stopCity}` : ""}</>}</span>
    </span>
  );
}

function Rail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="kt-rail-block">
      <legend><T>{title}</T></legend>
      {children}
    </fieldset>
  );
}

function CheckRow({ label, count, on, toggle }: { label: string; count?: number; on: boolean; toggle: () => void }) {
  return (
    <label className="kt-check">
      <input type="checkbox" checked={on} onChange={toggle} />
      <span className="kt-check-label"><T>{label}</T>{count !== undefined && <small className="tnum"> ({count})</small>}</span>
    </label>
  );
}

function RangeRow({ label, min, max, val, set, fmt, step = 20 }: {
  label: string; min: number; max: number; val: number; set: (n: number) => void; fmt: (n: number) => string; step?: number;
}) {
  return (
    <div className="kt-range-row">
      <span className="kt-range-label"><T>{label}</T></span>
      <span className="kt-range-val tnum">{fmt(val)}</span>
      <input type="range" className="kt-range" min={min} max={max} step={step} value={val}
        onChange={(e) => set(Number(e.target.value))} aria-label={label} />
    </div>
  );
}

/* ---------------- the whole thing ---------------- */

export function KimoTravel() {
  const tx = useT();
  const [tab, setTab] = useState<Tab>("flights");
  const [tripType, setTripType] = useState<"return" | "oneway">("return");
  const [from, setFrom] = useState("Kigali (KGL)");
  const [to, setTo] = useState("");
  const [out, setOut] = useState("");
  const [back, setBack] = useState("");
  const [dest, setDest] = useState("");
  const [sort, setSort] = useState<SortKey>("best");
  const [searched, setSearched] = useState(true);
  const [dates, setDates] = useState("");
  const [detail, setDetail] = useState<TravelDetailData | null>(null);
  const [compare, setCompare] = useState<string[]>([]);
  // flight filters
  const [fDirect, setFDirect] = useState(false);
  const [fMaxStops, setFMaxStops] = useState(2);
  const [fMaxPrice, setFMaxPrice] = useState(1200);
  const [fCabin, setFCabin] = useState<Cabin>("economy");
  const [fBag, setFBag] = useState(false);
  const [fMobile, setFMobile] = useState(false);
  // hotel filters
  const [hStars, setHStars] = useState(0);
  const [hMaxPrice, setHMaxPrice] = useState(150);
  const [hBreakfast, setHBreakfast] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-kt-card]", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, stagger: .05, ease: "power3.out", clearProps: "transform,opacity" });
    }, el);
    return () => ctx.revert();
  }, [tab, sort, fDirect, fMaxStops]);

  const flightRows = useMemo(() => {
    let list = flights.map((f) => ({ ...f, shown: f.cabinPrice[fCabin] }));
    const q = to.trim().toLowerCase();
    if (q) list = list.filter((f) => `${f.toCity} ${f.toCode} ${f.id}`.toLowerCase().includes(q.split(" ")[0]));
    list = list.filter((f) => f.shown <= fMaxPrice && f.stops <= fMaxStops);
    if (fDirect) list = list.filter((f) => f.stops === 0);
    if (fBag) list = list.filter((f) => /checked|kg/i.test(f.bags));
    const price = (f: (typeof list)[number]) => f.shown;
    const score = (f: (typeof list)[number]) => f.shown + f.durMin * 0.6 + f.stops * 90;
    if (sort === "cheap") list.sort((a, b) => price(a) - price(b));
    else if (sort === "fast") list.sort((a, b) => a.durMin - b.durMin);
    else list.sort((a, b) => score(a) - score(b));
    return list;
  }, [to, sort, fDirect, fMaxStops, fMaxPrice, fCabin, fBag]);

  const stayRows = useMemo(() => {
    let list = [...stays];
    const q = dest.trim().toLowerCase();
    if (q) list = list.filter((s) => `${s.name} ${s.place}`.toLowerCase().includes(q));
    list = list.filter((s) => s.stars >= hStars && s.price <= hMaxPrice);
    if (hBreakfast) list = list.filter((s) => s.perks.some((p) => /breakfast/i.test(p)));
    return list;
  }, [dest, hStars, hMaxPrice, hBreakfast]);

  const compared = useMemo(() => flights.filter((f) => compare.includes(f.id)), [compare]);

  const go = () => {
    haptic("tap");
    setSearched(true);
    const d = out ? new Date(out + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    const b = tripType === "return" && back ? " – " + new Date(back + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    setDates(d ? `${d}${b}` : "");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  };

  const toggleCompare = (id: string) => {
    haptic("tick");
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c.slice(-2), id]));
  };

  const clearFilters = () => {
    setFDirect(false); setFMaxStops(2); setFMaxPrice(1200); setFCabin("economy"); setFBag(false);
    setHStars(0); setHMaxPrice(150); setHBreakfast(false);
  };

  const openFlight = (f: Flight) => setDetail({
    kind: "Flight",
    title: `${f.fromCity} ${f.fromCode} → ${f.toCity} ${f.toCode}`,
    sub: `${f.airline} · ${tripType === "return" ? tx("Return") : tx("One way")} · ${tx(fCabin === "economy" ? "Economy" : "Business")} · ${dates || tx("dates to confirm")}`,
    cta: "Ask KIMO to book this", href: "/plan?for=travel",
    note: tx("Tap this and our team holds the fare and sends the real price in writing. You pay only when you agree."),
    rows: [
      [tx("Outbound"), `${f.depDate} · ${f.depTime} ${f.fromCode}`],
      [tx("Arrival"), `${f.arrDate} · ${f.arrTime} ${f.toCode}`],
      [tx("Stops"), f.stops === 0 ? tx("Direct") : `${f.stops} · ${f.stopCity ?? ""}`],
      [tx("Flight time"), dur(f.durMin)],
      [tx("Baggage"), f.bags],
      [tx("CO₂"), `${f.co2} kg`],
      [tx("Sample price"), money(tx, f.cabinPrice[fCabin])],
      [tx("Next step"), tx("We confirm the real fare the same working day")],
    ],
  });
  const openStay = (s: Stay) => setDetail({
    kind: "Hotel", title: s.name, sub: s.place, cta: "Ask KIMO for this room", href: "/plan?for=travel",
    note: tx("Our team checks the room, the contract and the deposit with you. Nothing is paid before the written quote."),
    rows: [[tx("Guest score"), `${s.rating} / 10 · ${s.reviews} ${tx("reviews")}`], [tx("Stars"), "★".repeat(s.stars)], [tx("Distance to centre"), `${s.land} km`], [tx("Included"), s.perks.join(" · ")], [tx("Sample price"), `${money(tx, s.price)} / ${s.per}`], [tx("Next step"), tx("We send 3 options near your place")]],
  });
  const openCar = (c: Car) => setDetail({
    kind: "Stay", title: c.name, sub: c.kind, cta: "Book with KIMO help", href: "/plan?for=travel",
    note: tx("A driver you can trust, with the price agreed before you ride."),
    rows: [[tx("Seats"), String(c.seats)], [tx("Gearbox"), c.gear], [tx("Baggage"), c.bags], [tx("Fuel"), c.fuel], [tx("Sample price"), `${money(tx, c.price)} / ${tx("day")}`], [tx("Next step"), tx("We confirm pickup place and time")]],
  });
  const openTrip = (t: Trip) => setDetail({
    kind: "Stay", title: t.name, sub: `${t.place} · ${t.days}`, cta: "Plan this trip with KIMO", href: "/tours",
    note: tx(t.note),
    rows: [[tx("Where"), t.place], [tx("Length"), t.days], [tx("Sample price"), money(tx, t.price)], [tx("Next step"), tx("Tell us your dates — permits included")]],
  });

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "flights", label: "Flights", icon: "plane" },
    { id: "hotels", label: "Hotels & stays", icon: "hotel" },
    { id: "cars", label: "Cars & transfers", icon: "car" },
    { id: "trips", label: "Rwanda trips", icon: "leaf" },
  ];

  const inp = "kt-inp";
  const cheapest = flightRows.length ? Math.min(...flightRows.map((f) => f.shown)) : 0;
  const directCount = flights.filter((f) => f.stops === 0).length;

  // Cheap-day calendar: next 14 days from today, anchored on the cheapest route.
  const calDays = useMemo(() => {
    const base = [...flights].sort((a, b) => a.price - b.price)[0]?.price ?? 500;
    const outList: { key: string; dow: string; day: string; price: number; cheap: boolean }[] = [];
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      outList.push({
        key: d.toISOString().slice(0, 10),
        dow: d.toLocaleDateString("en-GB", { weekday: "short" }),
        day: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        price: dayPrice(i + 3, base),
        cheap: false,
      });
    }
    const min = Math.min(...outList.map((d) => d.price));
    outList.forEach((d) => { d.cheap = d.price === min; });
    return outList;
  }, []);

  const filterActive = fDirect || fMaxStops < 2 || fMaxPrice < 1200 || fBag || fCabin !== "economy" || hStars > 0 || hMaxPrice < 150 || hBreakfast;

  return (
    <div ref={rootRef} className="kt">
      {/* ---------- search card ---------- */}
      <div className="kt-search">
        <div className="kt-tabs" role="tablist" aria-label={tx("Travel search")}>
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} data-on={tab === t.id || undefined}
              className="kt-tab" onClick={() => { setTab(t.id); setSearched(true); haptic("tick"); }}>
              <Icon name={t.icon} size={17} strokeWidth={2} /><span><T>{t.label}</T></span>
            </button>
          ))}
        </div>

        {tab === "flights" && (
          <>
            <div className="kt-seg" role="radiogroup" aria-label={tx("Trip type")}>
              {(["return", "oneway"] as const).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={tripType === k} className="kt-seg-btn" data-on={tripType === k || undefined}
                  onClick={() => { setTripType(k); haptic("tick"); }}>
                  <T>{k === "return" ? "Return" : "One way"}</T>
                </button>
              ))}
            </div>
            <div className="kt-grid">
              <label className="kt-field"><span><T>{"From"}</T></span>
                <input className={inp} value={from} onChange={(e) => setFrom(e.target.value)} placeholder={tx("City or airport")} />
              </label>
              <label className="kt-field"><span><T>{"To"}</T></span>
                <input className={inp} value={to} onChange={(e) => setTo(e.target.value)} placeholder={tx("London, Dubai, Nairobi…")} />
              </label>
              <label className="kt-field"><span><T>{"Depart"}</T></span>
                <input type="date" className={inp} value={out} onChange={(e) => setOut(e.target.value)} />
              </label>
              {tripType === "return" ? (
                <label className="kt-field"><span><T>{"Return"}</T></span>
                  <input type="date" className={inp} value={back} min={out} onChange={(e) => setBack(e.target.value)} />
                </label>
              ) : (
                <label className="kt-field"><span><T>{"Cabin"}</T></span>
                  <select className={inp} value={fCabin} onChange={(e) => setFCabin(e.target.value as Cabin)}>
                    <option value="economy">{tx("Economy")}</option>
                    <option value="business">{tx("Business")}</option>
                  </select>
                </label>
              )}
              <label className="kt-field"><span><T>{"Travellers & cabin"}</T></span>
                <select className={inp} defaultValue="1-adult-economy">
                  <option value="1-adult-economy">{tx("1 adult, economy")}</option>
                  <option value="2-adults-economy">{tx("2 adults, economy")}</option>
                  <option value="1-adult-business">{tx("1 adult, business")}</option>
                  <option value="family-economy">{tx("Family, economy")}</option>
                </select>
              </label>
            </div>
          </>
        )}

        {(tab === "hotels" || tab === "cars" || tab === "trips") && (
          <div className="kt-grid">
            <label className="kt-field"><span><T>{"Destination"}</T></span>
              <input className={inp} value={dest} onChange={(e) => setDest(e.target.value)} placeholder={tx("City, hotel or park…")} />
            </label>
            <label className="kt-field"><span><T>{"Check-in / start"}</T></span>
              <input type="date" className={inp} value={out} onChange={(e) => setOut(e.target.value)} />
            </label>
            {tab === "hotels" && (
              <label className="kt-field"><span><T>{"Guests & rooms"}</T></span>
                <select className={inp} defaultValue="2g1r">
                  <option value="2g1r">{tx("2 guests, 1 room")}</option>
                  <option value="1g1r">{tx("1 guest, 1 room")}</option>
                  <option value="fam2r">{tx("Family, 2 rooms")}</option>
                </select>
              </label>
            )}
            {tab === "trips" && (
              <label className="kt-field"><span><T>{"Who is coming"}</T></span>
                <select className={inp} defaultValue="2p">
                  <option value="2p">{tx("2 people")}</option>
                  <option value="1p">{tx("1 person")}</option>
                  <option value="fam">{tx("Family group")}</option>
                </select>
              </label>
            )}
            {tab === "cars" && (
              <label className="kt-field"><span><T>{"Pickup place"}</T></span>
                <input className={inp} defaultValue="Kigali Airport (KGL)" />
              </label>
            )}
          </div>
        )}

        <button type="button" className="btn btn-gold kt-go" onClick={go}>
          <Icon name="plane" size={18} /> <T>{"Search with KIMO help"}</T>
        </button>
        <p className="kt-hint">
          <Icon name="shield" size={14} /> <T>{"We search for you and send real prices in writing. Tap any result to see the full detail here — you never leave this site to book."}</T>
        </p>
      </div>

      {/* ---------- cheap days (flights only) ---------- */}
      {tab === "flights" && (
        <div className="kt-cal" aria-label={tx("Cheapest days")}>
          <p className="kt-cal-h"><T>{"Cheapest days to fly"}</T><small><T>{"Sample fares — tap a day and we search it for you"}</T></small></p>
          <div className="kt-cal-row">
            {calDays.map((d) => (
              <button key={d.key} type="button" className="kt-cal-day" data-cheap={d.cheap || undefined}
                onClick={() => { setOut(d.key); if (tripType === "return") { const b = new Date(d.key + "T00:00:00"); b.setDate(b.getDate() + 7); setBack(b.toISOString().slice(0, 10)); } setSearched(true); haptic("tap"); }}>
                <span className="kt-cal-dow">{d.dow}</span>
                <span className="kt-cal-date tnum">{d.day}</span>
                <span className="kt-cal-price tnum">${d.price}</span>
                {d.cheap && <span className="kt-cal-tag"><T>{"Cheapest"}</T></span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ---------- results with filter rail ---------- */}
      <div ref={resultsRef} className="kt-results scroll-mt-28">
        {(tab === "flights" || tab === "hotels") && (
          <button type="button" className="kt-filter-toggle lg:hidden" aria-expanded={fMobile}
            onClick={() => { setFMobile(!fMobile); haptic("tick"); }}>
            <Icon name="doc" size={16} /> <T>{"Filters"}</T>{filterActive ? " · " : ""}{filterActive ? <span className="kt-filter-on"><T>{"on"}</T></span> : null}
            <Icon name="chevron" size={15} className={fMobile ? "-rotate-180 transition" : "transition"} />
          </button>
        )}

        <div className="kt-shell" data-fopen={fMobile || undefined}>
          {(tab === "flights" || tab === "hotels") && (
            <aside className="kt-rail" aria-label={tx("Filters")}>
              <div className="kt-rail-head">
                <h3><T>{"Filters"}</T></h3>
                <button type="button" className="kt-link" onClick={clearFilters}><T>{"Clear all"}</T></button>
              </div>

              {tab === "flights" && (
                <>
                  <Rail title="Stops">
                    <CheckRow label="Direct" count={directCount} on={fDirect} toggle={() => setFDirect(!fDirect)} />
                    <div className="kt-radio-row">
                      {(["Any stops", "Up to 1 stop", "Direct only"] as const).map((l, i) => (
                        <label key={l} className="kt-check">
                          <input type="radio" name="kt-stops" checked={fMaxStops === i + (i === 0 ? 2 : i) && (i === 2 ? fDirect : true)} readOnly
                            onClick={() => { if (i === 2) { setFDirect(true); setFMaxStops(0); } else if (i === 1) { setFDirect(false); setFMaxStops(1); } else { setFDirect(false); setFMaxStops(2); } }} />
                          <span className="kt-check-label"><T>{l}</T></span>
                        </label>
                      ))}
                    </div>
                  </Rail>
                  <Rail title="Price">
                    <RangeRow label="Max price" min={300} max={2000} val={fMaxPrice} set={setFMaxPrice} fmt={(n) => "$" + n} step={25} />
                  </Rail>
                  <Rail title="Cabin">
                    <div className="kt-piece-row">
                      {(["economy", "business"] as Cabin[]).map((c) => (
                        <button key={c} type="button" className="kt-piece" data-on={fCabin === c || undefined}
                          onClick={() => { setFCabin(c); haptic("tick"); }}>
                          <T>{c === "economy" ? "Economy" : "Business"}</T>
                        </button>
                      ))}
                    </div>
                  </Rail>
                  <Rail title="Baggage">
                    <CheckRow label="Checked bag included" on={fBag} toggle={() => setFBag(!fBag)} />
                  </Rail>
                </>
              )}

              {tab === "hotels" && (
                <>
                  <Rail title="Stars">
                    <div className="kt-piece-row">
                      {[0, 3, 4, 5].map((s) => (
                        <button key={s} type="button" className="kt-piece" data-on={hStars === s || undefined}
                          onClick={() => { setHStars(s); haptic("tick"); }}>
                          {s === 0 ? <T>{"Any"}</T> : `${s}★+`}
                        </button>
                      ))}
                    </div>
                  </Rail>
                  <Rail title="Price per night">
                    <RangeRow label="Max price" min={40} max={200} val={hMaxPrice} set={setHMaxPrice} fmt={(n) => "$" + n} step={5} />
                  </Rail>
                  <Rail title="Included">
                    <CheckRow label="Breakfast" on={hBreakfast} toggle={() => setHBreakfast(!hBreakfast)} />
                  </Rail>
                </>
              )}

              <p className="kt-rail-note"><Icon name="shield" size={14} /> <T>{"Filters change the sample list. Your real fare is confirmed by our team."}</T></p>
            </aside>
          )}

          <div className="kt-main">
            {tab === "flights" && (
              <>
                <div className="kt-sortbar">
                  <div className="kt-sort" role="tablist" aria-label={tx("Sort results")}>
                    {(["best", "cheap", "fast"] as SortKey[]).map((k) => {
                      const first = flightRows[0];
                      const sub = k === "cheap" && first ? `$${first.shown}` : k === "fast" && first ? dur(first.durMin) : k === "best" && first ? `$${cheapest}` : "";
                      return (
                        <button key={k} type="button" role="tab" aria-selected={sort === k} data-on={sort === k || undefined} className="kt-sort-btn"
                          onClick={() => { setSort(k); haptic("tick"); }}>
                          <span><T>{sortLabel[k]}</T></span>
                          {sub && <small className="kt-sort-sub tnum">{sub}</small>}
                        </button>
                      );
                    })}
                  </div>
                  <span className="kt-count tnum">{flightRows.length} <T>{"results"}</T>{dates ? ` · ${dates}` : ""}</span>
                </div>

                <div className="kt-list">
                  {flightRows.map((f) => (
                    <article key={f.id} data-kt-card className="kt-flight2">
                      <span className="kt-f2-photo">
                        {/* eslint-disable-next-line @next/next/no-img-element -- licensed local WebP photos */}
                        <img src={`/photos/${f.photo}-800.webp`} srcSet={`/photos/${f.photo}-800.webp 800w, /photos/${f.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 20vw, 40vw" alt="" loading="lazy" decoding="async" />
                        {f.tag && <span className="kt-f-tag">{f.tag}</span>}
                      </span>
                      <button type="button" className="kt-f2-open" onClick={() => { haptic("tap"); openFlight(f); }} aria-label={`${tx("See detail")}: ${f.fromCity} → ${f.toCity}`}>
                        <span className="kt-f2-legs">
                          <span className="kt-f2-out">
                            <FromTo code={f.fromCode} city={f.fromCity} time={f.depTime} />
                            <LegLine stops={f.stops} stopCity={f.stopCity} durMin={f.durMin} />
                            <FromTo code={f.toCode} city={f.toCity} time={f.arrTime} />
                          </span>
                          {tripType === "return" && (
                            <span className="kt-f2-back">
                              <FromTo code={f.toCode} city={f.toCity} time={f.arrTime} />
                              <LegLine stops={f.stops} stopCity={f.stopCity} durMin={f.durMin} />
                              <FromTo code={f.fromCode} city={f.fromCity} time={f.depTime} />
                              <span className="kt-f2-backtag"><T>{"Return leg — shown in detail"}</T></span>
                            </span>
                          )}
                          <span className="kt-f2-meta">{f.airline} · {f.depDate} → {f.arrDate} · {f.bags} · CO₂ {f.co2} kg</span>
                        </span>
                      </button>
                      <span className="kt-f2-side">
                        <b className="tnum">${f.cabinPrice[fCabin]}</b>
                        <small><T>{"per person"}</T></small>
                        {f.stops === 0 && <span className="kt-chip"><T>{"Direct"}</T></span>}
                        <label className="kt-compare">
                          <input type="checkbox" checked={compare.includes(f.id)} onChange={() => toggleCompare(f.id)} />
                          <span><T>{"Compare"}</T></span>
                        </label>
                        <button type="button" className="kt-select" onClick={() => { haptic("tap"); openFlight(f); }}>
                          <T>{"See detail"}</T> <Icon name="arrow" size={14} className="-rotate-45" />
                        </button>
                        <small className="kt-f2-note"><T>{"KIMO books it for you"}</T></small>
                      </span>
                    </article>
                  ))}
                  {flightRows.length === 0 && <p className="kt-empty"><T>{"No sample matches those filters. Clear a filter — or search anyway and our team will send real fares for your route."}</T></p>}
                </div>
              </>
            )}

            {tab === "hotels" && (
              <div className="kt-hlist">
                {stayRows.map((s) => (
                  <article key={s.id} data-kt-card className="kt-hotel">
                    <button type="button" className="kt-hotel-open" onClick={() => { haptic("tap"); openStay(s); }}>
                      <span className="sky2-photo kt-h-photo">
                        {/* eslint-disable-next-line @next/next/no-img-element -- licensed local WebP photos */}
                        <img src={`/photos/${s.photo}-800.webp`} srcSet={`/photos/${s.photo}-800.webp 800w, /photos/${s.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 28vw, 100vw" alt="" loading="lazy" decoding="async" />
                        <span className="sky2-price">{money(tx, s.price)} / {s.per}</span>
                      </span>
                      <span className="kt-h-body">
                        <span className="sky2-title">{s.name} <span className="kt-stars">{"★".repeat(s.stars)}</span></span>
                        <span className="sky2-sub">{s.place}</span>
                        <span className="kt-score"><b>{s.rating}</b> {s.reviews} <T>{"reviews"}</T> · {s.land} km</span>
                        <span className="sky2-tags">{s.perks.map((p) => <span key={p} className="sky2-tag">{p}</span>)}</span>
                        <span className="sky2-go"><T>{"See details"}</T><Icon name="arrow" size={14} className="-rotate-45" /></span>
                      </span>
                    </button>
                  </article>
                ))}
                {stayRows.length === 0 && <p className="kt-empty"><T>{"No sample hotel matches those filters yet."}</T></p>}
              </div>
            )}

            {tab === "cars" && (
              <div className="kt-grid-cards">
                {cars.map((c) => (
                  <button key={c.id} type="button" data-kt-card className="sky2-card" onClick={() => { haptic("tap"); openCar(c); }}>
                    <span className="sky2-photo">
                      {/* eslint-disable-next-line @next/next/no-img-element -- licensed local WebP photos */}
                      <img src={`/photos/${c.photo}-800.webp`} srcSet={`/photos/${c.photo}-800.webp 800w, /photos/${c.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 33vw, 100vw" alt="" loading="lazy" decoding="async" />
                      <span className="sky2-price">{money(tx, c.price)} / {tx("day")}</span>
                    </span>
                    <span className="sky2-body">
                      <span className="sky2-title">{c.name}</span>
                      <span className="sky2-sub">{c.kind} · {c.seats} <T>{"seats"}</T> · {c.fuel} · {c.gear}</span>
                      <span className="sky2-tags"><span className="sky2-tag">{c.bags}</span><span className="sky2-tag"><T>{"Driver included"}</T></span></span>
                      <span className="sky2-go"><T>{"See details"}</T><Icon name="arrow" size={14} className="-rotate-45" /></span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {tab === "trips" && (
              <>
                <div className="kt-cards">
                  {trips.map((t) => (
                    <button key={t.id} type="button" data-kt-card className="sky2-card" onClick={() => { haptic("tap"); openTrip(t); }}>
                      <span className="sky2-photo">
                        {/* eslint-disable-next-line @next/next/no-img-element -- licensed local WebP photos */}
                        <img src={`/photos/${t.photo}-800.webp`} srcSet={`/photos/${t.photo}-800.webp 800w, /photos/${t.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 33vw, 100vw" alt="" loading="lazy" decoding="async" />
                        <span className="sky2-price">{money(tx, t.price)}</span>
                      </span>
                      <span className="sky2-body">
                        <span className="sky2-title">{t.name}</span>
                        <span className="sky2-sub">{t.place} · {t.days}</span>
                        <span className="sky2-go"><T>{"See details"}</T><Icon name="arrow" size={14} className="-rotate-45" /></span>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="sky2-note"><T>{"More Rwanda trips are on the Tours page — each one also opens here with KIMO help."}</T>{" "}
                  <Link href="/tours" className="kt-link"><T>{"See all tours"}</T></Link>
                </p>
              </>
            )}

            {searched && tab !== "flights" && tab !== "hotels" && (
              <p className="kt-searched"><Icon name="check" size={15} /> <T>{"Saved. An advisor will confirm real prices for your dates and send them to you."}</T></p>
            )}
          </div>
        </div>
      </div>

      {/* ---------- compare tray ---------- */}
      {compared.length > 0 && (
        <div className="kt-tray" role="region" aria-label={tx("Compare flights")}>
          <span className="kt-tray-title"><T>{"Compare"}</T> <b className="tnum">({compared.length})</b></span>
          {compared.map((f) => (
            <span key={f.id} className="kt-tray-chip">
              {f.toCity} · ${f.cabinPrice[fCabin]} · {dur(f.durMin)}
              <button type="button" className="kt-tray-x" aria-label={tx("Remove")} onClick={() => toggleCompare(f.id)}>
                <Icon name="x" size={13} strokeWidth={2.4} />
              </button>
            </span>
          ))}
          {compared.length >= 2 ? (
            <button type="button" className="kt-tray-go" onClick={() => compared.forEach((f) => openFlight(f))}>
              <T>{"Compare side by side"}</T>
            </button>
          ) : (
            <span className="kt-tray-hint"><T>{"Tick one more flight to compare"}</T></span>
          )}
          <button type="button" className="kt-link kt-tray-clear" onClick={() => setCompare([])}><T>{"Clear"}</T></button>
        </div>
      )}

      <TravelDetail data={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
