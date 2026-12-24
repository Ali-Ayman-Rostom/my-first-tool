import {
  Calendar,
  CalendarDays,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminAccessDenied } from "@/components/AdminAccessDenied";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { getEvents, isEventEnded, type CampusEvent } from "@/lib/events";
import { getAllProfiles, type UserProfile } from "@/lib/profiles";
import { getRegistrationCountsByEventIds } from "@/lib/registrations";
import { AdminDashboardClient } from "./AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Dashboard — EUI Campus Hub",
  description:
    "Manage campus events, target majors, and user roles on EUI Campus Hub.",
};

async function AdminDashboardContent() {
  const { supabase, user, profile } = await requireAuth();

  if (profile?.role !== "admin") {
    return <AdminAccessDenied profile={profile} userEmail={user.email} />;
  }

  let events: CampusEvent[] = [];
  let profiles: UserProfile[] = [];
  let registrationCounts: Record<string, number> = {};
  let loadError: string | null = null;

  try {
    const [fetchedEvents, fetchedProfiles] = await Promise.all([
      getEvents(undefined, supabase),
      getAllProfiles(supabase),
    ]);
    events = fetchedEvents;
    profiles = fetchedProfiles;

    if (events.length > 0) {
      registrationCounts = await getRegistrationCountsByEventIds(
        events.map((e) => e.id),
        supabase
      );
    }
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Unable to load admin dashboard right now. Please try again later.";
  }

  const endedEventIds = events
    .filter((e) => isEventEnded(e.date_time))
    .map((e) => e.id);
  const upcomingCount = events.length - endedEventIds.length;
  const totalRegistrations = Object.values(registrationCounts).reduce(
    (sum, count) => sum + count,
    0
  );

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/admin" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
              <span>EUI Admin Console</span>
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
              Admin Dashboard
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Create, monitor, and manage EUI Campus Hub events and user roles
              across all faculties.
            </p>
          </div>

          <Link
            href="/admin/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Event</span>
          </Link>
        </div>

        {/* Stats Row */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#070d1f]/80 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Events
              </p>
              <CalendarDays className="h-4 w-4 text-blue-400" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-white">
              {events.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#070d1f]/80 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Upcoming Events
              </p>
              <Calendar className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-emerald-400">
              {upcomingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#070d1f]/80 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Registrations
              </p>
              <Users className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-cyan-400">
              {totalRegistrations}
            </p>
          </div>
        </div>

        <AdminDashboardClient
          events={events}
          registrationCounts={registrationCounts}
          endedEventIds={endedEventIds}
          profiles={profiles}
          currentUserId={user.id}
          loadError={loadError}
        />
      </main>

      <Footer />
    </div>
  );
}

function AdminDashboardFallback() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 h-16 w-72 animate-pulse rounded-2xl bg-white/10" />
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-white/10 bg-[#070d1f]/75"
            />
          ))}
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-white/10 bg-[#070d1f]/75"
            />
          ))}
        </div>
      </main>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardFallback />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
