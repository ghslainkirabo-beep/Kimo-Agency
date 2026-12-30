import { languages } from "@/i18n/meta";
import type { Metadata } from "next";
import { HeroFrame } from "@/components/HeroFrame";
import { JoinForm } from "@/components/JoinForm";

export const metadata: Metadata = {
  alternates: { canonical: "/join", languages: languages("/join") }, openGraph: { url: "/join", images: ["/opengraph-image"] },
  title: "Join KIMO — sign in or create your account",
  description: "One account for your study, work and travel plans abroad. Sign in with Google or your email.",
};

export default function JoinPage() {
  return (
    <>
      <HeroFrame set="join" />
      <JoinForm />
    </>
  );
}
