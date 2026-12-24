"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Mail, User } from "lucide-react";
import { useActionState } from "react";
import {
  registerForEventAction,
  type RegistrationActionState,
} from "./actions";

interface RegistrationFormProps {
  eventId: string;
  remainingSeats: number;
  hasEnded: boolean;
  defaultName?: string;
  defaultEmail?: string;
  alreadyRegistered?: boolean;
}

export function RegistrationForm({
  eventId,
  remainingSeats,
  hasEnded,
  defaultName = "",
  defaultEmail = "",
  alreadyRegistered = false,
}: RegistrationFormProps) {
  const initialState: RegistrationActionState = {
    success: false,
    message: null,
    error: null,
    fieldErrors: {},
    values: {
      student_name: defaultName,
      student_email: defaultEmail,
    },
    resetKey: 0,
  };

  const [state, formAction, isPending] = useActionState(
    registerForEventAction,
    initialState
  );

  const isFull = remainingSeats <= 0;
  const isRegistered = alreadyRegistered || state.success;
  const isClosed = hasEnded || isFull || isRegistered;
  const showFullBanner = isFull && !hasEnded && !isRegistered;

  const inputBaseClass =
    "block w-full rounded-xl border bg-[#040814]/85 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50";

  function inputClass(hasError: boolean) {
    return hasError
      ? `${inputBaseClass} border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/30`
      : `${inputBaseClass} border-white/10 focus:border-cyan-400/70 focus:ring-cyan-500/25`;
  }

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-5 rounded-3xl border border-white/10 bg-[#070d1f]/85 p-6 shadow-2xl shadow-black/45 backdrop-blur-xl sm:p-8"
    >
      <div>
        <h2 className="text-lg font-bold text-white">
          Register for this Event
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Reserve your seat using your EUI Campus Hub profile details.
        </p>
      </div>

      {isRegistered && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5 text-sm text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <p className="font-semibold text-emerald-100">
              Registration confirmed
            </p>
            <p className="mt-0.5 text-emerald-300/90">
              {state.message ?? "You are already registered for this event."}
            </p>
          </div>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <p className="font-medium text-rose-100">Unable to register</p>
          <p className="mt-0.5 text-rose-300/90">{state.error}</p>
        </div>
      )}

      {hasEnded && !isRegistered && (
        <div
          role="status"
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300"
        >
          <p className="font-medium text-white">This event has ended</p>
          <p className="mt-0.5 text-slate-400">
            Registration is closed because this event has already started or
            passed.
          </p>
        </div>
      )}

      {showFullBanner && (
        <div
          role="status"
          className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
        >
          <p className="font-medium text-amber-100">This event is full</p>
          <p className="mt-0.5 text-amber-300/90">
            All seats have been claimed, so registration is currently closed.
          </p>
        </div>
      )}

      <input type="hidden" name="event_id" value={eventId} />

      <div>
        <label
          htmlFor="student_name"
          className="block text-sm font-medium text-slate-200"
        >
          Full Name <span className="text-rose-400">*</span>
        </label>
        <div className="relative mt-1.5">
          <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            key={`name-${state.resetKey}`}
            id="student_name"
            name="student_name"
            type="text"
            defaultValue={state.values.student_name}
            disabled={isClosed || isPending}
            placeholder="e.g., Ali Rostom"
            aria-invalid={Boolean(state.fieldErrors.student_name)}
            aria-describedby={
              state.fieldErrors.student_name ? "student-name-error" : undefined
            }
            className={inputClass(Boolean(state.fieldErrors.student_name))}
          />
        </div>
        {state.fieldErrors.student_name && (
          <p id="student-name-error" className="mt-1.5 text-xs text-rose-400">
            {state.fieldErrors.student_name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="student_email"
          className="block text-sm font-medium text-slate-200"
        >
          University Email <span className="text-rose-400">*</span>
        </label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            key={`email-${state.resetKey}`}
            id="student_email"
            name="student_email"
            type="email"
            defaultValue={state.values.student_email}
            disabled={isClosed || isPending}
            placeholder="e.g., student@eui.edu.eg"
            aria-invalid={Boolean(state.fieldErrors.student_email)}
            aria-describedby={
              state.fieldErrors.student_email
                ? "student-email-error"
                : undefined
            }
            className={inputClass(Boolean(state.fieldErrors.student_email))}
          />
        </div>
        {state.fieldErrors.student_email && (
          <p id="student-email-error" className="mt-1.5 text-xs text-rose-400">
            {state.fieldErrors.student_email}
          </p>
        )}
      </div>

      <motion.button
        whileTap={isClosed ? undefined : { scale: 0.97 }}
        type="submit"
        disabled={isClosed || isPending}
        className={
          isRegistered
            ? "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-5 py-2.5 text-sm font-semibold text-emerald-300"
            : "inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:shadow-cyan-500/35 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        }
      >
        {isRegistered ? (
          <>
            <CheckCircle2 className="h-4 w-4" />
            <span>Registered</span>
          </>
        ) : hasEnded ? (
          "Event Ended"
        ) : isFull ? (
          "Event Full"
        ) : isPending ? (
          "Registering..."
        ) : (
          "Register Now"
        )}
      </motion.button>
    </form>
  );
}
