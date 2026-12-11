"use client";
import { useState } from "react";
import { T, useT } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { TravelDetail, type TravelDetailData } from "./TravelDetail";

/** KIMO Travel — flights, hotels and stays, assisted by our team.
 *  Tap a card and the full detail opens inside the site (no outside booking page).
 *  The team then books it for you, with the price in writing first. */
type Item = { id: string; photo: string; title: string; sub: string; price: string; tags: string[]; detail: TravelDetailData };

const flights: Item[] = [
  { id: "kigali-london", photo: "airport", title: "Kigali → London", sub: "Return · 1 adult · economy", price: "from $640", tags: ["Checked baggage included", "1 stop"], detail: { kind: "Flight", title: "Kigali → London Heathrow", sub: "Return · 1 adult · economy", cta: "Ask KIMO to book this", href: "/plan?for=travel", note: "A KIMO advisor checks the fare, baggage and dates, then sends your written price. You pay only when you agree.", rows: [["Route", "Kigali (KGL) → London Heathrow (LHR)"], ["Stops", "1 stop, same ticket"], ["Baggage", "Checked baggage included"], ["Change", "Ask us — most fares allow a change for a fee"], ["Next step", "We hold the fare while you decide"]] } as TravelDetailData },
  { id: "kigali-dubai", photo: "plane-wing", title: "Kigali → Dubai", sub: "Return · 1 adult · economy", price: "from $520", tags: ["Direct options", "Group fares"], detail: { kind: "Flight", title: "Kigali → Dubai", sub: "Return · 1 adult · economy", cta: "Ask KIMO to book this", href: "/plan?for=travel", note: "Good for work, study and family visits. Send your dates and we compare every airline for you.", rows: [["Route", "Kigali (KGL) → Dubai (DXB)"], ["Stops", "Direct or 1 stop"], ["Baggage", "Checked baggage included"], ["Groups", "Student and group fares on request"], ["Next step", "We send real fares the same working day"]] } as TravelDetailData },
  { id: "kigali-nairobi", photo: "jet-sky", title: "Kigali → Nairobi", sub: "Return · 1 adult · economy", price: "from $310", tags: ["Short hop", "Many times a day"], detail: { kind: "Flight", title: "Kigali → Nairobi", sub: "Return · 1 adult · economy", cta: "Ask KIMO to book this", href: "/plan?for=travel", note: "For business, university and connecting trips. We watch the price and tell you the best day to book.", rows: [["Route", "Kigali (KGL) → Nairobi (NBO)"], ["Stops", "Direct"], ["Time", "About 2 hours"], ["Baggage", "Checked baggage included"], ["Next step", "We confirm the fare in writing"]] } as TravelDetailData },
];

const stays: Item[] = [
  { id: "hotel-kigali", photo: "hotel-room", title: "Hotels in Kigali", sub: "Near Remera, the airport and universities", price: "from $45 / night", tags: ["Embassy-ready", "Breakfast options"], detail: { kind: "Hotel", title: "Hotels in Kigali", sub: "Near Remera, the airport and universities", cta: "Ask KIMO for rooms", href: "/plan?for=travel", note: "Tell us your dates and budget. We compare rooms near your appointment or campus and book the best value.", rows: [["Area", "Remera · Kigali Heights · airport road"], ["Good for", "Embassy trips, interviews, family visits"], ["Extras", "Airport pickup on request"], ["Price", "Written quote before you pay"], ["Next step", "We send 3 options to choose from"]] } as TravelDetailData },
  { id: "student-stay", photo: "apartment", title: "Student stays abroad", sub: "Apartments and student housing", price: "monthly rates", tags: ["Near campus", "Long stays"], detail: { kind: "Stay", title: "Student stays abroad", sub: "Apartments and student housing near your campus", cta: "Ask KIMO for a stay", href: "/plan?for=travel", note: "A safe room before you land, close to class. We check the place, the contract and the deposit with you.", rows: [["Where", "Near your university or language school"], ["Length", "Weeks to a full year"], ["Check", "Photos, contract and deposit explained"], ["Price", "Written quote, no surprise fees"], ["Next step", "We shortlist places near your campus"]] } as TravelDetailData },
  { id: "family-stay", photo: "hotel-room", title: "Family stays", sub: "Apartments for families moving", price: "monthly rates", tags: ["Kitchen", "Long stays"], detail: { kind: "Stay", title: "Family and long stays", sub: "Apartments for families and workers moving", cta: "Ask KIMO for a stay", href: "/plan?for=travel", note: "Your first home abroad, ready before you arrive. We help with viewings, contract and the first month.", rows: [["Where", "Quiet, safe neighbourhoods"], ["Length", "Monthly, renewable"], ["Check", "Contract read with you, line by line"], ["Price", "Written quote before you pay"], ["Next step", "Tell us the city and we shortlist"]] } as TravelDetailData },
];

export function Skyscanner() {
  const tx = useT();
  const [open, setOpen] = useState<TravelDetailData | null>(null);
  const [tab, setTab] = useState<"flights" | "stays">("flights");
  const list = tab === "flights" ? flights : stays;

  return (
    <div className="sky2">
      <div className="sky2-tabs" role="tablist" aria-label={tx("Flights and stays")}>
        <button type="button" role="tab" aria-selected={tab === "flights"} className="sky2-tab" data-on={tab === "flights" || undefined}
          onClick={() => { setTab("flights"); haptic("tick"); }}>
          <Icon name="plane" size={17} /> <T>{"Flights"}</T>
        </button>
        <button type="button" role="tab" aria-selected={tab === "stays"} className="sky2-tab" data-on={tab === "stays" || undefined}
          onClick={() => { setTab("stays"); haptic("tick"); }}>
          <Icon name="hotel" size={17} /> <T>{"Hotels & stays"}</T>
        </button>
      </div>

      <div className="sky2-grid" key={tab}>
        {list.map((it) => (
          <button key={it.id} type="button" className="sky2-card" onClick={() => { haptic("tap"); setOpen(it.detail); }}>
            <span className="sky2-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- licensed local WebP photos */}
              <img src={`/photos/${it.photo}-800.webp`} srcSet={`/photos/${it.photo}-800.webp 800w, /photos/${it.photo}-1600.webp 1600w`} sizes="(min-width: 1024px) 33vw, 100vw" alt="" loading="lazy" decoding="async" />
              <span className="sky2-price">{tx(it.price)}</span>
            </span>
            <span className="sky2-body">
              <span className="sky2-title">{it.title}</span>
              <span className="sky2-sub">{it.sub}</span>
              <span className="sky2-tags">{it.tags.map((t) => <span key={t} className="sky2-tag">{t}</span>)}</span>
              <span className="sky2-go"><T>{"See details"}</T><Icon name="arrow" size={14} className="-rotate-45" /></span>
            </span>
          </button>
        ))}
      </div>

      <p className="sky2-note"><T>{"Tap any card to see the full detail here. Our team books it for you — no outside booking page, and the price in writing before you pay."}</T></p>
      <TravelDetail data={open} onClose={() => setOpen(null)} />
    </div>
  );
}
