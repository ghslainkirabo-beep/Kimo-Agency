import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found · KIMO Travel Agency" };

// Any URL that matches no page at all (the app has one root layout per language).
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="min-h-dvh" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
        <div className="sky grid min-h-dvh place-items-center px-5 text-center">
          <div>
            <p className="tnum text-7xl font-bold tracking-tight">KGL → ???</p>
            <h1 className="mt-4 text-2xl font-semibold">This page missed its flight.</h1>
            <p className="mt-2 text-ink-2">The link may be old or mistyped. · Lien introuvable. · Iyi paji ntibonetse.</p>
            <Link href="/" className="btn btn-primary mt-8">Back to home</Link>
          </div>
        </div>
      </body>
    </html>
  );
}
