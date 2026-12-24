"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Compass,
  Download,
  Loader2,
  MapPin,
  QrCode,
  Sparkles,
  Ticket,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { cancelEventRegistrationAction } from "@/app/events/quick-actions";
import { EventCoverBanner } from "@/components/EventCoverBanner";
import { MajorBadgeList } from "@/components/MajorBadge";
import { useToast } from "@/components/ToastProvider";
import { buildGoogleCalendarUrl, downloadEventIcs } from "@/lib/calendar";
import type { RegisteredEventTicket } from "@/lib/registrations";

type TicketsTab = "upcoming" | "past";

function formatEventDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

interface MyEventsClientProps {
  initialTickets: RegisteredEventTicket[];
  endedEventIds: string[];
  studentId: string;
  studentName: string;
  studentEmail: string;
}

export function MyEventsClient({
  initialTickets,
  endedEventIds,
  studentId,
  studentName,
  studentEmail,
}: MyEventsClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [tickets, setTickets] = useState<RegisteredEventTicket[]>(initialTickets);
  const [activeTab, setActiveTab] = useState<TicketsTab>("upcoming");
  const [activeTicket, setActiveTicket] =
    useState<RegisteredEventTicket | null>(null);
  const [cancellingEventId, setCancellingEventId] = useState<string | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const endedSet = useMemo(() => new Set(endedEventIds), [endedEventIds]);

  const upcomingTickets = useMemo(
    () => tickets.filter((t) => !endedSet.has(t.event.id)),
    [tickets, endedSet]
  );

  const pastTickets = useMemo(
    () => tickets.filter((t) => endedSet.has(t.event.id)),
    [tickets, endedSet]
  );

  const visibleTickets =
    activeTab === "upcoming" ? upcomingTickets : pastTickets;

  useEffect(() => {
    if (!activeTicket) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveTicket(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTicket]);

  function handleCancelRegistration(ticket: RegisteredEventTicket) {
    setCancellingEventId(ticket.event.id);
    startTransition(async () => {
      const result = await cancelEventRegistrationAction(ticket.event.id);
      setCancellingEventId(null);
      if (result.error) {
        toast.error(result.error);
        return;
      }

      setTickets((prev) =>
        prev.filter((item) => item.registration.id !== ticket.registration.id)
      );
      toast.success(`Cancelled registration for "${ticket.event.title}".`);
      router.refresh();
    });
  }

  const qrPayload = activeTicket
    ? JSON.stringify({
        registrationId: activeTicket.registration.id,
        eventId: activeTicket.event.id,
        studentId,
      })
    : "";

  return (
    <div className="space-y-6">
      {/* Upcoming / Past Tab Switcher */}
      {tickets.length > 0 && (
        <div
          role="tablist"
          aria-label="Filter registered events"
          className="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-1.5 backdrop-blur-md"
        >
          {(
            [
              {
                id: "upcoming" as const,
                label: "Upcoming",
                count: upcomingTickets.length,
              },
              {
                id: "past" as const,
                label: "Past",
                count: pastTickets.length,
              },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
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
                    layoutId="myTicketsTab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 shadow-md shadow-blue-600/30"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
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
      )}

      {/* Empty State or Cards */}
      {tickets.length === 0 ? (
        <div className="relative overflow-hidden rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-16 text-center backdrop-blur-md">
          <div
            aria-hidden="true"
            className="eui-dot-matrix pointer-events-none absolute inset-0 opacity-35"
          />
          <div className="relative">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300 shadow-lg shadow-cyan-500/10">
              <Ticket className="h-7 w-7" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-white">
              You haven&apos;t registered for any events yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Explore upcoming EUI workshops, seminars, and club activities to
              reserve your seat and unlock your QR check-in pass.
            </p>
            <div className="mt-7">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
              >
                <Compass className="h-4 w-4" />
                <span>Browse Events</span>
              </Link>
            </div>
          </div>
        </div>
      ) : visibleTickets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-14 text-center backdrop-blur-md">
          <p className="text-base font-bold text-white">
            {activeTab === "upcoming"
              ? "No upcoming registered events"
              : "No past registered events"}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {activeTab === "upcoming"
              ? "Browse the campus feed to register for upcoming workshops and activities."
              : "Events you attended will appear here after they conclude."}
          </p>
          {activeTab === "upcoming" && (
            <div className="mt-5">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25"
              >
                <Compass className="h-4 w-4" />
                <span>Browse Events</span>
              </Link>
            </div>
          )}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            {visibleTickets.map((ticket) => {
              const isPast = endedSet.has(ticket.event.id);
              const isCancelling =
                isPending && cancellingEventId === ticket.event.id;

              return (
                <article
                  key={ticket.registration.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#070d1f]/85 shadow-xl shadow-black/35 backdrop-blur-md transition hover:border-cyan-400/35"
                >
                  <EventCoverBanner
                    title={ticket.event.title}
                    category={ticket.event.category}
                    targetMajors={ticket.event.target_majors}
                    imageUrl={ticket.event.image_url}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center rounded-full border border-white/15 bg-[#040814]/80 px-2.5 py-0.5 text-xs font-semibold text-cyan-200 backdrop-blur-md">
                        {ticket.event.category}
                      </span>
                      {ticket.registration.checked_in ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-[#040814]/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 backdrop-blur-md">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Checked In</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/35 bg-[#040814]/80 px-2.5 py-0.5 text-xs font-semibold text-blue-200 backdrop-blur-md">
                          <Ticket className="h-3.5 w-3.5" />
                          <span>
                            #{ticket.registration.id.slice(0, 6).toUpperCase()}
                          </span>
                        </span>
                      )}
                    </div>
                    <MajorBadgeList majors={ticket.event.target_majors} />
                  </EventCoverBanner>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        {ticket.event.title}
                      </h2>

                      <dl className="mt-3.5 space-y-2 text-xs text-slate-300">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                          <span className="font-medium text-slate-100">
                            {formatEventDateTime(ticket.event.date_time)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                          <span>{ticket.event.location}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                          <span>{ticket.event.organizer}</span>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={() => setActiveTicket(ticket)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-110"
                      >
                        <QrCode className="h-4 w-4" />
                        <span>View Ticket</span>
                      </motion.button>

                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={buildGoogleCalendarUrl(ticket.event)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                        >
                          <CalendarPlus className="h-3.5 w-3.5 text-cyan-400" />
                          <span>Google Cal</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            downloadEventIcs(ticket.event);
                            toast.success("Calendar file (.ics) downloaded.");
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5 text-blue-400" />
                          <span>Download .ics</span>
                        </button>
                      </div>

                      {!isPast && (
                        <button
                          type="button"
                          disabled={isCancelling}
                          onClick={() => handleCancelRegistration(ticket)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:border-rose-400/50 hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          {isCancelling ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Cancelling...</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Cancel Registration</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}

      {/* QR Code Check-In Ticket Modal */}
      <AnimatePresence>
        {activeTicket && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="my-ticket-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveTicket(null)}
              className="fixed inset-0 bg-[#02050d]/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#070d1f] shadow-2xl shadow-black/70"
            >
              <div className="relative border-b border-white/10 bg-gradient-to-r from-blue-600/25 via-cyan-500/15 to-transparent p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>EUI Check-In Pass</span>
                    </span>
                    <h3
                      id="my-ticket-modal-title"
                      className="mt-1 text-lg font-extrabold text-white"
                    >
                      {activeTicket.event.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTicket(null)}
                    aria-label="Close ticket modal"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center p-6">
                <div className="rounded-2xl bg-white p-4 shadow-xl shadow-cyan-500/10 ring-4 ring-cyan-400/20">
                  <QRCodeSVG
                    value={qrPayload}
                    size={188}
                    level="M"
                    bgColor="#ffffff"
                    fgColor="#040814"
                  />
                </div>
                <p className="mt-3 font-mono text-xs tracking-wider text-cyan-300">
                  TICKET #
                  {activeTicket.registration.id.slice(0, 8).toUpperCase()}
                </p>
                <p className="mt-1 text-center text-xs text-slate-400">
                  Present this QR code at the room entrance for instant check-in.
                </p>

                <dl className="mt-5 w-full space-y-2.5 rounded-2xl border border-white/10 bg-[#040814]/75 p-4 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Attendee</dt>
                    <dd className="truncate font-semibold text-slate-100">
                      {studentName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="truncate text-slate-300">{studentEmail}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                    <dt className="inline-flex items-center gap-1.5 text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                      <span>When</span>
                    </dt>
                    <dd className="text-right font-medium text-slate-100">
                      {formatEventDateTime(activeTicket.event.date_time)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-1.5 text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Room</span>
                    </dt>
                    <dd className="text-right font-semibold text-cyan-200">
                      {activeTicket.event.location}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-1.5 text-slate-500">
                      <Building2 className="h-3.5 w-3.5 text-blue-400" />
                      <span>Organizer</span>
                    </dt>
                    <dd className="text-right text-slate-300">
                      {activeTicket.event.organizer}
                    </dd>
                  </div>
                </dl>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
