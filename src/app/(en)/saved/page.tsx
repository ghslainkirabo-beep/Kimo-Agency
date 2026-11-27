import { T } from "@/i18n/client";
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { SavedBoard } from "@/components/SavedBoard";

export const metadata: Metadata = {
  alternates: { canonical: "/saved", languages: languages("/saved") }, title: "My Dream Board" };

export default function Saved() {
  return (
    <div className="sky pb-6 pt-32 sm:pt-40">
      <div className="mx-auto max-w-6xl px-5">
        <p className="eyebrow"><T>{"Dream Board"}</T></p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl"><T>{"The places you want to go."}</T></h1>
        <div className="mt-10"><SavedBoard /></div>
      </div>
    </div>
  );
}
