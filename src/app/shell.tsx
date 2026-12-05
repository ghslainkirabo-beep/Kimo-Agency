import type { Metadata, Viewport } from "next";
import { DM_Sans, Geist, Geist_Mono, Syne } from "next/font/google";
import "flag-icons/css/flag-icons.min.css";
import "./globals.css";
import type { ReactNode } from "react";
import { LangProvider, T } from "@/i18n/client";
import { htmlLang, type Locale } from "@/i18n/config";
import { books } from "@/i18n/books";
import { ldJson, organization } from "@/lib/schema";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { ChatButton } from "@/components/ChatButton";
import { Reveal } from "@/components/Reveal";
import { SearchPalette } from "@/components/SearchPalette";
import { HapticsRoot } from "@/components/HapticsRoot";
import { TiltRoot } from "@/components/TiltRoot";
import { Island } from "@/components/Island";
import { MotionRoot } from "@/components/MotionRoot";
import { LiquidRoot } from "@/components/LiquidRoot";
import { SlidesRoot } from "@/components/SlidesRoot";
import { PhoneFeel } from "@/components/PhoneFeel";
import { BackToTop } from "@/components/BackToTop";
import { DeskLight } from "@/components/DeskLight";
import { SITE_URL } from "@/content/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const dmSans = DM_Sans({ variable: "--font-dm", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const syne = Syne({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700", "800"] });

export const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "KIMO Travel Agency — Study, work, visit & travel from Rwanda", template: "%s · KIMO Travel Agency" },
  description:
    "Study abroad, work permits, visas, flights, hotels and Rwanda safaris — planned with you in Kigali, priced in writing, tracked step by step.",
  applicationName: "KIMO Travel Agency",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  openGraph: { title: "KIMO Travel Agency", description: "From Rwanda to the world — study, work, visit and travel.", type: "website", url: SITE_URL, siteName: "KIMO Travel Agency" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F0E6" },
    { media: "(prefers-color-scheme: dark)", color: "#06182B" },
  ],
  viewportFit: "cover",
};

// Runs before paint: theme (saved or system) and lite mode on slow networks.
const boot = `document.documentElement.classList.add('js');document.addEventListener('load',function(e){var t=e.target;if(t&&t.tagName==='IMG'&&t.hasAttribute('data-photo'))t.classList.add('loaded')},true);try{var t=localStorage.getItem('kimo-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;var c=navigator.connection;if(c&&(c.saveData||/(^|-)2g|3g/.test(c.effectiveType||'')))document.documentElement.dataset.lite='1'}catch(e){}`;

/** The page frame shared by every language. */
export function Shell({ lang, children }: { lang: Locale; children: ReactNode }) {
  return (
    <html lang={htmlLang[lang]} suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${syne.variable} ${dmSans.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body className="min-h-dvh">
        <div aria-hidden className="ambient"><i /><i /><i /><i /></div>
        <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(organization(lang))} />
        <LangProvider lang={lang} book={books[lang]}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"><T>Skip to content</T></a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <ChatButton />
        <Reveal />
        <SearchPalette />
        <HapticsRoot />
        <TiltRoot />
        <Island />
        <MotionRoot />
        <LiquidRoot />
        <SlidesRoot />
        <PhoneFeel />
        <DeskLight />
        <BackToTop />
        </LangProvider>
      </body>
    </html>
  );
}
