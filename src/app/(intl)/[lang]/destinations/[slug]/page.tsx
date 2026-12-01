import type { Metadata } from "next";
import DestPage, { generateMetadata as enMeta } from "@/app/(en)/destinations/[slug]/page";
import { destinations, destSlug } from "@/content/site";
import { isLocale } from "@/i18n/config";
import { localizeMeta } from "@/i18n/meta";

export const dynamicParams = false;
export const generateStaticParams = () => destinations.map((d) => ({ slug: destSlug(d.country) }));

type P = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const m = await enMeta({ params: Promise.resolve({ slug }) } as never);
  return isLocale(lang) ? localizeMeta(m, lang, `/destinations/${slug}`) : m;
}

export default function Page({ params }: P) {
  const Dest = DestPage as unknown as (p: P) => ReturnType<typeof DestPage>;
  return <Dest params={params} />;
}
