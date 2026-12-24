"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Loader2,
  QrCode,
  Search,
  Undo2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useToast } from "@/components/ToastProvider";
import type { CampusEvent } from "@/lib/events";
import type { EventRegistration } from "@/lib/registrations";
import { toggleManualCheckInAction, verifyQrTicketAction } from "./actions";

type ScanBannerStatus = "checked_in" | "already_checked_in" | "invalid";

interface ScanBanner {
  status: ScanBannerStatus;
  message: string;
  timestamp: string;
}

interface CheckInScannerClientProps {
  events: CampusEvent[];
  selectedEvent: CampusEvent | null;
  initialRegistrations: EventRegistration[];
}

function formatTime(isoString: string | null | undefined): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function CheckInScannerClient({
  events,
  selectedEvent,
  initialRegistrations,
}: CheckInScannerClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [registrations, setRegistrations] =
    useState<EventRegistration[]>(initialRegistrations);
  const [searchQuery, setSearchQuery] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanBanner, setScanBanner] = useState<ScanBanner | null>(null);
  const [busyRegId, setBusyRegId] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isPending, startTransition] = useTransition();

  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const lastScanRef = useRef<{ text: string; time: number }>({
    text: "",
    time: 0,
  });

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        await instance.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        instance.clear();
      } catch {
        // Ignore clear errors
      }
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleDecodedQr = useCallback(
    async (decodedText: string) => {
      if (!selectedEvent) return;

      const now = Date.now();
      if (
        lastScanRef.current.text === decodedText &&
        now - lastScanRef.current.time < 3000
      ) {
        return;
      }
      lastScanRef.current = { text: decodedText, time: now };

      setIsVerifying(true);
      try {
        const result = await verifyQrTicketAction(
          selectedEvent.id,
          decodedText
        );

        setScanBanner({
          status: result.status,
          message: result.message,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
            second: "2-digit",
          }),
        });

        if (result.status === "checked_in" && result.registration) {
          const updated = result.registration;
          setRegistrations((prev) =>
            prev.map((row) => (row.id === updated.id ? updated : row))
          );
          toast.success(result.message);
        } else if (result.status === "already_checked_in") {
          toast.error(result.message);
        } else {
          toast.error(result.message);
        }
      } finally {
        setIsVerifying(false);
      }
    },
    [selectedEvent, toast]
  );

  async function startCamera() {
    if (!selectedEvent || cameraActive) return;
    setCameraError(null);

    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const html5QrCode = new Html5Qrcode("eui-qr-reader");
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          void handleDecodedQr(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );

      setCameraActive(true);
    } catch (err) {
      scannerRef.current = null;
      setCameraActive(false);
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to access camera. Check browser permissions or use manual check-in.";
      setCameraError(msg);
      toast.error("Camera unavailable — use manual search below.");
    }
  }

  function handleManualToggle(reg: EventRegistration) {
    const nextState = !reg.checked_in;
    setBusyRegId(reg.id);
    startTransition(async () => {
      const result = await toggleManualCheckInAction(reg.id, nextState);
      setBusyRegId(null);
      if (!result.success || !result.registration) {
        toast.error(result.error ?? "Failed to update check-in status.");
        return;
      }

      const updated = result.registration;
      setRegistrations((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );

      if (nextState) {
        toast.success(`Checked In! — ${updated.student_name}`);
      } else {
        toast.success(`Check-in reverted for ${updated.student_name}.`);
      }
    });
  }

  const checkedInCount = useMemo(
    () => registrations.filter((r) => Boolean(r.checked_in)).length,
    [registrations]
  );

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return registrations;
    return registrations.filter(
      (r) =>
        r.student_name.toLowerCase().includes(q) ||
        r.student_email.toLowerCase().includes(q)
    );
  }, [registrations, searchQuery]);

  const checkInPercent =
    registrations.length > 0
      ? Math.round((checkedInCount / registrations.length) * 100)
      : 0;

  if (!selectedEvent) {
    return (
      <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-16 text-center backdrop-blur-md">
        <p className="text-base font-bold text-white">No events available</p>
        <p className="mt-1 text-sm text-slate-400">
          Create an event first to start scanning student check-in tickets.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Event Switcher & Attendance Summary */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#070d1f]/85 p-4 shadow-lg shadow-black/25 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <label
            htmlFor="checkin-event-select"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
          >
            Active Check-In Event
          </label>
          <select
            id="checkin-event-select"
            value={selectedEvent.id}
            onChange={(e) => {
              void stopCamera();
              router.push(`/admin/check-in?eventId=${e.target.value}`);
            }}
            className="mt-1 block w-full max-w-md rounded-xl border border-white/10 bg-[#040814]/85 px-3.5 py-2 text-sm font-semibold text-white transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25"
          >
            {events.map((ev) => (
              <option
                key={ev.id}
                value={ev.id}
                className="bg-[#070d1f] text-slate-100"
              >
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs font-medium text-slate-400">Attendance</p>
            <p className="text-lg font-extrabold text-white">
              <span className="text-emerald-400">{checkedInCount}</span> /{" "}
              {registrations.length}{" "}
              <span className="text-xs font-semibold text-slate-400">
                ({checkInPercent}%)
              </span>
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <Users className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Split View: Camera Scanner (Left) + Manual Attendee List (Right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {/* Camera QR Scanner Card */}
        <section className="rounded-3xl border border-white/10 bg-[#070d1f]/85 p-6 shadow-2xl shadow-black/45 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-white">
                <QrCode className="h-5 w-5 text-cyan-400" />
                <span>Camera QR Scanner</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Point your camera at a student&apos;s EUI Check-In Pass QR code.
              </p>
            </div>

            {cameraActive ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => void stopCamera()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
              >
                <CameraOff className="h-4 w-4" />
                <span>Stop Camera</span>
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110"
              >
                <Camera className="h-4 w-4" />
                <span>Start Camera</span>
              </motion.button>
            )}
          </div>

          {/* Scan Result Banner (Green / Yellow / Red) */}
          <AnimatePresence mode="wait">
            {scanBanner && (
              <motion.div
                key={`${scanBanner.status}-${scanBanner.timestamp}`}
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                role="status"
                className={`mt-5 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm font-semibold ${
                  scanBanner.status === "checked_in"
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                    : scanBanner.status === "already_checked_in"
                      ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                      : "border-rose-400/40 bg-rose-500/15 text-rose-200"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {scanBanner.status === "checked_in" ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  ) : scanBanner.status === "already_checked_in" ? (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  )}
                  <div>
                    <p>{scanBanner.message}</p>
                    <p className="mt-0.5 text-[11px] font-normal opacity-80">
                      Scanned at {scanBanner.timestamp}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScanBanner(null)}
                  aria-label="Clear scan result"
                  className="rounded-lg p-1 opacity-70 hover:bg-white/10 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {cameraError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              {cameraError}
            </div>
          )}

          {/* Camera Viewfinder */}
          <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#040814]">
            <div
              id="eui-qr-reader"
              className={`w-full ${cameraActive ? "min-h-[280px]" : "h-0 overflow-hidden"}`}
            />
            {!cameraActive && (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                  <Camera className="h-7 w-7" />
                </div>
                <p className="mt-4 text-sm font-semibold text-white">
                  Camera is paused
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Click &ldquo;Start Camera&rdquo; above to scan QR tickets, or
                  check students in manually from the list.
                </p>
              </div>
            )}

            {isVerifying && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#040814]/70 backdrop-blur-xs">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-[#070d1f] px-4 py-2 text-xs font-semibold text-cyan-200">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying ticket...</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Manual Search & Toggle Attendee List */}
        <section className="rounded-3xl border border-white/10 bg-[#070d1f]/85 p-6 shadow-2xl shadow-black/45 backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-white">
                Registered Attendees
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Search by name or email to check students in manually.
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
              {filteredRegistrations.length} shown
            </span>
          </div>

          <div className="relative mt-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search attendee by name or email..."
              aria-label="Search registered attendees"
              className="block w-full rounded-xl border border-white/10 bg-[#040814]/85 py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {registrations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-[#040814]/50 px-4 py-10 text-center">
                <p className="text-sm font-semibold text-slate-300">
                  No students registered yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Registrations for this event will appear here automatically.
                </p>
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 bg-[#040814]/50 px-4 py-10 text-center">
                <p className="text-sm font-semibold text-slate-300">
                  No attendees match &ldquo;{searchQuery}&rdquo;
                </p>
              </div>
            ) : (
              filteredRegistrations.map((reg) => {
                const isCheckedIn = Boolean(reg.checked_in);
                const isRowBusy = isPending && busyRegId === reg.id;

                return (
                  <div
                    key={reg.id}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition sm:flex-row sm:items-center ${
                      isCheckedIn
                        ? "border-emerald-500/30 bg-emerald-500/[0.07]"
                        : "border-white/10 bg-[#040814]/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-white">
                          {reg.student_name}
                        </p>
                        {isCheckedIn && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Checked In</span>
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-400">
                        {reg.student_email}
                      </p>
                      {isCheckedIn && reg.checked_in_at && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-emerald-300/80">
                          <Clock className="h-3 w-3" />
                          <span>Checked in at {formatTime(reg.checked_in_at)}</span>
                        </p>
                      )}
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => handleManualToggle(reg)}
                      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                        isCheckedIn
                          ? "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                          : "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-sm shadow-blue-600/25 hover:brightness-110"
                      }`}
                    >
                      {isRowBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isCheckedIn ? (
                        <Undo2 className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>{isCheckedIn ? "Undo" : "Check In"}</span>
                    </motion.button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
