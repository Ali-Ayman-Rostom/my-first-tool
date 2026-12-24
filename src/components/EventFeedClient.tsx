"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpDown,
  Building2,
  Calendar,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flame,
  LayoutGrid,
  MapPin,
  Plus,
  Presentation,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EventCoverBanner } from "@/components/EventCoverBanner";
import { EventDetailDrawer } from "@/components/EventDetailDrawer";
import { MajorBadge, MajorBadgeList } from "@/components/MajorBadge";
import type { CampusEvent } from "@/lib/events";
import { getMajorLabel } from "@/lib/majors";
import { calculateRemainingSeats } from "@/lib/registrations";
import { EVENT_CATEGORIES, type EventCategory } from "@/lib/validation";

const FILTER_OPTIONS = ["All", ...EVENT_CATEGORIES] as const;
type FilterOption = (typeof FILTER_OPTIONS)[number];
type SortOption = "soonest" | "popular" | "most_seats";

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  Workshop: "bg-blue-500/20 text-blue-200 border border-blue-400/30",
  Seminar: "bg-cyan-500/20 text-cyan-200 border border-cyan-400/30",
  "Club Activity":
    "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30",
  Competition: "bg-amber-500/20 text-amber-200 border border-amber-400/30",
};

function CategoryIcon({
  category,
  className = "h-3.5 w-3.5",
}: {
  category: FilterOption;
  className?: string;
}) {
  switch (category) {
    case "All":
      return <LayoutGrid className={className} />;
    case "Workshop":
      return <Wrench className={className} />;
    case "Seminar":
      return <Presentation className={className} />;
    case "Club Activity":
      return <Users className={className} />;
    case "Competition":
      return <Trophy className={className} />;
  }
}

function formatDateParts(isoString: string): {
  date: string;
  shortDate: string;
  time: string;
} {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return { date: isoString, shortDate: isoString, time: "" };
  }

  return {
    date: new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsed),
    shortDate: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(parsed),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed),
  };
}

export interface EventFeedClientProps {
  events: CampusEvent[];
  registrationCounts: Record<string, number>;
  registeredEventIds: string[];
  endedEventIds: string[];
  initialCategory: FilterOption;
  initialSearchQuery?: string;
  displayName: string;
  major: string | null;
  isAdmin: boolean;
  loadError: string | null;
  nowIso: string;
}

const gridVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: "easeOut" as const },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: 0.16, ease: "easeIn" as const },
  },
};

