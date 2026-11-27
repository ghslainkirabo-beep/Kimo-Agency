import type { Metadata } from "next";
import Page, { metadata as en } from "@/app/(en)/tours/compare/page";
import { isLocale } from "@/i18n/config";
import { localizeMeta } from "@/i18n/meta";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? localizeMeta(en, lang, "/tours/compare") : en;
}

export default Page;
