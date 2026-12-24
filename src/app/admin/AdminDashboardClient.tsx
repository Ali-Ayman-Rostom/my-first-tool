"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Calendar,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  QrCode,
  Search,
  SearchX,
  ShieldCheck,
  ShieldMinus,
  ShieldPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { MajorBadge, MajorBadgeList } from "@/components/MajorBadge";
import { useToast } from "@/components/ToastProvider";
import { UserAvatar } from "@/components/UserAvatar";
import type { CampusEvent } from "@/lib/events";
import {
  getMajorAccentGradient,
  getMajorLabel,
  getMajorShortLabel,
} from "@/lib/majors";
import type { UserProfile, UserRole } from "@/lib/profiles";
import {
  exportEventAttendeesAction,
  updateUserRoleAction,
} from "./actions";
import { DeleteEventButton } from "./DeleteEventButton";
import { EventFormModal, type EventModalState } from "./EventFormModal";

type AdminTab = "events" | "users";
type RoleFilter = "all" | "student" | "admin";

const ROLE_FILTER_OPTIONS: ReadonlyArray<{ id: RoleFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "student", label: "Students" },
  { id: "admin", label: "Admins" },
];

function formatEventDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

interface AdminDashboardClientProps {
  events: CampusEvent[];
  registrationCounts: Record<string, number>;
  endedEventIds: string[];
  profiles: UserProfile[];
  currentUserId: string;
  loadError: string | null;
}

