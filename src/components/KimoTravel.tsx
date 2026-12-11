"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import gsap from "gsap";
import { TravelDetail, type TravelDetailData } from "./TravelDetail";

/** KIMO Travel — the full Skyscanner shape on this site, with KIMO help behind it.
 *  One search card with the Skyscanner tabs (Flights / Hotels / Cars / Trips).
 *  Search shows samples at once; the real fare or room is confirmed by our team.
 *  Every card opens its full detail inside the site. No outside booking page.
 *  Prices shown are "from" samples in USD — the team sends the real price in writing. */

type Tab = "flights" | "hotels" | "cars" | "trips";
type Flight = { id: string; photo: string; airline: string; from: string; to: string; stops: string; dur: string; dep: string; arr: string; price: number; tag?: string; bags: string };
type Stay = { id: string; photo: string; name: string; place: string; stars: number; rating: number; reviews: number; price: number; per: string; perks: string[] };
type Car = { id: string; photo: string; name: string; kind: string; seats: number; price: number; bags: string; fuel: string };
type Trip = { id: string; photo: string; name: string; place: string; days: string; price: number; note: string };

const flights: Flight[] = [
  { id: "london", photo: "px-london", airline: "Kigali Airways partner", from: "Kigali KGL 23:05", to: "London LHR 06:40+1", stops: "1 stop", dur: "11h 35m", dep: "Fri 12 Dec", arr: "Sat 13 Dec", price: 640, tag: "Cheapest", bags: "Checked bag included" },
  { id: "dubai", photo: "px-dubai", airline: "Emirates partner", from: "Kigali KGL 02:15", to: "Dubai DXB 08:20", stops: "Direct", dur: "6h 05m", dep: "Thu 11 Dec", arr: "Thu 11 Dec", price: 520, tag: "Fastest", bags: "30 kg checked" },
  { id: "nairobi", photo: "jet-sky", airline: "Kenya Airways partner", from: "Kigali KGL 07:30", to: "Nairobi NBO 09:45", stops: "Direct", dur: "2h 15m", dep: "Daily", arr: "Daily", price: 310, bags: "Checked bag included" },
  { id: "berlin", photo: "px-berlin", airline: "European partner", from: "Kigali KGL 23:05", to: "Berlin BER 10:15+1", stops: "1 stop", dur: "14h 10m", dep: "Fri 12 Dec", arr: "Sat 13 Dec", price: 715, bags: "Checked bag included" },
  { id: "paris", photo: "paris-aerial-sunset", airline: "Air France partner", from: "Kigali KGL 22:40", to: "Paris CDG 06:05+1", stops: "Direct", dur: "9h 25m", dep: "Sat 13 Dec", arr: "Sun 14 Dec", price: 690, tag: "Direct", bags: "Checked bag included" },
  { id: "newyork", photo: "new-york", airline: "US partner airline", from: "Kigali KGL 23:05", to: "New York JFK 14:20+1", stops: "1 stop", dur: "20h 15m", dep: "Fri 12 Dec", arr: "Sat 13 Dec", price: 980, bags: "2 checked bags" },
];

const stays: Stay[] = [
  { id: "kigali-hotel", photo: "hotel-room", name: "Remera Park Hotel", place: "Remera, Kigali · near the airport", stars: 4, rating: 8.7, reviews: 412, price: 58, per: "night", perks: ["Breakfast", "Free shuttle", "Pool"] },
  { id: "kigali-heights", photo: "apartment", name: "Kigali Heights Serviced Apartments", place: "Kacyiru, Kigali · near embassies", stars: 5, rating: 9.1, reviews: 638, price: 95, per: "night", perks: ["Kitchen", "Long stay discount"] },
  { id: "dubai-hotel", photo: "hotel-room", name: "Deira Business Hotel", place: "Deira, Dubai · near the metro", stars: 4, rating: 8.4, reviews: 1024, price: 72, per: "night", perks: ["Breakfast", "Metro 3 min"] },
  { id: "student-room", photo: "apartment", name: "Student Campus Residence", place: "Near your university abroad", stars: 3, rating: 8.2, reviews: 287, price: 320, per: "month", perks: ["All bills included", "Furnished"] },
];

const cars: Car[] = [
  { id: "suv", photo: "safari-elephant", name: "Toyota Land Cruiser 4×4", kind: "Safari & family trips", seats: 7, price: 120, bags: "6 bags", fuel: "Diesel" },
  { id: "sedan", photo: "kigali-street", name: "Comfort sedan with driver", kind: "City & airport transfer", seats: 4, price: 45, bags: "3 bags", fuel: "Petrol" },
];

