import type { Metadata } from "next";
import { Shell, baseMetadata } from "../shell";
import { languages } from "@/i18n/meta";

export { viewport } from "../shell";
export const revalidate = 300;
export const metadata: Metadata = { ...baseMetadata, alternates: { languages: languages("/") } };

export default function EnglishLayout({ children }: LayoutProps<"/">) {
  return <Shell lang="en">{children}</Shell>;
}
