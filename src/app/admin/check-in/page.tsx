import { ArrowLeft, QrCode } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAccessDenied } from "@/components/AdminAccessDenied";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { getEvents, type CampusEvent } from "@/lib/events";
import {
  getEventRegistrations,
  type EventRegistration,
} from "@/lib/registrations";
import { CheckInScannerClient } from "./CheckInScannerClient";

export const metadata: Metadata = {
  title: "QR Check-In Scanner — EUI Campus Hub",
  description:
    "Scan student QR check-in passes and manage live event attendance.",
};

interface CheckInPageProps {
  searchParams: Promise<{ eventId?: string }>;
}

async function CheckInContent({ searchParams }: CheckInPageProps) {
  const [{ supabase, user, profile }, params] = await Promise.all([
    requireAuth(),
    searchParams,
  ]);

  if (profile?.role !== "admin") {
    return <AdminAccessDenied profile={profile} userEmail={user.email} />;
  }

  let events: CampusEvent[] = [];
  let registrations: EventRegistration[] = [];

  try {
    events = await getEvents(undefined, supabase);
  } catch {
    events = [];
  }

  const requestedId = params.eventId?.trim();
  const selectedEvent =
    events.find((e) => e.id === requestedId) ?? events[0] ?? null;

  if (selectedEvent) {
    try {
      registrations = await getEventRegistrations(selectedEvent.id, supabase);
    } catch {
      registrations = [];
    }
  }

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/admin" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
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
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            <QrCode className="h-3.5 w-3.5 text-cyan-400" />
            <span>Live Attendance Verification</span>
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            QR Check-In Scanner
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Verify student EUI Check-In Passes using your camera or check
            attendees in manually.
          </p>
        </div>

        <CheckInScannerClient
          key={selectedEvent?.id ?? "none"}
          events={events}
          selectedEvent={selectedEvent}
          initialRegistrations={registrations}
        />
      </main>

      <Footer />
    </div>
  );
}

export default function AdminCheckInPage({ searchParams }: CheckInPageProps) {
  return (
    <Suspense
      fallback={
        <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
          <NavbarSkeleton />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
            <div className="eui-shimmer h-96 rounded-3xl border border-white/10" />
          </main>
        </div>
      }
    >
      <CheckInContent searchParams={searchParams} />
    </Suspense>
  );
}