export function AdminDashboardClient({
  events,
  registrationCounts,
  endedEventIds,
  profiles,
  currentUserId,
  loadError,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const globalToast = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>("events");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [exportingEventId, setExportingEventId] = useState<string | null>(null);
  const [eventModal, setEventModal] = useState<EventModalState | null>(null);
  const [isPending, startTransition] = useTransition();

  const endedSet = useMemo(() => new Set(endedEventIds), [endedEventIds]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filteredProfiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return profiles.filter((userProfile) => {
      if (roleFilter !== "all" && userProfile.role !== roleFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const fullName = (userProfile.full_name ?? "").toLowerCase();
      const email = userProfile.email.toLowerCase();
      const rawMajor = (userProfile.major ?? "").toLowerCase();
      const majorLabel = getMajorLabel(userProfile.major).toLowerCase();
      const majorShort = getMajorShortLabel(userProfile.major).toLowerCase();

      return (
        fullName.includes(query) ||
        email.includes(query) ||
        rawMajor.includes(query) ||
        majorLabel.includes(query) ||
        majorShort.includes(query)
      );
    });
  }, [profiles, searchQuery, roleFilter]);

  function handleRoleChange(userProfile: UserProfile, nextRole: UserRole) {
    setToast(null);
    setUpdatingUserId(userProfile.id);
    const label =
      userProfile.full_name?.trim() || userProfile.email.split("@")[0];

    startTransition(async () => {
      const result = await updateUserRoleAction(userProfile.id, nextRole);
      if (result.error) {
        setToast({ type: "error", message: result.error });
        globalToast.error(result.error);
      } else {
        const msg =
          nextRole === "admin"
            ? `${label} has been promoted to Admin.`
            : `${label} has been demoted to Student.`;
        setToast({ type: "success", message: msg });
        globalToast.success(msg);
        router.refresh();
      }
      setUpdatingUserId(null);
    });
  }

  function handleExportCsv(event: CampusEvent) {
    setToast(null);
    setExportingEventId(event.id);
    startTransition(async () => {
      const result = await exportEventAttendeesAction(event.id);
      setExportingEventId(null);

      if (result.error || result.csv === null) {
        const errMsg = result.error ?? "Failed to export attendees.";
        setToast({ type: "error", message: errMsg });
        globalToast.error(errMsg);
        return;
      }

      const blob = new Blob([result.csv], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const safeSlug = event.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 50);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${safeSlug || "event"}-attendees.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      const msg = `Exported ${result.count} ${result.count === 1 ? "attendee" : "attendees"} for "${event.title}".`;
      setToast({ type: "success", message: msg });
      globalToast.success(msg);
    });
  }

  return (
    <div>
      {/* Tab Switcher */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Admin sections"
          className="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-1.5 backdrop-blur-md"
        >
          {(
            [
              {
                id: "events" as const,
                label: "Events",
                count: events.length,
                icon: CalendarDays,
              },
              {
                id: "users" as const,
                label: "Manage Users",
                count: profiles.length,
                icon: Users,
              },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  isActive ? "text-white" : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="adminActiveTab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 shadow-md shadow-blue-600/30"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Shared Toast Banner */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            role={toast.type === "error" ? "alert" : "status"}
            className={`mb-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur-md ${
              toast.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/30 bg-rose-500/10 text-rose-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === "success" && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-current/70 transition hover:bg-white/10 hover:text-current"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {loadError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200"
        >
          <h2 className="font-semibold text-rose-100">
            Could not load dashboard data
          </h2>
          <p className="mt-1 text-rose-300/90">{loadError}</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {activeTab === "events" ? (
            <motion.div
              key="tab-events"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              {events.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-16 text-center backdrop-blur-md">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                    <CalendarX2 className="h-7 w-7" />
                  </div>
                  <h2 className="mt-5 text-lg font-bold text-white">
                    No events yet
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                    Publish your first workshop, seminar, or club activity to
                    make it visible to EUI students.
                  </p>
                  <div className="mt-6">
                    <Link
                      href="/admin/new"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Create First Event</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {events.map((event) => {
                    const registered = registrationCounts[event.id] ?? 0;
                    const ended = endedSet.has(event.id);
                    const accentGradient = getMajorAccentGradient(
                      event.target_majors
                    );
                    const isExporting =
                      isPending && exportingEventId === event.id;

                    return (
                      <article
                        key={event.id}
                        className="overflow-hidden rounded-2xl border border-white/10 bg-[#070d1f]/85 shadow-lg shadow-black/30 backdrop-blur-md transition hover:border-cyan-400/30"
                      >
                        <div
                          className={`h-1 w-full bg-gradient-to-r ${accentGradient}`}
                        />
                        <div className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                          <div className="flex min-w-0 flex-1 items-start gap-4">
                            {event.image_url && (
                              <div className="hidden h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#040814] sm:block">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={event.image_url}
                                  alt={event.title}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            )}
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-slate-200">
                                  {event.category}
                                </span>
                                {ended ? (
                                  <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                                    Ended
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                                    Upcoming
                                  </span>
                                )}
                                <span className="text-xs text-slate-400">
                                  {registered} / {event.capacity} registered
                                </span>
                              </div>

                              <h2 className="truncate text-base font-bold text-white">
                                <Link
                                  href={`/events/${event.id}`}
                                  className="transition hover:text-cyan-300"
                                >
                                  {event.title}
                                </Link>
                              </h2>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                                  {formatEventDate(event.date_time)}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                                  {event.location}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                  <Building2 className="h-3.5 w-3.5 text-blue-400" />
                                  {event.organizer}
                                </span>
                              </div>

                              <div className="pt-1">
                                <MajorBadgeList majors={event.target_majors} />
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3 lg:border-t-0 lg:pt-0">
                            <Link
                              href={`/admin/check-in?eventId=${event.id}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400/60 hover:bg-cyan-500/25"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              <span>Check-In</span>
                            </Link>

                            <button
                              type="button"
                              onClick={() =>
                                setEventModal({ mode: "edit", event })
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5 text-cyan-400" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setEventModal({ mode: "duplicate", event })
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-blue-400/40 hover:bg-white/10 hover:text-white"
                            >
                              <Copy className="h-3.5 w-3.5 text-blue-400" />
                              <span>Duplicate</span>
                            </button>

                            <button
                              type="button"
                              disabled={isExporting}
                              onClick={() => handleExportCsv(event)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:border-emerald-400/50 hover:bg-emerald-500/20 disabled:opacity-50"
                            >
                              {isExporting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>Export CSV</span>
                            </button>

                            <Link
                              href={`/events/${event.id}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                            >
                              <span>View</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>

                            <DeleteEventButton
                              eventId={event.id}
                              eventTitle={event.title}
                            />
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="tab-users"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              {/* Search Bar & Role Filter Controls */}
              <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-3.5 shadow-lg shadow-black/25 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search users by name, email, or major..."
                    aria-label="Search users by name, email, or major"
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

                <div
                  role="group"
                  aria-label="Filter users by role"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-[#040814]/75 p-1"
                >
                  {ROLE_FILTER_OPTIONS.map((option) => {
                    const isActive = roleFilter === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setRoleFilter(option.id)}
                        aria-pressed={isActive}
                        className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? "text-white"
                            : "text-slate-400 hover:text-slate-100"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="userRoleFilter"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 shadow-sm shadow-blue-600/30"
                          />
                        )}
                        <span className="relative z-10">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {profiles.length > 0 && (
                <div className="flex items-center justify-between px-1 text-xs text-slate-400">
                  <span>
                    Showing{" "}
                    <span className="font-semibold text-white">
                      {filteredProfiles.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-white">
                      {profiles.length}
                    </span>{" "}
                    {profiles.length === 1 ? "user" : "users"}
                  </span>
                  {(searchQuery || roleFilter !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setRoleFilter("all");
                      }}
                      className="font-medium text-cyan-400 transition hover:text-cyan-300"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              )}

              {profiles.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-16 text-center backdrop-blur-md">
                  <p className="text-base font-semibold text-white">
                    No user profiles found
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Registered student and administrator accounts will appear
                    here.
                  </p>
                </div>
              ) : filteredProfiles.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-14 text-center backdrop-blur-md">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                    <SearchX className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">
                    No users match your search
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Try adjusting your search term or switching the role filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setRoleFilter("all");
                    }}
                    className="mt-5 inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                  >
                    Clear search &amp; filters
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredProfiles.map((userProfile) => {
                    const isSelf = userProfile.id === currentUserId;
                    const isUserAdmin = userProfile.role === "admin";
                    const isRowPending =
                      isPending && updatingUserId === userProfile.id;

                    return (
                      <div
                        key={userProfile.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#070d1f]/85 p-4 shadow-lg shadow-black/25 backdrop-blur-md transition hover:border-cyan-400/30 sm:flex-row sm:items-center sm:p-5"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <UserAvatar
                            name={userProfile.full_name}
                            email={userProfile.email}
                            avatarUrl={userProfile.avatar_url}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-bold text-white sm:text-base">
                                {userProfile.full_name?.trim() ||
                                  userProfile.email.split("@")[0]}
                              </p>
                              {isSelf && (
                                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                                  You
                                </span>
                              )}
                              {isUserAdmin ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-200">
                                  <ShieldCheck className="h-3 w-3 text-cyan-300" />
                                  <span>Admin</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                                  Student
                                </span>
                              )}
                              {userProfile.major && (
                                <MajorBadge major={userProfile.major} />
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-400">
                              {userProfile.email}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-end border-t border-white/10 pt-3 sm:border-t-0 sm:pt-0">
                          {isSelf ? (
                            <button
                              type="button"
                              disabled
                              title="You cannot demote your own admin account"
                              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-500"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span>Current Admin</span>
                            </button>
                          ) : isUserAdmin ? (
                            <motion.button
                              whileTap={{ scale: 0.97 }}
                              type="button"
                              disabled={isRowPending}
                              onClick={() =>
                                handleRoleChange(userProfile, "student")
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:border-amber-400/50 hover:bg-amber-500/20 disabled:opacity-50"
                            >
                              {isRowPending ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ShieldMinus className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isRowPending
                                  ? "Updating..."
                                  : "Demote to Student"}
                              </span>
                            </motion.button>
                          ) : (
                            <motion.button
                              whileTap={{ scale: 0.97 }}
                              type="button"
                              disabled={isRowPending}
                              onClick={() =>
                                handleRoleChange(userProfile, "admin")
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400/50 hover:bg-cyan-500/25 disabled:opacity-50"
                            >
                              {isRowPending ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ShieldPlus className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {isRowPending
                                  ? "Updating..."
                                  : "Promote to Admin"}
                              </span>
                            </motion.button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Edit / Duplicate Event Modal */}
      <EventFormModal
        modal={eventModal}
        onClose={() => setEventModal(null)}
        onSaved={(message) => {
          setToast({ type: "success", message });
          globalToast.success(message);
        }}
      />
    </div>
  );
}
