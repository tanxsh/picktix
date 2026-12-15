import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Instrument_Serif, Inter_Tight, Geist_Mono } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

const displaySerif = Instrument_Serif({
  variable: "--font-display-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const grotesk = Inter_Tight({
  variable: "--font-grotesk",
  subsets: ["latin"],
});

const monoCode = Geist_Mono({
  variable: "--font-mono-code",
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
    <html
      lang="en"
      className={`${displaySerif.variable} ${grotesk.variable} ${monoCode.variable} h-full antialiased`}
      style={{ colorScheme: "dark" }}
    >
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<HeaderFallback />}>
          <SiteHeader />
        </Suspense>
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="mt-auto border-t border-edge">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-6 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <p className="font-display text-base tracking-wide text-foreground">
              PickTix
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
