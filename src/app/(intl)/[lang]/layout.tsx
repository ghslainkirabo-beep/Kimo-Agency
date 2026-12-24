import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell, baseMetadata } from "../../shell";
import { isLocale, otherLocales } from "@/i18n/config";
import { tr } from "@/i18n/books";
import { clampDesc } from "@/i18n/meta";

export { viewport } from "../../shell";
export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => otherLocales.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return baseMetadata;
  return {
    ...baseMetadata,
    title: { default: tr(lang, "KIMO Travel Agency — Study, work, visit & travel from Rwanda"), template: "%s · KIMO" },
    description: clampDesc(tr(lang, "Study abroad, work permits, visas, flights, hotels and Rwanda safaris — planned with you in Kigali, priced in writing, tracked step by step.")),
    openGraph: { ...baseMetadata.openGraph, locale: lang === "fr" ? "fr_FR" : "rw_RW" },
  };
}

export default async function LocalizedLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang) || lang === "en") notFound();
  return <Shell lang={lang}>{children}</Shell>;
}
