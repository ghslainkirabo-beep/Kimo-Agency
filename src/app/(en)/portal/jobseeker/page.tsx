import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { HeroFrame } from "@/components/HeroFrame";
import { JobseekerPortal } from "@/components/JobseekerPortal";

export const metadata: Metadata = {
  alternates: { canonical: "/portal/jobseeker", languages: languages("/portal/jobseeker") }, openGraph: { url: "/portal/jobseeker", images: ["/opengraph-image"] },
  title: "Jobseeker portal — KIMO",
  description: "Your profile, your countries and every step of your journey abroad.",
  robots: { index: false, follow: false },
};

export default function JobseekerPage() {
  return (
    <>
      <HeroFrame set="opportunities" />
      <JobseekerPortal />
    </>
  );
}
