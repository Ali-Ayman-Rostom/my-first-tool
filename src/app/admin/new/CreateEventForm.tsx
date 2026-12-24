"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { CoverImageDropzone } from "@/components/CoverImageDropzone";
import { TARGET_MAJOR_OPTIONS, type TargetMajor } from "@/lib/majors";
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
    target_majors: ["all"],
    image_url: "",
  },
};

export function CreateEventForm() {
  const [state, formAction, isPending] = useActionState(
    createEventAction,
    INITIAL_CREATE_EVENT_STATE
  );

  const [selectedMajors, setSelectedMajors] = useState<string[]>(["all"]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  function toggleMajor(value: TargetMajor) {
    setSelectedMajors((prev) => {
      if (value === "all") {
        return prev.includes("all") ? [] : ["all"];
      }

      const withoutAll = prev.filter((m) => m !== "all");
      if (withoutAll.includes(value)) {
        return withoutAll.filter((m) => m !== value);
      }
      return [...withoutAll, value];
    });
  }

  const inputBaseClass =
    "mt-1.5 block w-full rounded-xl border bg-[#040814]/85 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:outline-none focus:ring-2";

  function inputClass(hasError: boolean) {
    return hasError
      ? `${inputBaseClass} border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/30`
      : `${inputBaseClass} border-white/10 focus:border-cyan-400/70 focus:ring-cyan-500/25`;
  }

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-6 rounded-3xl border border-white/10 bg-[#070d1f]/85 p-6 shadow-2xl shadow-black/45 backdrop-blur-xl sm:p-8"
    >
      {state.error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <p className="font-medium text-rose-100">Unable to create event</p>
          <p className="mt-0.5 text-rose-300/90">{state.error}</p>
        </div>
      )}

      <CoverImageDropzone value={imageUrl} onChange={setImageUrl} />

      <div>
        <label
          htmlFor="title"
          className="block text-sm font-medium text-slate-200"
        >
          Event Title <span className="text-rose-400">*</span>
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
          <p id="title-error" className="mt-1.5 text-xs text-rose-400">
            {state.fieldErrors.title}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-slate-200"
        >
          Description <span className="text-rose-400">*</span>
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
          <p id="description-error" className="mt-1.5 text-xs text-rose-400">
            {state.fieldErrors.description}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="block text-sm font-medium text-slate-200">
          Target Majors <span className="text-rose-400">*</span>
        </legend>
        <p className="mt-1 text-xs text-slate-400">
          Choose &ldquo;All Majors&rdquo; for campus-wide events, or select
          specific EUI faculties.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {TARGET_MAJOR_OPTIONS.map((option) => {
            const checked = selectedMajors.includes(option.value);
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                  checked
                    ? "border-cyan-400/50 bg-cyan-500/15 text-white shadow-sm shadow-cyan-500/10"
                    : "border-white/10 bg-[#040814]/70 text-slate-300 hover:border-white/20 hover:bg-white/5"
                }`}
              >
                <input
                  type="checkbox"
                  name="target_majors"
                  value={option.value}
                  checked={checked}
                  onChange={() => toggleMajor(option.value)}
                  className="h-4 w-4 rounded border-slate-700 bg-[#040814] text-cyan-500 focus:ring-cyan-500/40"
                />
                <span className="font-medium">{option.shortLabel}</span>
              </label>
            );
          })}
        </div>
        {state.fieldErrors.target_majors && (
          <p className="mt-1.5 text-xs text-rose-400">
            {state.fieldErrors.target_majors}
          </p>
        )}
      </fieldset>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="category"
            className="block text-sm font-medium text-slate-200"
          >
            Category <span className="text-rose-400">*</span>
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
              <option
                key={category}
                value={category}
                className="bg-[#070d1f] text-slate-100"
              >
                {category}
              </option>
            ))}
          </select>
          {state.fieldErrors.category && (
            <p id="category-error" className="mt-1.5 text-xs text-rose-400">
              {state.fieldErrors.category}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="organizer"
            className="block text-sm font-medium text-slate-200"
          >
            Organizer <span className="text-rose-400">*</span>
          </label>
          <input
            id="organizer"
            name="organizer"
            type="text"
            defaultValue={state.values.organizer}
            placeholder="e.g., EUI Computer Science Society"
            aria-invalid={Boolean(state.fieldErrors.organizer)}
            aria-describedby={
              state.fieldErrors.organizer ? "organizer-error" : undefined
            }
            className={inputClass(Boolean(state.fieldErrors.organizer))}
          />
          {state.fieldErrors.organizer && (
            <p id="organizer-error" className="mt-1.5 text-xs text-rose-400">
              {state.fieldErrors.organizer}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="date_time"
            className="block text-sm font-medium text-slate-200"
          >
            Date &amp; Time <span className="text-rose-400">*</span>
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
            <p id="date-time-error" className="mt-1.5 text-xs text-rose-400">
              {state.fieldErrors.date_time}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="capacity"
            className="block text-sm font-medium text-slate-200"
          >
            Capacity <span className="text-rose-400">*</span>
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
            <p id="capacity-error" className="mt-1.5 text-xs text-rose-400">
              {state.fieldErrors.capacity}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="location"
          className="block text-sm font-medium text-slate-200"
        >
          Location <span className="text-rose-400">*</span>
        </label>
        <input
          id="location"
          name="location"
          type="text"
          defaultValue={state.values.location}
          placeholder="e.g., EUI Knowledge City, Building A Auditorium"
          aria-invalid={Boolean(state.fieldErrors.location)}
          aria-describedby={
            state.fieldErrors.location ? "location-error" : undefined
          }
          className={inputClass(Boolean(state.fieldErrors.location))}
        />
        {state.fieldErrors.location && (
          <p id="location-error" className="mt-1.5 text-xs text-rose-400">
            {state.fieldErrors.location}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-end">
        <Link
          href="/admin"
          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          Cancel
        </Link>
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          <span>{isPending ? "Creating Event..." : "Create Event"}</span>
        </motion.button>
      </div>
    </form>
  );
}
