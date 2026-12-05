import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { StaffDashboard } from "@/components/staff/StaffDashboard";

export const metadata: Metadata = {
  alternates: { canonical: "/portal/staff", languages: languages("/portal/staff") },
  title: "Staff workspace",
  robots: { index: false, follow: false },
};

export default function StaffPage() {
  return <StaffDashboard />;
}
