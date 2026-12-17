import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getEventById, isEventEnded } from "@/lib/events";
import {
  calculateRemainingSeats,
  getRegistrationCount,
} from "@/lib/registrations";
import type { EventCategory } from "@/lib/validation";
import { RegistrationForm } from "./RegistrationForm";

export const metadata: Metadata = {
  title: "Event Details — CampusHub",
  description: "View campus event details and register for a seat on CampusHub.",
};

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  Workshop: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  Seminar: "bg-sky-50 text-sky-700 ring-sky-200",
  "Club Activity": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Competition: "bg-amber-50 text-amber-800 ring-amber-200",
};

function formatEventDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

interface EventDetailSectionProps {
  params: Promise<{ id: string }>;
}

async function EventDetailSection({ params }: EventDetailSectionProps) {
  const { id } = await params;

  let event = null;
  let registeredCount = 0;
  let loadError: string | null = null;

  try {
    event = await getEventById(id);
    if (event) {
      registeredCount = await getRegistrationCount(event.id);
    }
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Unable to load this event right now. Please try again later.";
  }

  if (loadError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
      >
        <h1 className="font-semibold text-red-900">Could not load event</h1>
        <p className="mt-1 text-red-700">{loadError}</p>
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

  return (
    <div className="space-y-8">
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${CATEGORY_BADGE_STYLES[event.category]}`}
          >
            {event.category}
          </span>
          <span
            className={
              hasEnded
                ? "inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200"
                : isFull
                  ? "inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200"
                  : "inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200"
            }
          >
            {hasEnded
              ? "Event ended"
              : isFull
                ? `Full (0 of ${event.capacity} seats left)`
                : `${remainingSeats} of ${event.capacity} ${event.capacity === 1 ? "seat" : "seats"} remaining`}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {event.title}
        </h1>

        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
          {event.description}
        </p>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              When
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {formatEventDate(event.date_time)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Where
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {event.location}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Organizer
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {event.organizer}
            </dd>
          </div>
        </dl>
      </article>

      <RegistrationForm
        eventId={event.id}
        remainingSeats={remainingSeats}
        hasEnded={hasEnded}
      />
    </div>
  );
}

function EventDetailFallback() {
  return (
    <div className="space-y-8">
      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
      <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
    </div>
  );
}

interface EventDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function EventDetailPage({ params }: EventDetailPageProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="text-lg font-bold tracking-tight text-indigo-600"
          >
            CampusHub
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            &larr; Back to Event Feed
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Suspense fallback={<EventDetailFallback />}>
          <EventDetailSection params={params} />
        </Suspense>
      </main>
    </div>
  );
}
