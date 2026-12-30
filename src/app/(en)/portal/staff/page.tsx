import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { HeroFrame } from "@/components/HeroFrame";
import { StaffDashboard } from "@/components/staff/StaffDashboard";

export const metadata: Metadata = {
  alternates: { canonical: "/portal/staff", languages: languages("/portal/staff") }, openGraph: { url: "/portal/staff", images: ["/opengraph-image"] },
  title: "Staff workspace",
  robots: { index: false, follow: false },
};

export default function StaffPage() {
  return (
    <>
      <HeroFrame set="opportunities" />
      <StaffDashboard />
    </>
  );
}