const trips: Trip[] = [
  { id: "gorilla", photo: "gorilla-rwanda", name: "Gorilla Day Trek", place: "Volcanoes National Park", days: "1 day", price: 780, note: "Permits, guide and lunch included" },
  { id: "akagera", photo: "safari-elephant", name: "Akagera Big Five", place: "Akagera National Park", days: "2 days", price: 420, note: "Lodge, game drive and boat ride" },
  { id: "nyungwe", photo: "traveler", name: "Nyungwe Forest & Canopy", place: "Nyungwe National Park", days: "3 days", price: 510, note: "Chimpanzee trek and canopy walk" },
];

const money = (tx: (s: string) => string, n: number) => tx("from") + " $" + n.toLocaleString("en-US");

type SortKey = "best" | "cheap" | "fast";
const sortLabel: Record<SortKey, string> = { best: "Best", cheap: "Cheapest", fast: "Fastest" };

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
  const [searched, setSearched] = useState(false);
  const [dates, setDates] = useState("");
  const [detail, setDetail] = useState<TravelDetailData | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-kt-card]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .55, stagger: .06, ease: "power3.out", clearProps: "transform,opacity", scrollTrigger: undefined as never });
    }, el);
    return () => ctx.revert();
  }, [tab]);

  const flightRows = useMemo(() => {
    let list = [...flights];
    const q = to.trim().toLowerCase();
    if (q) list = list.filter((f) => `${f.to} ${f.id}`.toLowerCase().includes(q.split(" ")[0]));
    if (sort === "cheap") list.sort((a, b) => a.price - b.price);
    if (sort === "fast") list.sort((a, b) => a.dur.localeCompare(b.dur));
    if (sort === "best") list.sort((a, b) => a.price - b.price || a.dur.localeCompare(b.dur));
    return list;
  }, [to, sort]);

  const go = () => {
    haptic("tap");
    setSearched(true);
    const d = out ? new Date(out + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    const b = tripType === "return" && back ? " – " + new Date(back + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
    setDates(d ? `${d}${b}` : "");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  };

  const openFlight = (f: Flight) => setDetail({
    kind: "Flight", title: `${f.from.split(" ").slice(0, -1).join(" ")} → ${f.to}`, sub: `${f.airline} · ${tripType === "return" ? tx("Return") : tx("One way")} · ${dates || tx("dates to confirm")}`,
    cta: "Ask KIMO to book this", href: "/plan?for=travel",
    note: tx("Tap this and our team holds the fare and sends the real price in writing. You pay only when you agree."),
    rows: [[tx("Outbound"), f.dep + " · " + f.from], [tx("Arrival"), f.arr + " · " + f.to], [tx("Stops"), f.stops + " · " + f.dur], [tx("Baggage"), f.bags], [tx("Sample price"), money(tx, f.price)], [tx("Next step"), tx("We confirm the real fare the same working day")]],
  });
  const openStay = (s: Stay) => setDetail({
    kind: "Hotel", title: s.name, sub: s.place, cta: "Ask KIMO for this room", href: "/plan?for=travel",
    note: tx("Our team checks the room, the contract and the deposit with you. Nothing is paid before the written quote."),
    rows: [[tx("Guest score"), `${s.rating} ${tx("from")} ${s.reviews} ${tx("reviews")}`], [tx("Stars"), "★".repeat(s.stars)], [tx("Included"), s.perks.join(" · ")], [tx("Sample price"), `${money(tx, s.price)} / ${s.per}`], [tx("Next step"), tx("We send 3 options near your place")]],
  });
  const openCar = (c: Car) => setDetail({
    kind: "Stay", title: c.name, sub: c.kind, cta: "Book with KIMO help", href: "/plan?for=travel",
    note: tx("A driver you can trust, with the price agreed before you ride."),
    rows: [[tx("Seats"), String(c.seats)], [tx("Baggage"), c.bags], [tx("Fuel"), c.fuel], [tx("Sample price"), `${money(tx, c.price)} / ${tx("day")}`], [tx("Next step"), tx("We confirm pickup place and time")]],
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

  return (
    <div ref={rootRef} className="kt">
      {/* search card — the Skyscanner shape */}
      <div className="kt-search">
        <div className="kt-tabs" role="tablist" aria-label={tx("Travel search")}>
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} data-on={tab === t.id || undefined}
              className="kt-tab" onClick={() => { setTab(t.id); setSearched(false); haptic("tick"); }}>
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
              {tripType === "return" && (
                <label className="kt-field"><span><T>{"Return"}</T></span>
                  <input type="date" className={inp} value={back} min={out} onChange={(e) => setBack(e.target.value)} />
                </label>
              )}
              <label className="kt-field"><span><T>{"Travellers & cabin"}</T></span>
                <select className={inp} defaultValue="1 adult, economy">
                  <option>{tx("1 adult, economy")}</option>
                  <option>{tx("2 adults, economy")}</option>
                  <option>{tx("1 adult, business")}</option>
                  <option>{tx("Family, economy")}</option>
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
                <select className={inp} defaultValue="2 guests, 1 room">
                  <option>{tx("2 guests, 1 room")}</option>
                  <option>{tx("1 guest, 1 room")}</option>
                  <option>{tx("Family, 2 rooms")}</option>
                </select>
              </label>
            )}
            {tab === "trips" && (
              <label className="kt-field"><span><T>{"Who is coming"}</T></span>
                <select className={inp} defaultValue="2 people">
                  <option>{tx("2 people")}</option>
                  <option>{tx("1 person")}</option>
                  <option>{tx("Family group")}</option>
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

      {/* results */}
      <div ref={resultsRef} className="kt-results scroll-mt-28">
        {tab === "flights" && (
          <>
            <div className="kt-sort" role="tablist" aria-label={tx("Sort results")}>
              {(["best", "cheap", "fast"] as SortKey[]).map((k) => (
                <button key={k} type="button" role="tab" aria-selected={sort === k} data-on={sort === k || undefined} className="kt-sort-btn"
                  onClick={() => { setSort(k); haptic("tick"); }}>
                  <T>{sortLabel[k]}</T>
                  {k === "cheap" && flightRows[0] && <span className="kt-sort-price">${flightRows[0].price}</span>}
                </button>
              ))}
              <span className="kt-count tnum">{flightRows.length} <T>{"results"}</T>{dates ? ` · ${dates}` : ""}</span>
            </div>
            <div className="kt-list">
              {flightRows.map((f) => (
                <button key={f.id} type="button" data-kt-card className="kt-flight" onClick={() => { haptic("tap"); openFlight(f); }}>
                  <span className="kt-f-photo">
                    {/* eslint-disable-next-line @next/next/no-img-element -- licensed local WebP photos */}
                    <img src={`/photos/${f.photo}-800.webp`} srcSet={`/photos/${f.photo}-800.webp 800w, /photos/${f.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 22vw, 40vw" alt="" loading="lazy" decoding="async" />
                    {f.tag && <span className="kt-f-tag">{f.tag}</span>}
                  </span>
                  <span className="kt-f-main">
                    <span className="kt-f-route">
                      <b>{f.from}</b><span className="kt-f-line"><i />{f.stops} · {f.dur}</span><b>{f.to}</b>
                    </span>
                    <span className="kt-f-meta">{f.airline} · {f.dep} → {f.arr} · {f.bags}</span>
                  </span>
                  <span className="kt-f-price">
                    <b className="tnum">${f.price}</b>
                    <small><T>{"See detail"}</T></small>
                  </span>
                </button>
              ))}
              {flightRows.length === 0 && <p className="kt-empty"><T>{"No sample matches that city yet — search anyway and our team will send real fares for your route."}</T></p>}
            </div>
          </>
        )}

        {tab === "hotels" && (
          <div className="kt-grid-cards">
            {stays.filter((s) => !dest.trim() || `${s.name} ${s.place}`.toLowerCase().includes(dest.trim().toLowerCase())).map((s) => (
              <button key={s.id} type="button" data-kt-card className="sky2-card" onClick={() => { haptic("tap"); openStay(s); }}>
                <span className="sky2-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element -- licensed local WebP photos */}
                  <img src={`/photos/${s.photo}-800.webp`} srcSet={`/photos/${s.photo}-800.webp 800w, /photos/${s.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 33vw, 100vw" alt="" loading="lazy" decoding="async" />
                  <span className="sky2-price">{money(tx, s.price)} / {s.per}</span>
                </span>
                <span className="sky2-body">
                  <span className="sky2-title">{s.name} <span className="kt-stars">{"★".repeat(s.stars)}</span></span>
                  <span className="sky2-sub">{s.place}</span>
                  <span className="kt-score"><b>{s.rating}</b> {s.reviews} <T>{"reviews"}</T></span>
                  <span className="sky2-tags">{s.perks.map((p) => <span key={p} className="sky2-tag">{p}</span>)}</span>
                  <span className="sky2-go"><T>{"See details"}</T><Icon name="arrow" size={14} className="-rotate-45" /></span>
                </span>
              </button>
            ))}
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
                  <span className="sky2-sub">{c.kind} · {c.seats} <T>{"seats"}</T> · {c.fuel}</span>
                  <span className="sky2-tags"><span className="sky2-tag">{c.bags}</span><span className="sky2-tag"><T>{"Driver included"}</T></span></span>
                  <span className="sky2-go"><T>{"See details"}</T><Icon name="arrow" size={14} className="-rotate-45" /></span>
                </span>
              </button>
            ))}
          </div>
        )}

        {tab === "trips" && (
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
            <p className="sky2-note"><T>{"More Rwanda trips are on the Tours page — each one also opens here with KIMO help."}</T>{" "}
              <Link href="/tours" className="kt-link"><T>{"See all tours"}</T></Link>
            </p>
          </div>
        )}

        {searched && tab !== "flights" && (
          <p className="kt-searched"><Icon name="check" size={15} /> <T>{"Saved. An advisor will confirm real prices for your dates and send them to you."}</T></p>
        )}
      </div>

      <TravelDetail data={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
