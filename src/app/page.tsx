import { Suspense } from "react";
import { EventFeedClient } from "@/components/EventFeedClient";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { getEvents, isEventEnded, type CampusEvent } from "@/lib/events";
import {
  getRegisteredEventIdsByEmail,
  getRegistrationCountsByEventIds,
} from "@/lib/registrations";
import { EVENT_CATEGORIES, isEventCategory } from "@/lib/validation";

const FILTER_OPTIONS = ["All", ...EVENT_CATEGORIES] as const;

interface HomeContentProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

async function HomeContent({ searchParams }: HomeContentProps) {
  const [{ supabase, user, profile }, params] = await Promise.all([
    requireAuth(),
    searchParams,
  ]);

  const rawCategory = params.category?.trim();
  const initialCategory =
    rawCategory && isEventCategory(rawCategory) ? rawCategory : "All";
  const initialSearchQuery = params.q?.trim() ?? "";

  const isAdmin = profile?.role === "admin";
  const displayName =
    profile?.full_name?.trim() || user.email?.split("@")[0] || "Student";
  const studentEmail = (profile?.email ?? user.email ?? "").trim().toLowerCase();

  let events: CampusEvent[] = [];
  let registrationCounts: Record<string, number> = {};
  let registeredEventIds: string[] = [];
  let loadError: string | null = null;

  try {
    events = await getEvents(
      {
        studentMajor: isAdmin ? null : (profile?.major ?? null),
      },
      supabase
    );

    if (events.length > 0) {
      const eventIds = events.map((event) => event.id);
      const [counts, userRegs] = await Promise.all([
        getRegistrationCountsByEventIds(eventIds, supabase),
        studentEmail
          ? getRegisteredEventIdsByEmail(studentEmail, eventIds, supabase)
          : Promise.resolve(new Set<string>()),
      ]);
      registrationCounts = counts;
      registeredEventIds = Array.from(userRegs);
    }
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Unable to load events right now. Please try again later.";
  }

  const now = new Date();
  const endedEventIds = events
    .filter((event) => isEventEnded(event.date_time, now))
    .map((event) => event.id);

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/" />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <EventFeedClient
          events={events}
          registrationCounts={registrationCounts}
          registeredEventIds={registeredEventIds}
          endedEventIds={endedEventIds}
          initialCategory={initialCategory}
          initialSearchQuery={initialSearchQuery}
          displayName={displayName}
          major={profile?.major ?? null}
          isAdmin={isAdmin}
          loadError={loadError}
          nowIso={now.toISOString()}
        />
      </main>

      <Footer />
    </div>
  );
}

function HomeFallback() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-8 h-52 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <div className="mb-5 h-14 animate-pulse rounded-2xl border border-white/10 bg-[#070d1f]/75" />
            <div className="mb-6 flex flex-wrap gap-2">
              {FILTER_OPTIONS.map((option) => (
                <div
                  key={option}
                  className="h-10 w-24 animate-pulse rounded-xl bg-white/10"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[#070d1f]/75"
                />
              ))}
            </div>
          </div>
          <div className="hidden h-96 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75 lg:block" />
        </div>
      </main>
    </div>
  );
}

interface HomePageProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
