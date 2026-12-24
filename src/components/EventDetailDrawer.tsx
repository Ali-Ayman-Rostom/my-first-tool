"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  Ticket,
  Users,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  cancelEventRegistrationAction,
  quickRegisterEventAction,
} from "@/app/events/quick-actions";
import { EventCoverBanner } from "@/components/EventCoverBanner";
import { MajorBadgeList } from "@/components/MajorBadge";
import { useToast } from "@/components/ToastProvider";
import { buildGoogleCalendarUrl, downloadEventIcs } from "@/lib/calendar";
import type { CampusEvent } from "@/lib/events";
import { calculateRemainingSeats } from "@/lib/registrations";

function formatDateParts(isoString: string): { date: string; time: string } {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return { date: isoString, time: "" };
  }

  return {
    date: new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(parsed),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed),
  };
}

interface EventDetailDrawerProps {
  event: CampusEvent | null;
  registeredCount: number;
  isRegistered: boolean;
  hasEnded: boolean;
  onClose: () => void;
  onRegistrationChange: (eventId: string, registered: boolean) => void;
}

export function EventDetailDrawer({
  event,
  registeredCount,
  isRegistered,
  hasEnded,
  onClose,
  onRegistrationChange,
}: EventDetailDrawerProps) {
  const router = useRouter();
  const toast = useToast();
  const [feedback, setFeedback] = useState<{
    eventId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeFeedback =
    feedback && event && feedback.eventId === event.id ? feedback : null;

  useEffect(() => {
    if (!event) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [event, onClose]);

  const remainingSeats = event
    ? calculateRemainingSeats(event.capacity, registeredCount)
    : 0;
  const isFull = remainingSeats <= 0;
  const fillPercent = event
    ? Math.min(100, Math.round((registeredCount / Math.max(1, event.capacity)) * 100))
    : 0;

  function handleRegister() {
    if (!event || isPending) return;
    const targetId = event.id;
    setFeedback(null);
    startTransition(async () => {
      const result = await quickRegisterEventAction(targetId);
      if (result.error) {
        toast.error(result.error);
        setFeedback({
          eventId: targetId,
          type: "error",
          message: result.error,
        });
      } else {
        onRegistrationChange(targetId, true);
        toast.success("Seat reserved! Your QR ticket is ready in My Tickets.");
        setFeedback({
          eventId: targetId,
          type: "success",
          message:
            "You're registered! View your QR check-in ticket in My Tickets.",
        });
        router.refresh();
      }
    });
  }

  function handleCancel() {
    if (!event || isPending) return;
    const targetId = event.id;
    setFeedback(null);
    startTransition(async () => {
      const result = await cancelEventRegistrationAction(targetId);
      if (result.error) {
        toast.error(result.error);
        setFeedback({
          eventId: targetId,
          type: "error",
          message: result.error,
        });
      } else {
        onRegistrationChange(targetId, false);
        toast.success("Registration cancelled.");
        setFeedback({
          eventId: targetId,
          type: "success",
          message: "Your registration has been cancelled.",
        });
        router.refresh();
      }
    });
  }

  return (
    <AnimatePresence>
      {event && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-event-title"
          className="fixed inset-0 z-50 flex justify-end"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#02050d]/75 backdrop-blur-sm"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-white/15 bg-[#070d1f]/95 shadow-2xl shadow-black/70 backdrop-blur-2xl"
          >
            {/* Cover Banner */}
            <EventCoverBanner
              title={event.title}
              category={event.category}
              targetMajors={event.target_majors}
              imageUrl={event.image_url}
              className="shrink-0"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center rounded-full border border-white/15 bg-[#040814]/75 px-3 py-1 text-xs font-semibold text-cyan-200 backdrop-blur-md">
                  {event.category}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close event details"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#040814]/75 text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-[#070d1f] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-end justify-between gap-2">
                <MajorBadgeList majors={event.target_majors} />
              </div>
            </EventCoverBanner>

            {/* Body */}
            <div className="flex flex-1 flex-col gap-6 p-6">
              <div>
                <h2
                  id="drawer-event-title"
                  className="text-2xl font-extrabold tracking-tight text-white"
                >
                  {event.title}
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                  {event.description}
                </p>
              </div>

              {/* Metadata Grid */}
              {(() => {
                const { date, time } = formatDateParts(event.date_time);
                return (
                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#040814]/65 p-3.5">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Date
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium text-slate-100">
                          {date}
                        </dd>
                      </div>
                    </div>

                    {time && (
                      <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#040814]/65 p-3.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                        <div>
                          <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Time
                          </dt>
                          <dd className="mt-0.5 text-sm font-medium text-slate-100">
                            {time}
                          </dd>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#040814]/65 p-3.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Room / Location
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium text-slate-100">
                          {event.location}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#040814]/65 p-3.5">
                      <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Speaker / Organizer
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium text-slate-100">
                          {event.organizer}
                        </dd>
                      </div>
                    </div>
                  </dl>
                );
              })()}

              {/* Animated Seat Capacity Bar */}
              <div className="rounded-2xl border border-white/10 bg-[#040814]/65 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                    <Users className="h-4 w-4 text-cyan-400" />
                    <span>Seat Availability</span>
                  </span>
                  <span
                    className={
                      hasEnded
                        ? "font-semibold text-slate-400"
                        : isFull
                          ? "font-semibold text-rose-300"
                          : "font-semibold text-emerald-300"
                    }
                  >
                    {hasEnded
                      ? "Event ended"
                      : isFull
                        ? "Event Full (0 left)"
                        : `${remainingSeats} of ${event.capacity} seats left`}
                  </span>
                </div>
                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${fillPercent}%` }}
                    transition={{ duration: 0.55, ease: "easeOut" }}
                    className={`h-full rounded-full ${
                      isFull
                        ? "bg-gradient-to-r from-rose-500 to-amber-500"
                        : fillPercent >= 75
                          ? "bg-gradient-to-r from-amber-500 to-orange-400"
                          : "bg-gradient-to-r from-blue-500 to-cyan-400"
                    }`}
                  />
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {registeredCount} registered out of {event.capacity} total
                  seats ({fillPercent}% filled)
                </p>
              </div>

              {/* Feedback Toast */}
              {activeFeedback && (
                <div
                  role={activeFeedback.type === "error" ? "alert" : "status"}
                  className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
                    activeFeedback.type === "success"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-200"
                  }`}
                >
                  {activeFeedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  )}
                  <span>{activeFeedback.message}</span>
                </div>
              )}

              {/* Primary Registration Actions */}
              <div className="space-y-3">
                {isRegistered ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span>You&apos;re registered for this event</span>
                      </span>
                      <Link
                        href="/my-events"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 transition hover:text-cyan-200"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        <span>View Ticket</span>
                      </Link>
                    </div>

                    {!hasEnded && (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        disabled={isPending}
                        onClick={handleCancel}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 transition hover:border-rose-400/50 hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Cancelling...</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" />
                            <span>Cancel Registration</span>
                          </>
                        )}
                      </motion.button>
                    )}
                  </div>
                ) : hasEnded ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-400"
                  >
                    Event Ended
                  </button>
                ) : isFull ? (
                  <button
                    type="button"
                    disabled
                    className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-300"
                  >
                    Event Full
                  </button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    disabled={isPending}
                    onClick={handleRegister}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 disabled:opacity-60"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Reserving your seat...</span>
                      </>
                    ) : (
                      <span>Register Now</span>
                    )}
                  </motion.button>
                )}

                {/* Add to Calendar Buttons */}
                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                  <a
                    href={buildGoogleCalendarUrl(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                  >
                    <CalendarPlus className="h-4 w-4 text-cyan-400" />
                    <span>Add to Google Calendar</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      downloadEventIcs(event);
                      toast.success("Calendar file (.ics) downloaded.");
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                  >
                    <Download className="h-4 w-4 text-blue-400" />
                    <span>Download .ics File</span>
                  </button>
                </div>

                <div className="pt-1 text-center">
                  <Link
                    href={`/events/${event.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-cyan-300"
                  >
                    <span>Open full event page</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
