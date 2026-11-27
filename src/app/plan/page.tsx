import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanForm } from "@/components/PlanForm";

export const metadata: Metadata = {
  alternates: { canonical: "/plan" }, title: "Plan my journey", description: "Tell us where and why. An advisor replies with a clear plan and a written price." };

export default function Plan() {
  return (
    <div className="sky min-h-dvh pb-10 pt-32 sm:pt-40">
      <div className="mx-auto max-w-3xl px-5">
        <p className="eyebrow">Plan my journey</p>
        <h1 className="mt-3 text-balance text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">Two minutes now, a clear plan soon.</h1>
        <p className="mt-4 text-lg text-ink-2">Free and with no obligation. You get your options, documents, timeline and the full price in writing.</p>
        <div className="mt-8">
          <Suspense fallback={<div className="card h-96 animate-pulse" />}><PlanForm /></Suspense>
        </div>
      </div>
    </div>
  );
}
