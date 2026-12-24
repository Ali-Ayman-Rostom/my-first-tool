import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAccessDenied } from "@/components/AdminAccessDenied";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { CreateEventForm } from "./CreateEventForm";

export const metadata: Metadata = {
  title: "Create New Event — EUI Campus Hub",
  description:
    "Create a new university workshop or student activity on EUI Campus Hub.",
};

async function NewEventContent() {
  const { user, profile } = await requireAuth();

  if (profile?.role !== "admin") {
    return <AdminAccessDenied profile={profile} userEmail={user.email} />;
  }

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/admin/new" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Admin Dashboard</span>
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Create New Event
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Publish a workshop, seminar, club activity, or competition and
            choose which EUI faculties can see it.
          </p>
        </div>

        <CreateEventForm />
      </main>

      <Footer />
    </div>
  );
}

function NewEventFallback() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 h-14 w-64 animate-pulse rounded-2xl bg-white/10" />
        <div className="h-[520px] animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75" />
      </main>
    </div>
  );
}

export default function NewEventPage() {
  return (
    <Suspense fallback={<NewEventFallback />}>
      <NewEventContent />
    </Suspense>
  );
}
