import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="eui-ambient-bg relative flex min-h-screen flex-col overflow-hidden text-slate-50">
      <div
        aria-hidden="true"
        className="eui-tech-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]"
      />

      <header className="relative z-10 border-b border-white/10 bg-[#070d1f]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 text-xs font-black tracking-wider text-white shadow-lg shadow-blue-600/30">
              EUI
            </span>
            <span>EUI Campus Hub</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="w-full rounded-3xl border border-white/10 bg-[#070d1f]/85 p-8 text-center shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300 shadow-lg shadow-cyan-500/10">
            <Compass className="h-7 w-7" />
          </div>

          <p className="mt-5 font-mono text-xs font-bold uppercase tracking-widest text-cyan-400">
            Error 404
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">
            Page not found
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">
            The page you&apos;re looking for doesn&apos;t exist or may have been
            moved. Head back to the EUI Campus Hub feed to explore upcoming
            events and student services.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              Student Services
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
