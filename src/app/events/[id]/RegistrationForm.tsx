"use client";

import { useActionState } from "react";
import {
  registerForEventAction,
  type RegistrationActionState,
} from "./actions";

const INITIAL_REGISTRATION_STATE: RegistrationActionState = {
  success: false,
  message: null,
  error: null,
  fieldErrors: {},
  values: {
    student_name: "",
    student_email: "",
  },
  resetKey: 0,
};

interface RegistrationFormProps {
  eventId: string;
  remainingSeats: number;
  hasEnded: boolean;
}

export function RegistrationForm({
  eventId,
  remainingSeats,
  hasEnded,
}: RegistrationFormProps) {
  const [state, formAction, isPending] = useActionState(
    registerForEventAction,
    INITIAL_REGISTRATION_STATE
  );

  const isFull = remainingSeats <= 0;
  const isClosed = hasEnded || isFull;
  const showFullBanner = isFull && !hasEnded && !state.success;

  const inputBaseClass =
    "mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

  function inputClass(hasError: boolean) {
    return hasError
      ? `${inputBaseClass} border-red-400 focus:border-red-500 focus:ring-red-200`
      : `${inputBaseClass} border-slate-300 focus:border-indigo-500 focus:ring-indigo-200`;
  }

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Register for this Event
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Reserve your spot with your name and university email address.
        </p>
      </div>

      {state.success && state.message && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <p className="font-medium">Registration confirmed</p>
          <p className="mt-0.5 text-emerald-700">{state.message}</p>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <p className="font-medium">Unable to register</p>
          <p className="mt-0.5 text-red-700">{state.error}</p>
        </div>
      )}

      {hasEnded && (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-700"
        >
          <p className="font-medium text-slate-900">This event has ended</p>
          <p className="mt-0.5">
            Registration is closed because this event has already started or
            passed.
          </p>
        </div>
      )}

      {showFullBanner && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <p className="font-medium">This event is full</p>
          <p className="mt-0.5 text-amber-800">
            All seats have been claimed, so registration is currently closed.
          </p>
        </div>
      )}

      <input type="hidden" name="event_id" value={eventId} />

      <div>
        <label
          htmlFor="student_name"
          className="block text-sm font-medium text-slate-800"
        >
          Full Name <span className="text-red-500">*</span>
        </label>
        <input
          key={`name-${state.resetKey}`}
          id="student_name"
          name="student_name"
          type="text"
          defaultValue={state.values.student_name}
          disabled={isClosed || isPending}
          placeholder="e.g., Alex Rivera"
          aria-invalid={Boolean(state.fieldErrors.student_name)}
          aria-describedby={
            state.fieldErrors.student_name ? "student-name-error" : undefined
          }
          className={inputClass(Boolean(state.fieldErrors.student_name))}
        />
        {state.fieldErrors.student_name && (
          <p id="student-name-error" className="mt-1.5 text-xs text-red-600">
            {state.fieldErrors.student_name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="student_email"
          className="block text-sm font-medium text-slate-800"
        >
          University Email <span className="text-red-500">*</span>
        </label>
        <input
          key={`email-${state.resetKey}`}
          id="student_email"
          name="student_email"
          type="email"
          defaultValue={state.values.student_email}
          disabled={isClosed || isPending}
          placeholder="e.g., alex.rivera@university.edu"
          aria-invalid={Boolean(state.fieldErrors.student_email)}
          aria-describedby={
            state.fieldErrors.student_email ? "student-email-error" : undefined
          }
          className={inputClass(Boolean(state.fieldErrors.student_email))}
        />
        {state.fieldErrors.student_email && (
          <p id="student-email-error" className="mt-1.5 text-xs text-red-600">
            {state.fieldErrors.student_email}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isClosed || isPending}
        className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {hasEnded
          ? "Event Ended"
          : isFull
            ? "Event Full"
            : isPending
              ? "Registering..."
              : "Register Now"}
      </button>
    </form>
  );
}
