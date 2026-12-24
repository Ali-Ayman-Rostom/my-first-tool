import { Sparkles } from "lucide-react";
import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/", label: "Events" },
  { href: "/my-events", label: "My Tickets" },
  { href: "/services", label: "Services" },
  { href: "/services/gpa", label: "GPA Calculator" },
  { href: "/services/clubs", label: "Clubs" },
  { href: "/services/lost-and-found", label: "Lost & Found" },
  { href: "/account", label: "My Account" },
] as const;

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#050a18]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-400 md:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-2.5 md:justify-start">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-blue-600 to-cyan-500 text-[10px] font-black text-white shadow-sm shadow-blue-500/30">
            EUI
          </span>
          <span className="font-semibold text-slate-200">EUI Campus Hub</span>
          <span className="text-slate-700">&bull;</span>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Sparkles className="h-3 w-3 text-cyan-400" />
            Egypt University of Informatics &mdash; Knowledge City
          </span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
        >
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-medium text-slate-400 transition hover:text-cyan-300"
            >
              {link.label}
            </Link>
          ))}
          <span className="hidden text-slate-700 sm:inline">&bull;</span>
          <span className="text-slate-500">&copy; 2026 EUI Campus Hub</span>
        </nav>
      </div>
    </footer>
  );
}
