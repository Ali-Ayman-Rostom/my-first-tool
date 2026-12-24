import { ArrowLeft, Calculator } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { GpaCalculatorClient } from "./GpaCalculatorClient";

export const metadata: Metadata = {
  title: "GPA Calculator — EUI Campus Hub",
  description:
    "Calculate your EUI semester and cumulative GPA on a 4.0 scale.",
};

async function GpaContent() {
  const { user, profile } = await requireAuth();

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/services" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Student Services</span>
          </Link>
        </div>

        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            <Calculator className="h-3.5 w-3.5 text-cyan-400" />
            <span>4.0 Scale Academic Calculator</span>
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            GPA Calculator
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Plan your semester grades and project your cumulative EUI GPA in
            real time.
          </p>
        </div>

        <GpaCalculatorClient />
      </main>

      <Footer />
    </div>
  );
}

export default function GpaCalculatorPage() {
  return (
    <Suspense
      fallback={
        <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
          <NavbarSkeleton />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
            <div className="h-96 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75" />
          </main>
        </div>
      }
    >
      <GpaContent />
    </Suspense>
  );
}
