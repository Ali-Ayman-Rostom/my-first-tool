import { ArrowLeft, CalendarX2 } from "lucide-react";
import Link from "next/link";
import { Footer } from "@/components/Footer";

export default function EventNotFound() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070d1f]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 text-xs font-black tracking-wider text-white shadow-lg shadow-blue-600/30">
              EUI
            </span>
            <span>EUI Campus Hub</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Events Feed</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/75 px-6 py-16 text-center backdrop-blur-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
            <CalendarX2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-white">
            Event not found
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            The event you&apos;re looking for doesn&apos;t exist, may have been
            removed, or is not available for your faculty.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
            >
              Browse Campus Events
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
