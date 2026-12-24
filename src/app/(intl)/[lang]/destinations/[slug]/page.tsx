import type { Metadata } from "next";
import DestPage, { generateMetadata as enMeta } from "@/app/(en)/destinations/[slug]/page";
import { destinations, destSlug } from "@/content/site";
import { tr } from "@/i18n/books";
import { isLocale, localePath } from "@/i18n/config";
import { clampDesc, fitTitle, languages, localizeMeta } from "@/i18n/meta";

export const dynamicParams = false;
export const generateStaticParams = () => destinations.map((d) => ({ slug: destSlug(d.country) }));

type P = { params: Promise<{ lang: string; slug: string }> };

// The title and description hold the country name, so translate the sentence with {country} filled in.
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const m = await enMeta({ params: Promise.resolve({ slug }) } as never);
  if (!isLocale(lang)) return m;
  const d = destinations.find((x) => destSlug(x.country) === slug);
  if (!d || lang === "en") return localizeMeta(m, lang, `/destinations/${slug}`);
  const path = `/destinations/${slug}`;
  const vars = { country: tr(lang, d.country) };
  return {
    ...m,
    title: fitTitle(tr(lang, "{country} from Rwanda — study, work and visit", vars)),
    description: clampDesc(tr(lang, "Going to {country} from Rwanda: local time, money and language, the visa you need with the official link, documents and a plan with a written price.", vars)),
    alternates: { canonical: localePath(lang, path), languages: languages(path) },
    openGraph: { images: ["/opengraph-image"], ...(m.openGraph ?? {}), url: localePath(lang, path) },
  };
}

export default function Page({ params }: P) {
  const Dest = DestPage as unknown as (p: P) => ReturnType<typeof DestPage>;
  return <Dest params={params} />;
}
