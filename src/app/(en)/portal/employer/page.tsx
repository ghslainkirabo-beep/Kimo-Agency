
import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import EmployerPortal from "@/components/EmployerPortal";

export const metadata: Metadata = {
  alternates: {
    canonical: "/portal/employer",
    languages: languages("/portal/employer"),
  },
  openGraph: {
    url: "/portal/employer",
    images: ["/opengraph-image"],
  },
  title: "Employer Centre — KIMO Agency",
  description:
    "Manage your recruitment, post job opportunities and follow applicants through KIMO Agency.",
};

export default function Portal() {
  return <EmployerPortal />;
}
