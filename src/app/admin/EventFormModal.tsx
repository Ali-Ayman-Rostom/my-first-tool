"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Copy, Loader2, Pencil, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CoverImageDropzone } from "@/components/CoverImageDropzone";
import type { CampusEvent } from "@/lib/events";
import { TARGET_MAJOR_OPTIONS, type TargetMajor } from "@/lib/majors";
import {
  EVENT_CATEGORIES,
  type EventValidationErrors,
} from "@/lib/validation";
import { saveAdminEventAction } from "./actions";

function toDatetimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

export interface EventModalState {
  mode: "edit" | "duplicate";
  event: CampusEvent;
}

interface EventFormModalProps {
  modal: EventModalState | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function EventModalBody({
  modal,
  onClose,
  onSaved,
}: {
  modal: EventModalState;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const router = useRouter();
  const { event, mode } = modal;

  const [title, setTitle] = useState(
    mode === "duplicate" ? `${event.title} (Copy)` : event.title
  );
  const [description, setDescription] = useState(event.description);
  const [category, setCategory] = useState<string>(event.category);
  const [organizer, setOrganizer] = useState(event.organizer);
  const [dateTime, setDateTime] = useState(
    toDatetimeLocalValue(event.date_time)
  );
  const [location, setLocation] = useState(event.location);
  const [capacity, setCapacity] = useState(String(event.capacity));
  const [selectedMajors, setSelectedMajors] = useState<string[]>(
    event.target_majors?.length ? [...event.target_majors] : ["all"]
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    event.image_url ?? null
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<EventValidationErrors>({});
  const [isPending, startTransition] = useTransition();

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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    setError(null);
    setFieldErrors({});

    const targetId = mode === "edit" ? event.id : null;

    startTransition(async () => {
      const result = await saveAdminEventAction(targetId, {
        title,
        description,
        category,
        organizer,
        date_time: dateTime,
        location,
        capacity,
        target_majors: selectedMajors,
        image_url: imageUrl,
      });

      if (!result.success) {
        setError(result.error);
        setFieldErrors(result.fieldErrors);
        return;
      }

      onSaved(
        mode === "edit"
          ? `"${title.trim()}" has been updated.`
          : `Created copy "${title.trim()}" successfully.`
      );
      onClose();
      router.refresh();
    });
  }

  const inputBase =
    "mt-1.5 block w-full rounded-xl border bg-[#040814]/85 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:outline-none focus:ring-2";
  const inputClass = (hasErr: boolean) =>
    hasErr
      ? `${inputBase} border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/30`
      : `${inputBase} border-white/10 focus:border-cyan-400/70 focus:ring-cyan-500/25`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 overflow-y-auto p-6"
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      <CoverImageDropzone value={imageUrl} onChange={setImageUrl} />

      <div>
        <label className="block text-sm font-medium text-slate-200">
          Event Title <span className="text-rose-400">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass(Boolean(fieldErrors.title))}
        />
        {fieldErrors.title && (
          <p className="mt-1 text-xs text-rose-400">{fieldErrors.title}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-200">
          Description <span className="text-rose-400">*</span>
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass(Boolean(fieldErrors.description))}
        />
        {fieldErrors.description && (
          <p className="mt-1 text-xs text-rose-400">
            {fieldErrors.description}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="block text-sm font-medium text-slate-200">
          Target Majors <span className="text-rose-400">*</span>
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TARGET_MAJOR_OPTIONS.map((option) => {
            const checked = selectedMajors.includes(option.value);
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                  checked
                    ? "border-cyan-400/50 bg-cyan-500/15 text-white"
                    : "border-white/10 bg-[#040814]/70 text-slate-300 hover:border-white/20"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleMajor(option.value)}
                  className="h-3.5 w-3.5 rounded border-slate-700 bg-[#040814] text-cyan-500"
                />
                <span className="font-medium">{option.shortLabel}</span>
              </label>
            );
          })}
        </div>
        {fieldErrors.target_majors && (
          <p className="mt-1 text-xs text-rose-400">
            {fieldErrors.target_majors}
          </p>
        )}
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-200">
            Category <span className="text-rose-400">*</span>
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputClass(Boolean(fieldErrors.category))}
          >
            {EVENT_CATEGORIES.map((cat) => (
              <option
                key={cat}
                value={cat}
                className="bg-[#070d1f] text-slate-100"
              >
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-200">
            Organizer <span className="text-rose-400">*</span>
          </label>
          <input
            type="text"
            value={organizer}
            onChange={(e) => setOrganizer(e.target.value)}
            className={inputClass(Boolean(fieldErrors.organizer))}
          />
          {fieldErrors.organizer && (
            <p className="mt-1 text-xs text-rose-400">
              {fieldErrors.organizer}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-200">
            Date &amp; Time <span className="text-rose-400">*</span>
          </label>
          <input
            type="datetime-local"
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
            className={inputClass(Boolean(fieldErrors.date_time))}
          />
          {fieldErrors.date_time && (
            <p className="mt-1 text-xs text-rose-400">
              {fieldErrors.date_time}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-200">
            Capacity <span className="text-rose-400">*</span>
          </label>
          <input
            type="number"
            min={1}
            step={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className={inputClass(Boolean(fieldErrors.capacity))}
          />
          {fieldErrors.capacity && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.capacity}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-200">
          Location <span className="text-rose-400">*</span>
        </label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className={inputClass(Boolean(fieldErrors.location))}
        />
        {fieldErrors.location && (
          <p className="mt-1 text-xs text-rose-400">{fieldErrors.location}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          Cancel
        </button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 disabled:opacity-60"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>
                {mode === "edit" ? "Save Changes" : "Create Duplicate"}
              </span>
            </>
          )}
        </motion.button>
      </div>
    </form>
  );
}

export function EventFormModal({
  modal,
  onClose,
  onSaved,
}: EventFormModalProps) {
  useEffect(() => {
    if (!modal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modal, onClose]);

  return (
    <AnimatePresence>
      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#02050d]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#070d1f] shadow-2xl shadow-black/70"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-2.5">
                {modal.mode === "edit" ? (
                  <Pencil className="h-4 w-4 text-cyan-400" />
                ) : (
                  <Copy className="h-4 w-4 text-blue-400" />
                )}
                <h2
                  id="event-modal-title"
                  className="text-lg font-bold text-white"
                >
                  {modal.mode === "edit" ? "Edit Event" : "Duplicate Event"}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <EventModalBody
              key={`${modal.mode}-${modal.event.id}`}
              modal={modal}
              onClose={onClose}
              onSaved={onSaved}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
