// Structured data (schema.org JSON-LD) — what Google, Bing and AI search read to understand KIMO.
// Only real facts from site.ts / tours.ts; nothing invented (no ratings, no fake prices).
import { company, faqs, google, SITE_URL, socials } from "@/content/site";
import type { Tour } from "@/content/tours";
import { localePath, type Locale } from "@/i18n/config";
import { tr } from "@/i18n/books";

const ORG_ID = `${SITE_URL}/#agency`;

export function organization(lang: Locale) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TravelAgency",
        "@id": ORG_ID,
        name: company.name,
        alternateName: "KIMO Safaris",
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        image: `${SITE_URL}/opengraph-image`,
        description: tr(lang, "Study abroad, work permits, visas, flights, hotels and Rwanda safaris — planned with you in Kigali, priced in writing, tracked step by step."),
        ...(company.phone && { telephone: company.phone.replace(/\s/g, "") }),
        email: company.emails[0],
        address: { "@type": "PostalAddress", streetAddress: "Prince House, 2nd floor", addressLocality: "Kigali", addressRegion: "Remera, Gasabo", addressCountry: "RW" },
        hasMap: google.maps,
        openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "18:00" }],
        areaServed: [{ "@type": "Country", name: "Rwanda" }, "Worldwide"],
        knowsLanguage: ["en", "fr", "rw"],
        sameAs: [...socials.map((s) => s.href).filter(Boolean), google.maps],
        ...(company.whatsapp && {
          contactPoint: { "@type": "ContactPoint", contactType: "customer service", telephone: `+${company.whatsapp}`, availableLanguage: ["English", "French", "Kinyarwanda"] },
        }),
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: company.name, inLanguage: ["en", "fr", "rw"], publisher: { "@id": ORG_ID } },
    ],
  };
}

export function faqPage(lang: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: tr(lang, f.q), acceptedAnswer: { "@type": "Answer", text: tr(lang, f.a) } })),
  };
}

export function tourPage(t: Tour, lang: Locale) {
  const url = `${SITE_URL}${localePath(lang, `/tours/${t.slug}`)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        "@id": `${url}#trip`,
        name: tr(lang, t.name),
        description: tr(lang, t.summary),
        url,
        inLanguage: lang,
        touristType: t.style.map((s) => tr(lang, s)),
        provider: { "@id": ORG_ID },
        itinerary: {
          "@type": "ItemList",
          numberOfItems: t.itinerary.length,
          itemListElement: t.itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: `${tr(lang, d.day)} — ${tr(lang, d.title)}`, description: tr(lang, d.text) })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: company.name, item: `${SITE_URL}${localePath(lang, "/")}` },
          { "@type": "ListItem", position: 2, name: tr(lang, "Tours & safaris"), item: `${SITE_URL}${localePath(lang, "/tours")}` },
          { "@type": "ListItem", position: 3, name: tr(lang, t.name), item: url },
        ],
      },
    ],
  };
}

/** <script type="application/ld+json"> with "<" escaped so text can never close the tag. */
export const ldJson = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
