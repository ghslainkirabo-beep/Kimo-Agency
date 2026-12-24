import { T } from "@/i18n/client";
import { Clay3D } from "@/components/clay/Clay3D";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { SavedBoard } from "@/components/SavedBoard";

export const metadata: Metadata = {
  alternates: { canonical: "/saved", languages: languages("/saved") }, openGraph: { url: "/saved", images: ["/opengraph-image"] }, title: "My Dream Board",
  // A personal board with no fixed text: keep it out of search results.
  robots: { index: false, follow: true },
};

export default function Saved() {
  return (
    <div className="sky pb-6 pt-24 sm:pt-28">
      <div className="mx-auto max-w-6xl px-5">
        <Clay3D kind="saved" photo="lake-kivu" className="bare -mx-5 h-48 sm:h-60" />
        <p className="eyebrow"><T>{"Dream Board"}</T></p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl"><T>{"The places you want to go."}</T></h1>
        <div className="mt-10"><SavedBoard /></div>
      </div>
    </div>
  );
}
