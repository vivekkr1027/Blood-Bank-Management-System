import type { Metadata } from "next";
import { Suspense } from "react";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DemoBanner } from "@/components/DemoBanner";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "HemaLink | Regional Blood Bank & Transfusion Network",
  description:
    "Coordinated blood donation scheduling, hospital blood request management, and laboratory inventory oversight.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <Suspense fallback={<div className="h-10 bg-amber-50 border-b border-amber-200" />}>
          <DemoBanner />
        </Suspense>
        <Suspense
          fallback={
            <header className="h-16 border-b border-slate-200 bg-white px-4 flex items-center">
              <span className="font-bold text-slate-900">HemaLink</span>
            </header>
          }
        >
          <SiteHeader />
        </Suspense>
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Suspense fallback={<footer className="h-24 bg-slate-900" />}>
          <SiteFooter />
        </Suspense>
      </body>
    </html>
  );
}
