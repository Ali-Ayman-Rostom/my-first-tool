import { ArrowLeft, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { getClubs, type CampusClub } from "@/lib/clubs";
import { getEvents, isEventEnded, type CampusEvent } from "@/lib/events";
import {
  ClubsDirectoryClient,
  type ClubWithStats,
} from "./ClubsDirectoryClient";

export const metadata: Metadata = {
  title: "Clubs Directory — EUI Campus Hub",
  description:
    "Explore EUI student clubs, technical societies, and upcoming club events.",
};

async function ClubsContent() {
  const { supabase, user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";

  let rawClubs: CampusClub[] = [];
  let upcomingEvents: CampusEvent[] = [];
  let loadError: string | null = null;

  try {
    const [fetchedClubs, fetchedEvents] = await Promise.all([
      getClubs(supabase),
      getEvents(undefined, supabase),
    ]);
    rawClubs = fetchedClubs;
    const now = new Date();
    upcomingEvents = fetchedEvents.filter(
      (e) => !isEventEnded(e.date_time, now)
    );
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Could not load student clubs right now.";
  }

  const clubs: ClubWithStats[] = rawClubs.map((club) => {
    const clubNameLower = club.name.trim().toLowerCase();
    const upcomingCount = upcomingEvents.filter((ev) =>
      ev.organizer.toLowerCase().includes(clubNameLower)
    ).length;

    return {
      ...club,
      upcomingCount,
    };
  });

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
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            <span>EUI Student Life</span>
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            Student Clubs Directory
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Discover active EUI chapters, societies, and student clubs with live
            upcoming event counts.
          </p>
        </div>

        <ClubsDirectoryClient
          clubs={clubs}
          isAdmin={isAdmin}
          loadError={loadError}
        />
      </main>

      <Footer />
    </div>
  );
}

export default function ClubsDirectoryPage() {
  return (
    <Suspense
      fallback={
        <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
          <NavbarSkeleton />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#070d1f]/75"
                />
              ))}
            </div>
          </main>
        </div>
      }
    >
      <ClubsContent />
    </Suspense>
  );
}
