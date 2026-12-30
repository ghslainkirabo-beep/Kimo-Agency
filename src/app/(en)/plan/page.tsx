import { T } from "@/i18n/client";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { Suspense } from "react";
import { HeroFrame } from "@/components/HeroFrame";
import { PlanForm } from "@/components/PlanForm";

export const metadata: Metadata = {
  alternates: { canonical: "/plan", languages: languages("/plan") }, openGraph: { url: "/plan", images: ["/opengraph-image"] }, title: "Plan my journey", description: "Tell us where and why. An advisor replies with a clear plan and a written price." };

export default function Plan() {
  return (
    <div className="sky min-h-dvh pb-10">
      <HeroFrame set="plan" />
      <div className="mx-auto max-w-3xl px-5 pt-8">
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
