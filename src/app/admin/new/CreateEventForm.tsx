"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EVENT_CATEGORIES } from "@/lib/validation";
import {
  createEventAction,
  type CreateEventActionState,
} from "./actions";

const INITIAL_CREATE_EVENT_STATE: CreateEventActionState = {
  error: null,
  fieldErrors: {},
  values: {
    title: "",
    description: "",
    category: "Workshop",
    organizer: "",
    date_time: "",
    location: "",
    capacity: "",
  },
};

export function CreateEventForm() {
  const [state, formAction, isPending] = useActionState(
    createEventAction,
    INITIAL_CREATE_EVENT_STATE
  );

  const inputBaseClass =
    "mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition focus:outline-none focus:ring-2";

  function inputClass(hasError: boolean) {
    return hasError
      ? `${inputBaseClass} border-red-400 focus:border-red-500 focus:ring-red-200`
      : `${inputBaseClass} border-slate-300 focus:border-indigo-500 focus:ring-indigo-200`;
  }

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <p className="font-medium">Unable to create event</p>
          <p className="mt-0.5 text-red-700">{state.error}</p>
        </div>
      )}

      <div>
        <label
          htmlFor="title"
          className="block text-sm font-medium text-slate-800"
        >
          Event Title <span className="text-red-500">*</span>
        </label>
        <input
          id="title"
          name="title"
          type="text"
          defaultValue={state.values.title}
          placeholder="e.g., Intro to TypeScript Workshop"
          aria-invalid={Boolean(state.fieldErrors.title)}
          aria-describedby={state.fieldErrors.title ? "title-error" : undefined}
          className={inputClass(Boolean(state.fieldErrors.title))}
        />
        {state.fieldErrors.title && (
          <p id="title-error" className="mt-1.5 text-xs text-red-600">
            {state.fieldErrors.title}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-slate-800"
        >
          Description <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={state.values.description}
          placeholder="Share what students will learn, bring, or experience..."
          aria-invalid={Boolean(state.fieldErrors.description)}
          aria-describedby={
            state.fieldErrors.description ? "description-error" : undefined
          }
          className={inputClass(Boolean(state.fieldErrors.description))}
        />
        {state.fieldErrors.description && (
          <p id="description-error" className="mt-1.5 text-xs text-red-600">
            {state.fieldErrors.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="category"
            className="block text-sm font-medium text-slate-800"
          >
            Category <span className="text-red-500">*</span>
          </label>
          <select
            key={state.values.category}
            id="category"
            name="category"
            defaultValue={state.values.category}
            aria-invalid={Boolean(state.fieldErrors.category)}
            aria-describedby={
              state.fieldErrors.category ? "category-error" : undefined
            }
            className={inputClass(Boolean(state.fieldErrors.category))}
          >
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {state.fieldErrors.category && (
            <p id="category-error" className="mt-1.5 text-xs text-red-600">
              {state.fieldErrors.category}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="organizer"
            className="block text-sm font-medium text-slate-800"
          >
            Organizer <span className="text-red-500">*</span>
          </label>
          <input
            id="organizer"
            name="organizer"
            type="text"
            defaultValue={state.values.organizer}
            placeholder="e.g., Computer Science Society"
            aria-invalid={Boolean(state.fieldErrors.organizer)}
            aria-describedby={
              state.fieldErrors.organizer ? "organizer-error" : undefined
            }
            className={inputClass(Boolean(state.fieldErrors.organizer))}
          />
          {state.fieldErrors.organizer && (
            <p id="organizer-error" className="mt-1.5 text-xs text-red-600">
              {state.fieldErrors.organizer}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="date_time"
            className="block text-sm font-medium text-slate-800"
          >
            Date &amp; Time <span className="text-red-500">*</span>
          </label>
          <input
            id="date_time"
            name="date_time"
            type="datetime-local"
            defaultValue={state.values.date_time}
            aria-invalid={Boolean(state.fieldErrors.date_time)}
            aria-describedby={
              state.fieldErrors.date_time ? "date-time-error" : undefined
            }
            className={inputClass(Boolean(state.fieldErrors.date_time))}
          />
          {state.fieldErrors.date_time && (
            <p id="date-time-error" className="mt-1.5 text-xs text-red-600">
              {state.fieldErrors.date_time}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="capacity"
            className="block text-sm font-medium text-slate-800"
          >
            Capacity <span className="text-red-500">*</span>
          </label>
          <input
            id="capacity"
            name="capacity"
            type="number"
            min={1}
            step={1}
            defaultValue={state.values.capacity}
            placeholder="e.g., 40"
            aria-invalid={Boolean(state.fieldErrors.capacity)}
            aria-describedby={
              state.fieldErrors.capacity ? "capacity-error" : undefined
            }
            className={inputClass(Boolean(state.fieldErrors.capacity))}
          />
          {state.fieldErrors.capacity && (
            <p id="capacity-error" className="mt-1.5 text-xs text-red-600">
              {state.fieldErrors.capacity}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="location"
          className="block text-sm font-medium text-slate-800"
        >
          Location <span className="text-red-500">*</span>
        </label>
        <input
          id="location"
          name="location"
          type="text"
          defaultValue={state.values.location}
          placeholder="e.g., Engineering Hall, Room 204"
          aria-invalid={Boolean(state.fieldErrors.location)}
          aria-describedby={
            state.fieldErrors.location ? "location-error" : undefined
          }
          className={inputClass(Boolean(state.fieldErrors.location))}
        />
        {state.fieldErrors.location && (
          <p id="location-error" className="mt-1.5 text-xs text-red-600">
            {state.fieldErrors.location}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Creating Event..." : "Create Event"}
        </button>
      </div>
    </form>
  );
}
