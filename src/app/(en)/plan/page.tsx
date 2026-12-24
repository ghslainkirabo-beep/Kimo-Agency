import { T } from "@/i18n/client";
import { Clay3D } from "@/components/clay/Clay3D";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanForm } from "@/components/PlanForm";

export const metadata: Metadata = {
  alternates: { canonical: "/plan", languages: languages("/plan") }, openGraph: { url: "/plan", images: ["/opengraph-image"] }, title: "Plan my journey", description: "Tell us where and why. An advisor replies with a clear plan and a written price." };

export default function Plan() {
  return (
    <div className="sky min-h-dvh pb-10 pt-24 sm:pt-28">
      <div className="mx-auto max-w-3xl px-5">
        <Clay3D kind="plan" photo="plane-wing" className="bare -mx-5 h-48 sm:h-60" />
        <p className="eyebrow"><T>{"Plan my journey"}</T></p>
        <h1 className="mt-3 text-balance text-4xl font-semibold tracking-[-0.035em] sm:text-5xl"><T>{"Two minutes now, a clear plan soon."}</T></h1>
        <p className="mt-4 text-lg text-ink-2"><T>{"Free and with no obligation. You get your options, documents, timeline and the full price in writing."}</T></p>
        <h2 className="sr-only"><T>{"Tell us about your journey"}</T></h2>
        <div className="mt-8">
          <Suspense fallback={<div className="card h-96 animate-pulse" />}><PlanForm /></Suspense>
        </div>
      </div>
    </div>
  );
}
