"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/events", label: "Events" },
  { href: "/booking", label: "My booking" },
  { href: "/organizer", label: "Organizer" },
];

export default function SiteHeader() {
  const pathname = usePathname() ?? "/";

  function isActive(href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-edge bg-background/80 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3"
      >
        <Link href="/" className="text-lg font-semibold tracking-tight focus-visible:outline-accent">
          Pick<span className="text-accent">Tix</span>
        </Link>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-sm py-1 transition-colors hover:text-accent ${
                    active ? "font-semibold text-accent underline underline-offset-4" : "text-muted"
                  }`}
                >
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
