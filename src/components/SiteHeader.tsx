"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/events", label: "Events" },
  { href: "/booking", label: "My booking" },
  { href: "/organizer", label: "Organizer" },
];

function TicketMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="text-accent"
    >
      <path
        d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v2a1.7 1.7 0 0 0 0 3.4v2A1.5 1.5 0 0 1 16 14.5H4a1.5 1.5 0 0 1-1.5-1.5v-2a1.7 1.7 0 0 0 0-3.4v-2.1Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M7.5 4v10.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="2 2"
      />
      <path d="M11 8.2l1 1.3 1.8-2.3" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();

  const hrefFor = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-edge bg-background/80 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-2.5"
      >
        <Link
          href="/"
          className="flex items-center gap-2 text-lg tracking-tight"
          aria-label="PickTix home"
        >
          <TicketMark />
          <span className="font-display text-xl">PickTix</span>
        </Link>
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
          {LINKS.map((link) => {
            const active = hrefFor(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`nav-link flex items-center gap-1.5 transition-colors duration-150 ${
                    active
                      ? "text-accent"
                      : "text-foreground hover:text-accent-strong"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-1 w-1 rounded-full transition-opacity duration-150 ${
                      active ? "bg-accent opacity-100" : "opacity-0"
                    }`}
                  />
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
