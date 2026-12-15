import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "PickTix",
    template: "%s | PickTix",
  },
  description: "Book seats for events with a visual seat map.",
};

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 border-b border-edge bg-background/80 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3"
      >
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Pick<span className="text-accent">Tix</span>
        </Link>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          {["Events", "My booking", "Organizer"].map((label) => (
            <li key={label} className="h-5 w-20 animate-pulse rounded bg-edge" aria-hidden="true" />
          ))}
        </ul>
      </nav>
    </header>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<HeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="border-t border-edge">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 px-6 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <p className="font-medium text-foreground">PickTix</p>
            <p>ISBA 2438 course project</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