export function EventFeedClient({
  events,
  registrationCounts,
  registeredEventIds,
  endedEventIds,
  initialCategory,
  initialSearchQuery = "",
  displayName,
  major,
  isAdmin,
  loadError,
  nowIso,
}: EventFeedClientProps) {
  const [activeCategory, setActiveCategory] =
    useState<FilterOption>(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [sortBy, setSortBy] = useState<SortOption>("soonest");

  // Local optimistic registration tracking when toggling in the drawer
  const [localCounts, setLocalCounts] =
    useState<Record<string, number>>(registrationCounts);
  const [localRegisteredIds, setLocalRegisteredIds] =
    useState<string[]>(registeredEventIds);

  // Slide-over detail drawer state
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // Sidebar quick filters
  const [openSeatsOnly, setOpenSeatsOnly] = useState(true);
  const [myFacultyOnly, setMyFacultyOnly] = useState(false);
  const [thisWeekOnly, setThisWeekOnly] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const registeredSet = useMemo(
    () => new Set(localRegisteredIds),
    [localRegisteredIds]
  );
  const endedSet = useMemo(() => new Set(endedEventIds), [endedEventIds]);
  const nowTimestamp = useMemo(() => new Date(nowIso).getTime(), [nowIso]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  // Filtered + Sorted main grid events
  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = events.filter((event) => {
      if (activeCategory !== "All" && event.category !== activeCategory) {
        return false;
      }
      if (!query) return true;

      return (
        event.title.toLowerCase().includes(query) ||
        event.organizer.toLowerCase().includes(query) ||
        event.description.toLowerCase().includes(query) ||
        event.location.toLowerCase().includes(query)
      );
    });

    const sorted = [...matched];
    if (sortBy === "soonest") {
      sorted.sort(
        (a, b) =>
          new Date(a.date_time).getTime() - new Date(b.date_time).getTime()
      );
    } else if (sortBy === "popular") {
      sorted.sort(
        (a, b) => (localCounts[b.id] ?? 0) - (localCounts[a.id] ?? 0)
      );
    } else if (sortBy === "most_seats") {
      sorted.sort((a, b) => {
        const seatsA = calculateRemainingSeats(
          a.capacity,
          localCounts[a.id] ?? 0
        );
        const seatsB = calculateRemainingSeats(
          b.capacity,
          localCounts[b.id] ?? 0
        );
        return seatsB - seatsA;
      });
    }

    return sorted;
  }, [events, activeCategory, searchQuery, sortBy, localCounts]);

  // Available Events Sidebar list
  const sidebarEvents = useMemo(() => {
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    return events
      .filter((event) => {
        if (endedSet.has(event.id)) return false;

        const remaining = calculateRemainingSeats(
          event.capacity,
          localCounts[event.id] ?? 0
        );
        if (openSeatsOnly && remaining <= 0) return false;

        if (myFacultyOnly && major) {
          const targets = event.target_majors ?? [];
          if (!targets.includes(major as never)) return false;
        }

        if (thisWeekOnly) {
          const eventTime = new Date(event.date_time).getTime();
          if (
            Number.isNaN(eventTime) ||
            eventTime < nowTimestamp ||
            eventTime > nowTimestamp + sevenDaysMs
          ) {
            return false;
          }
        }

        return true;
      })
      .sort(
        (a, b) =>
          new Date(a.date_time).getTime() - new Date(b.date_time).getTime()
      );
  }, [
    events,
    endedSet,
    localCounts,
    openSeatsOnly,
    myFacultyOnly,
    major,
    thisWeekOnly,
    nowTimestamp,
  ]);

  const upcomingCount = useMemo(
    () => events.filter((event) => !endedSet.has(event.id)).length,
    [events, endedSet]
  );

  function handleCategoryChange(option: FilterOption) {
    setActiveCategory(option);
    if (typeof window !== "undefined") {
      const nextUrl =
        option === "All" ? "/" : `/?category=${encodeURIComponent(option)}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }

  function handleRegistrationChange(eventId: string, registered: boolean) {
    setLocalRegisteredIds((prev) => {
      const exists = prev.includes(eventId);
      if (registered && !exists) return [...prev, eventId];
      if (!registered && exists) return prev.filter((id) => id !== eventId);
      return prev;
    });
    setLocalCounts((prev) => ({
      ...prev,
      [eventId]: Math.max(0, (prev[eventId] ?? 0) + (registered ? 1 : -1)),
    }));
  }

  const sidebarTogglePills = (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => setOpenSeatsOnly((v) => !v)}
        aria-pressed={openSeatsOnly}
        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
          openSeatsOnly
            ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
            : "border-white/10 bg-white/[0.04] text-slate-400 hover:text-slate-200"
        }`}
      >
        Open Seats Only
      </button>
      {major && (
        <button
          type="button"
          onClick={() => setMyFacultyOnly((v) => !v)}
          aria-pressed={myFacultyOnly}
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
            myFacultyOnly
              ? "border-blue-400/40 bg-blue-500/20 text-blue-200"
              : "border-white/10 bg-white/[0.04] text-slate-400 hover:text-slate-200"
          }`}
        >
          My Faculty
        </button>
      )}
      <button
        type="button"
        onClick={() => setThisWeekOnly((v) => !v)}
        aria-pressed={thisWeekOnly}
        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
          thisWeekOnly
            ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
            : "border-white/10 bg-white/[0.04] text-slate-400 hover:text-slate-200"
        }`}
      >
        This Week
      </button>
    </div>
  );

  return (
    <>
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#070d1f] via-[#0a1533] to-[#06182c] p-6 shadow-2xl shadow-black/50 sm:p-9"
      >
        <div
          aria-hidden="true"
          className="eui-tech-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_80%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-blue-600/25 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05 }}
              className="flex flex-wrap items-center gap-2"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                <span>Egypt University of Informatics &bull; Knowledge City</span>
              </span>
              {major && <MajorBadge major={major} size="sm" />}
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Admin Access</span>
                </span>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.1 }}
            >
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[40px] lg:leading-tight">
                Welcome to{" "}
                <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-teal-200 bg-clip-text text-transparent">
                  EUI Campus Hub
                </span>
                , {displayName}
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
                {isAdmin
                  ? "Oversee all university workshops, tech talks, hackathons, and club activities across every EUI faculty."
                  : major
                    ? `Discover upcoming workshops, seminars, and competitions curated for ${getMajorLabel(major)} and all EUI faculties.`
                    : "Explore upcoming university workshops, seminars, club activities, and competitions happening across campus."}
              </p>
            </motion.div>

            {!loadError && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.16 }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#040814]/65 px-3.5 py-2 text-xs backdrop-blur-md">
                  <CalendarDays className="h-4 w-4 text-cyan-400" />
                  <span className="font-semibold text-white">
                    {upcomingCount}
                  </span>
                  <span className="text-slate-400">
                    Upcoming {upcomingCount === 1 ? "Event" : "Events"}
                  </span>
                </div>
                <Link
                  href="/my-events"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-[#040814]/65 px-3.5 py-2 text-xs backdrop-blur-md transition hover:border-emerald-400/40"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span className="font-semibold text-white">
                    {localRegisteredIds.length}
                  </span>
                  <span className="text-slate-400">Your Registered</span>
                </Link>
              </motion.div>
            )}
          </div>

          {isAdmin && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.18 }}
              className="flex shrink-0 flex-wrap items-center gap-2.5"
            >
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
              >
                <Settings className="h-4 w-4 text-cyan-400" />
                <span>Manage Events</span>
              </Link>
              <motion.div whileTap={{ scale: 0.97 }}>
                <Link
                  href="/admin/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Event</span>
                </Link>
              </motion.div>
            </motion.div>
          )}
        </div>
      </motion.section>

      {/* Mobile Collapsible Available Events Strip */}
      {!loadError && (
        <div className="mb-6 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#070d1f]/85 px-4 py-3 text-left text-sm font-semibold text-white backdrop-blur-md"
          >
            <span className="inline-flex items-center gap-2">
              <Flame className="h-4 w-4 text-cyan-400" />
              <span>Available Events</span>
              <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 text-xs font-bold text-cyan-300">
                {sidebarEvents.length}
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-400 transition-transform ${
                mobileSidebarOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <AnimatePresence>
            {mobileSidebarOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="mt-2 space-y-3 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-4 backdrop-blur-md">
                  {sidebarTogglePills}
                  {sidebarEvents.length === 0 ? (
                    <p className="py-3 text-center text-xs text-slate-400">
                      No upcoming events match these quick filters.
                    </p>
                  ) : (
                    <div className="flex gap-3 overflow-x-auto pb-1">
                      {sidebarEvents.map((ev) => {
                        const remaining = calculateRemainingSeats(
                          ev.capacity,
                          localCounts[ev.id] ?? 0
                        );
                        const { shortDate, time } = formatDateParts(
                          ev.date_time
                        );
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEventId(ev.id)}
                            className="w-60 shrink-0 rounded-xl border border-white/10 bg-[#040814]/80 p-3 text-left transition hover:border-cyan-400/40"
                          >
                            <p className="truncate text-xs font-bold text-white">
                              {ev.title}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                              {shortDate} {time && `• ${time}`}
                            </p>
                            <p className="mt-2 text-[11px] font-semibold text-emerald-400">
                              {remaining}/{ev.capacity} left
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Split-View Layout: Main Feed + Sticky Desktop Sidebar */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: Search, Sort, Categories & Event Cards */}
        <div className="min-w-0">
          {/* Live Search & Sort Bar */}
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-3 shadow-lg shadow-black/25 backdrop-blur-xl sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workshops, clubs, rooms, or topics..."
                aria-label="Search events"
                className="block w-full rounded-xl border border-white/10 bg-[#040814]/80 py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="relative shrink-0">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cyan-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort events"
                className="block w-full cursor-pointer rounded-xl border border-white/10 bg-[#040814]/80 py-2.5 pl-9 pr-8 text-xs font-semibold text-slate-200 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25 sm:w-auto"
              >
                <option value="soonest" className="bg-[#070d1f]">
                  Sort: Soonest
                </option>
                <option value="popular" className="bg-[#070d1f]">
                  Sort: Most Popular
                </option>
                <option value="most_seats" className="bg-[#070d1f]">
                  Sort: Most Seats Left
                </option>
              </select>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <nav
              aria-label="Filter events by category"
              className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-1.5 backdrop-blur-md"
            >
              {FILTER_OPTIONS.map((option) => {
                const isActive = activeCategory === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleCategoryChange(option)}
                    aria-pressed={isActive}
                    className={`relative inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:px-3.5 sm:py-2 sm:text-sm ${
                      isActive
                        ? "text-white"
                        : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeFilter"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 shadow-md shadow-blue-600/30"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <CategoryIcon category={option} className="h-3.5 w-3.5" />
                      <span>{option}</span>
                    </span>
                  </button>
                );
              })}
            </nav>

            {!loadError && (
              <p className="text-xs font-medium text-slate-400 sm:text-sm">
                Showing{" "}
                <span className="font-semibold text-white">
                  {filteredEvents.length}
                </span>{" "}
                {filteredEvents.length === 1 ? "event" : "events"}
              </p>
            )}
          </div>

          {/* Feed Body */}
          {loadError ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200"
            >
              <h2 className="font-semibold text-rose-100">
                Could not load events
              </h2>
              <p className="mt-1 text-rose-300/90">{loadError}</p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {filteredEvents.length === 0 ? (
                <motion.div
                  key={`empty-${activeCategory}-${searchQuery}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="relative overflow-hidden rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-16 text-center backdrop-blur-md"
                >
                  <div
                    aria-hidden="true"
                    className="eui-dot-matrix pointer-events-none absolute inset-0 opacity-35"
                  />
                  <div className="relative">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300 shadow-lg shadow-cyan-500/10">
                      <CalendarX2 className="h-7 w-7" />
                    </div>
                    <h2 className="mt-5 text-xl font-bold text-white">
                      {searchQuery
                        ? "No events match your search"
                        : activeCategory === "All"
                          ? "No campus events scheduled yet"
                          : `No ${activeCategory} events found`}
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                      {searchQuery
                        ? "Try a different keyword or reset your filters to browse all upcoming campus events."
                        : "Check back soon for upcoming EUI workshops, seminars, and student activities."}
                    </p>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      {isAdmin && !searchQuery && (
                        <Link
                          href="/admin/new"
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Create First Event</span>
                        </Link>
                      )}
                      {(searchQuery || activeCategory !== "All") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            handleCategoryChange("All");
                          }}
                          className="inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
                        >
                          Reset filters
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`grid-${activeCategory}-${sortBy}`}
                  variants={gridVariants}
                  initial="hidden"
                  animate="show"
                  exit="hidden"
                  className="grid grid-cols-1 gap-6 md:grid-cols-2"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredEvents.map((event) => {
                      const hasEnded = endedSet.has(event.id);
                      const registeredCount = localCounts[event.id] ?? 0;
                      const remainingSeats = calculateRemainingSeats(
                        event.capacity,
                        registeredCount
                      );
                      const isFull = remainingSeats <= 0;
                      const isRegistered = registeredSet.has(event.id);
                      const { date, time } = formatDateParts(event.date_time);

                      return (
                        <motion.article
                          key={event.id}
                          layout
                          variants={cardVariants}
                          whileHover={{ y: -4 }}
                          transition={{ duration: 0.2 }}
                          onClick={() => setSelectedEventId(event.id)}
                          className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#070d1f]/85 shadow-xl shadow-black/35 backdrop-blur-md transition-colors duration-200 hover:border-cyan-400/40 hover:shadow-[0_14px_38px_-14px_rgba(6,182,212,0.3)]"
                        >
                          {/* 16:9 Cover Banner */}
                          <EventCoverBanner
                            title={event.title}
                            category={event.category}
                            targetMajors={event.target_majors}
                            imageUrl={event.image_url}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md ${CATEGORY_BADGE_STYLES[event.category]}`}
                              >
                                <CategoryIcon
                                  category={event.category}
                                  className="h-3 w-3"
                                />
                                <span>{event.category}</span>
                              </span>

                              {hasEnded ? (
                                <span className="inline-flex items-center rounded-full border border-slate-600/60 bg-[#040814]/80 px-2.5 py-0.5 text-xs font-semibold text-slate-300 backdrop-blur-md">
                                  Ended
                                </span>
                              ) : isFull ? (
                                <span className="inline-flex items-center rounded-full border border-rose-500/40 bg-[#040814]/80 px-2.5 py-0.5 text-xs font-semibold text-rose-300 backdrop-blur-md">
                                  Full
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full border border-emerald-500/35 bg-[#040814]/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 backdrop-blur-md">
                                  {remainingSeats}/{event.capacity} left
                                </span>
                              )}
                            </div>

                            <div className="flex items-end justify-between">
                              <MajorBadgeList majors={event.target_majors} />
                            </div>
                          </EventCoverBanner>

                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <h2 className="text-lg font-bold leading-snug text-white transition group-hover:text-cyan-300">
                                {event.title}
                              </h2>
                              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-400">
                                {event.description}
                              </p>
                            </div>

                            <div>
                              <dl className="mt-4 space-y-2 border-t border-white/10 pt-3.5 text-xs text-slate-400">
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                                  <dd className="truncate font-medium text-slate-200">
                                    {date}
                                    {time ? ` • ${time}` : ""}
                                  </dd>
                                </div>
                                <div className="flex items-center gap-2">
                                  <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                                  <dd className="truncate text-slate-300">
                                    {event.location}
                                  </dd>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Building2 className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                                  <dd className="truncate text-slate-400">
                                    {event.organizer}
                                  </dd>
                                </div>
                              </dl>

                              <div className="mt-4 border-t border-white/10 pt-3.5">
                                {isRegistered ? (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedEventId(event.id);
                                    }}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:border-emerald-400/50 hover:bg-emerald-500/20"
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>Registered</span>
                                  </motion.button>
                                ) : hasEnded || isFull ? (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedEventId(event.id);
                                    }}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
                                  >
                                    <span>View Details</span>
                                    <ArrowRight className="h-4 w-4" />
                                  </motion.button>
                                ) : (
                                  <motion.button
                                    whileTap={{ scale: 0.97 }}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedEventId(event.id);
                                    }}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:shadow-cyan-500/35 hover:brightness-110"
                                  >
                                    <span>Register</span>
                                    <ArrowRight className="h-4 w-4" />
                                  </motion.button>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Right: Sticky Desktop Available Events Sidebar */}
        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#070d1f]/85 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <div className="border-b border-white/10 bg-gradient-to-r from-blue-600/15 via-cyan-500/10 to-transparent p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 text-sm font-bold tracking-wide text-white">
                  <Flame className="h-4 w-4 text-cyan-400" />
                  <span>Available Events</span>
                </h2>
                <span className="rounded-full border border-cyan-400/25 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-bold text-cyan-200">
                  {sidebarEvents.length}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Quick-browse upcoming sessions with seats ready to claim.
              </p>
              <div className="mt-3.5">{sidebarTogglePills}</div>
            </div>

            <div className="max-h-[calc(100vh-16rem)] space-y-2.5 overflow-y-auto p-4">
              {sidebarEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 bg-[#040814]/50 px-4 py-8 text-center">
                  <p className="text-xs font-semibold text-slate-300">
                    No events match these filters
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Toggle a filter pill above to see more upcoming sessions.
                  </p>
                </div>
              ) : (
                sidebarEvents.map((ev) => {
                  const remaining = calculateRemainingSeats(
                    ev.capacity,
                    localCounts[ev.id] ?? 0
                  );
                  const { shortDate, time } = formatDateParts(ev.date_time);
                  const isRegistered = registeredSet.has(ev.id);

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className="group block w-full rounded-2xl border border-white/10 bg-[#040814]/70 p-3.5 text-left transition hover:border-cyan-400/40 hover:bg-[#09142f]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-xs font-bold leading-snug text-slate-100 transition group-hover:text-cyan-300">
                          {ev.title}
                        </p>
                        {isRegistered && (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Clock className="h-3 w-3 text-blue-400" />
                          <span>
                            {shortDate}
                            {time ? `, ${time}` : ""}
                          </span>
                        </span>
                        <span
                          className={
                            remaining <= 0
                              ? "font-semibold text-rose-400"
                              : remaining <= 5
                                ? "font-semibold text-amber-300"
                                : "font-semibold text-emerald-400"
                          }
                        >
                          {remaining}/{ev.capacity} left
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Event Detail Slide-Over Drawer */}
      <EventDetailDrawer
        event={selectedEvent}
        registeredCount={
          selectedEvent ? (localCounts[selectedEvent.id] ?? 0) : 0
        }
        isRegistered={
          selectedEvent ? registeredSet.has(selectedEvent.id) : false
        }
        hasEnded={selectedEvent ? endedSet.has(selectedEvent.id) : false}
        onClose={() => setSelectedEventId(null)}
        onRegistrationChange={handleRegistrationChange}
      />
    </>
  );
}
