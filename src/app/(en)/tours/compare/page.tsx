import { T } from "@/i18n/client";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TourCompare } from "@/components/TourCompare";

export const metadata: Metadata = {
  alternates: { canonical: "/tours/compare", languages: languages("/tours/compare") }, openGraph: { url: "/tours/compare", images: ["/opengraph-image"] }, title: "Compare tours",
  description: "Compare two or three KIMO trips side by side: days, countries, comfort, highlights, best time and the estimated price per person.",
};

export default function Compare() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-32 sm:pt-40">
      <p className="eyebrow"><T>{"Compare"}</T></p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl"><T>{"Side by side."}</T></h1>
      <h2 className="sr-only"><T>{"Compare KIMO trips side by side"}</T></h2>
      <div className="mt-10"><Suspense fallback={<div className="card h-96 animate-pulse" />}><TourCompare /></Suspense></div>
    </div>
  );
}
