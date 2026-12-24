import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  MapPin,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EventCoverBanner } from "@/components/EventCoverBanner";
import { Footer } from "@/components/Footer";
import { MajorBadgeList } from "@/components/MajorBadge";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { getEventById, isEventEnded } from "@/lib/events";
import {
  calculateRemainingSeats,
  getRegistrationCount,
  isStudentRegisteredForEvent,
} from "@/lib/registrations";
import type { EventCategory } from "@/lib/validation";
import { RegistrationForm } from "./RegistrationForm";

export const metadata: Metadata = {
  title: "Event Details — EUI Campus Hub",
  description:
    "View university event details and register for a seat on EUI Campus Hub.",
};

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  Workshop: "bg-blue-500/10 text-blue-300 border border-blue-500/25",
  Seminar: "bg-cyan-500/10 text-cyan-300 border border-cyan-500/25",
  "Club Activity":
    "bg-emerald-500/10 text-emerald-300 border border-emerald-500/25",
  Competition: "bg-amber-500/10 text-amber-300 border border-amber-500/25",
};

function formatDateParts(isoString: string): { date: string; time: string } {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return { date: isoString, time: "" };
  }

  return {
    date: new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsed),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed),
  };
}

interface EventDetailSectionProps {
  params: Promise<{ id: string }>;
}

async function EventDetailSection({ params }: EventDetailSectionProps) {
  const [{ supabase, user, profile }, { id }] = await Promise.all([
    requireAuth(),
    params,
  ]);

  const studentName = profile?.full_name?.trim() ?? "";
  const studentEmail = (profile?.email ?? user.email ?? "").trim();

  let event = null;
  let registeredCount = 0;
  let alreadyRegistered = false;
  let loadError: string | null = null;

  try {
    event = await getEventById(id, supabase);
    if (event) {
      const [count, isRegistered] = await Promise.all([
        getRegistrationCount(event.id, supabase),
        studentEmail
          ? isStudentRegisteredForEvent(event.id, studentEmail, supabase)
          : Promise.resolve(false),
      ]);
      registeredCount = count;
      alreadyRegistered = isRegistered;
    }
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Unable to load this event right now. Please try again later.";
  }

  if (loadError) {
    return (
      <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
        <Navbar profile={profile} userEmail={user.email} activePath="/events" />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200"
          >
            <h1 className="font-semibold text-rose-100">
              Could not load event
            </h1>
            <p className="mt-1 text-rose-300/90">{loadError}</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!event) {
    notFound();
  }

  const remainingSeats = calculateRemainingSeats(
    event.capacity,
    registeredCount
  );
  const isFull = remainingSeats <= 0;
  const hasEnded = isEventEnded(event.date_time);
  const { date, time } = formatDateParts(event.date_time);

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/events" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Events Feed</span>
          </Link>
        </div>

        <div className="space-y-8">
          <article className="overflow-hidden rounded-3xl border border-white/10 bg-[#070d1f]/85 shadow-2xl shadow-black/45 backdrop-blur-xl">
            <EventCoverBanner
              title={event.title}
              category={event.category}
              targetMajors={event.target_majors}
              imageUrl={event.image_url}
            />

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${CATEGORY_BADGE_STYLES[event.category]}`}
                >
                  {event.category}
                </span>
                <span
                  className={
                    hasEnded
                      ? "inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-400"
                      : isFull
                        ? "inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300"
                        : "inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300"
                  }
                >
                  {hasEnded
                    ? "Event ended"
                    : isFull
                      ? `Full (0 of ${event.capacity} seats left)`
                      : `${remainingSeats} of ${event.capacity} ${event.capacity === 1 ? "seat" : "seats"} remaining`}
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {event.title}
              </h1>

              <div className="mt-3">
                <MajorBadgeList majors={event.target_majors} />
              </div>

              <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-300 sm:text-base">
                {event.description}
              </p>

              <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-[#040814]/60 p-3.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Date
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-100">{date}</dd>
                  </div>
                </div>
                {time && (
                  <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-[#040814]/60 p-3.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                    <div>
                      <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                        Time
                      </dt>
                      <dd className="mt-0.5 font-medium text-slate-100">
                        {time}
                      </dd>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-[#040814]/60 p-3.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Location
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-100">
                      {event.location}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-[#040814]/60 p-3.5">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                  <div>
                    <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Organizer
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-100">
                      {event.organizer}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </article>

          <RegistrationForm
            eventId={event.id}
            remainingSeats={remainingSeats}
            hasEnded={hasEnded}
            defaultName={studentName}
            defaultEmail={studentEmail}
            alreadyRegistered={alreadyRegistered}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}

function EventDetailFallback() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="space-y-8">
          <div className="h-72 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75 p-6" />
          <div className="h-72 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75 p-6" />
        </div>
      </main>
    </div>
  );
}

interface EventDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function EventDetailPage({ params }: EventDetailPageProps) {
  return (
    <Suspense fallback={<EventDetailFallback />}>
      <EventDetailSection params={params} />
    </Suspense>
  );
}
