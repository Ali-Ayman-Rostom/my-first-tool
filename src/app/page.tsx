import Link from "next/link";
import { Suspense } from "react";
import { getEvents, isEventEnded, type CampusEvent } from "@/lib/events";
import {
  calculateRemainingSeats,
  getRegistrationCountsByEventIds,
} from "@/lib/registrations";
import {
  EVENT_CATEGORIES,
  isEventCategory,
  type EventCategory,
} from "@/lib/validation";

const FILTER_OPTIONS = ["All", ...EVENT_CATEGORIES] as const;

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

interface EventFeedSectionProps {
  searchParams: Promise<{ category?: string }>;
}

async function EventFeedSection({ searchParams }: EventFeedSectionProps) {
  const params = await searchParams;
  const rawCategory = params.category?.trim();
  const activeCategory =
    rawCategory && isEventCategory(rawCategory) ? rawCategory : "All";

  let events: CampusEvent[] = [];
  let registrationCounts: Record<string, number> = {};
  let loadError: string | null = null;

  try {
    events = await getEvents(
      activeCategory === "All" ? undefined : activeCategory
    );
    if (events.length > 0) {
      registrationCounts = await getRegistrationCountsByEventIds(
        events.map((event) => event.id)
      );
    }
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Unable to load events right now. Please try again later.";
  }

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Filter events by category"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeCategory === option;
            const href =
              option === "All"
                ? "/"
                : `/?category=${encodeURIComponent(option)}`;

            return (
              <Link
                key={option}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white shadow-xs transition"
                    : "rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                }
              >
                {option}
              </Link>
            );
          })}
        </nav>

        {!loadError && (
          <p className="text-sm font-medium text-slate-500">
            {events.length} {events.length === 1 ? "event" : "events"}
            {activeCategory !== "All" ? ` in ${activeCategory}` : ""}
          </p>
        )}
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800"
        >
          <h2 className="font-semibold text-red-900">Could not load events</h2>
          <p className="mt-1 text-red-700">{loadError}</p>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">
            {activeCategory === "All"
              ? "No campus events yet"
              : `No ${activeCategory} events yet`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {activeCategory === "All"
              ? "There are no scheduled workshops or student activities yet. Post the first event to get CampusHub started."
              : `There are currently no events listed under ${activeCategory}. Try another category or post a new event.`}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/admin/new"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              + Post an Event
            </Link>
            {activeCategory !== "All" && (
              <Link
                href="/"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                View all events
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const hasEnded = isEventEnded(event.date_time);
            const remainingSeats = calculateRemainingSeats(
              event.capacity,
              registrationCounts[event.id] ?? 0
            );
            const isFull = remainingSeats <= 0;

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-200 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${CATEGORY_BADGE_STYLES[event.category]}`}
                    >
                      {event.category}
                    </span>
                    {hasEnded ? (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                        Ended
                      </span>
                    ) : isFull ? (
                      <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200">
                        Full
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-emerald-700">
                        {remainingSeats} of {event.capacity} left
                      </span>
                    )}
                  </div>

                  <h2 className="mt-4 text-lg font-semibold leading-snug text-slate-900">
                    <Link
                      href={`/events/${event.id}`}
                      className="transition hover:text-indigo-600"
                    >
                      {event.title}
                    </Link>
                  </h2>

                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {event.description}
                  </p>
                </div>

                <dl className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="font-medium text-slate-500">When</dt>
                    <dd className="text-right font-medium text-slate-800">
                      {formatEventDate(event.date_time)}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="font-medium text-slate-500">Where</dt>
                    <dd className="text-right text-slate-800">
                      {event.location}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="font-medium text-slate-500">Organizer</dt>
                    <dd className="text-right text-slate-800">
                      {event.organizer}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <Link
                    href={`/events/${event.id}`}
                    className="inline-flex items-center text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
                  >
                    {hasEnded || isFull
                      ? "View details \u2192"
                      : "View details & register \u2192"}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

function EventFeedFallback() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((option) => (
          <div
            key={option}
            className="h-8 w-24 animate-pulse rounded-full bg-slate-200"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
          />
        ))}
      </div>
    </div>
  );
}

interface HomePageProps {
  searchParams: Promise<{ category?: string }>;
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="text-xl font-bold tracking-tight text-indigo-600"
          >
            CampusHub
          </Link>
          <Link
            href="/admin/new"
            className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            + Post Event
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <section className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Upcoming Campus Events
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Explore workshops, seminars, club activities, and competitions
            happening across campus.
          </p>
        </section>

        <Suspense fallback={<EventFeedFallback />}>
          <EventFeedSection searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
