import type { Metadata } from "next";
import { HomeView, metadata as en } from "@/app/(en)/page";
import { isLocale } from "@/i18n/config";
import { localizeMeta } from "@/i18n/meta";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? localizeMeta(en, lang, "/") : en;
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <HomeView lang={isLocale(lang) ? lang : "en"} />;
}
