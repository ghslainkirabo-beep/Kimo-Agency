import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "flag-icons/css/flag-icons.min.css";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { ChatButton } from "@/components/ChatButton";
import { Reveal } from "@/components/Reveal";
import { SearchPalette } from "@/components/SearchPalette";
import { SITE_URL } from "@/content/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "KIMO Travel Agency — Study, work, visit & travel from Rwanda", template: "%s · KIMO Travel Agency" },
  description:
    "Study abroad, work permits, visas, flights, hotels and Rwanda safaris — planned with you in Kigali, priced in writing, tracked step by step.",
  applicationName: "KIMO Travel Agency",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  openGraph: { title: "KIMO Travel Agency", description: "From Rwanda to the world — study, work, visit and travel.", type: "website", url: SITE_URL, siteName: "KIMO Travel Agency" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F6EE" },
    { media: "(prefers-color-scheme: dark)", color: "#161A17" },
  ],
  viewportFit: "cover",
};

// Runs before paint: theme (saved or system) and lite mode on slow networks.
const boot = `try{var t=localStorage.getItem('kimo-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;var c=navigator.connection;if(c&&(c.saveData||/(^|-)2g|3g/.test(c.effectiveType||'')))document.documentElement.dataset.lite='1'}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <ChatButton />
        <Reveal />
        <SearchPalette />
      </body>
    </html>
  );
}
