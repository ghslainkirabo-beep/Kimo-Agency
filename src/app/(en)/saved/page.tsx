import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { HeroFrame } from "@/components/HeroFrame";
import { SavedBoard } from "@/components/SavedBoard";

export const metadata: Metadata = {
  alternates: { canonical: "/saved", languages: languages("/saved") }, openGraph: { url: "/saved", images: ["/opengraph-image"] }, title: "My Dream Board",
  // A personal board with no fixed text: keep it out of search results.
  robots: { index: false, follow: true },
};

export default function Saved() {
  return (
    <div className="sky pb-6">
      <HeroFrame set="saved" />
      <div className="mx-auto max-w-6xl px-5 pt-8">
        <div className="mt-10"><SavedBoard /></div>
      </div>
    </div>
  );
}
