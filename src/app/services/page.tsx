import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { ServicesHubClient } from "./ServicesHubClient";

export const metadata: Metadata = {
  title: "Student Services — EUI Campus Hub",
  description:
    "Access the EUI GPA Calculator, Clubs Directory, and Lost & Found board.",
};

async function ServicesContent() {
  const { user, profile } = await requireAuth();

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/services" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <ServicesHubClient />
      </main>

      <Footer />
    </div>
  );
}

function ServicesFallback() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-10 h-44 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75"
            />
          ))}
        </div>
      </main>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<ServicesFallback />}>
      <ServicesContent />
    </Suspense>
  );
}
