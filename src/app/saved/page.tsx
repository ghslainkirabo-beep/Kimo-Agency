import type { Metadata } from "next";
import { SavedBoard } from "@/components/SavedBoard";

export const metadata: Metadata = {
  alternates: { canonical: "/saved" }, title: "My Dream Board" };

export default function Saved() {
  return (
    <div className="sky pb-6 pt-32 sm:pt-40">
      <div className="mx-auto max-w-6xl px-5">
        <p className="eyebrow">Dream Board</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] sm:text-5xl">The places you want to go.</h1>
        <div className="mt-10"><SavedBoard /></div>
      </div>
    </div>
  );
}
