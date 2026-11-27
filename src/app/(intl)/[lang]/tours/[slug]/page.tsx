import type { Metadata } from "next";
import TourPage, { generateMetadata as enMeta } from "@/app/(en)/tours/[slug]/page";
import { tours } from "@/content/tours";
import { isLocale } from "@/i18n/config";
import { localizeMeta } from "@/i18n/meta";

export const dynamicParams = false;
export const generateStaticParams = () => tours.map((t) => ({ slug: t.slug }));

type P = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params;
  const m = await enMeta({ params: Promise.resolve({ slug }) } as never);
  return isLocale(lang) ? localizeMeta(m, lang, `/tours/${slug}`) : m;
}

export default function Page({ params }: P) {
  const Tour = TourPage as unknown as (p: P) => ReturnType<typeof TourPage>;
  return <Tour params={params} />;
}
