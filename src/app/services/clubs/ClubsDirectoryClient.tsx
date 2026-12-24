"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  SearchX,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { ImageUploadDropzone } from "@/components/ImageUploadDropzone";
import { MajorBadge } from "@/components/MajorBadge";
import { useToast } from "@/components/ToastProvider";
import {
  CLUB_FACULTY_OPTIONS,
  facultyToMajorKey,
  type CampusClub,
} from "@/lib/clubs";
import { getMajorAccentGradient } from "@/lib/majors";
import {
  deleteClubAction,
  saveClubAction,
  uploadClubLogoAction,
} from "./actions";

export interface ClubWithStats extends CampusClub {
  upcomingCount: number;
}

interface ClubModalState {
  mode: "create" | "edit";
  club: CampusClub | null;
}

const FACULTY_FILTER_PILLS = [
  { id: "all", label: "All" },
  { id: "All Faculties", label: "All Faculties" },
  { id: "Engineering", label: "Engineering" },
  { id: "Computer Science", label: "CS" },
  { id: "Business Information Systems", label: "BIS" },
  { id: "Digital Arts", label: "Digital Arts" },
] as const;

function getClubInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && w.toLowerCase() !== "eui");
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const fallback = words[0] ?? name.trim();
  return fallback.slice(0, 2).toUpperCase() || "CL";
}

function ClubFormModalBody({
  modal,
  onClose,
  onSaved,
}: {
  modal: ClubModalState;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(modal.club?.name ?? "");
  const [faculty, setFaculty] = useState(
    modal.club?.faculty ?? "All Faculties"
  );
  const [description, setDescription] = useState(
    modal.club?.description ?? ""
  );
  const [contactLink, setContactLink] = useState(
    modal.club?.contact_link ?? ""
  );
  const [logoUrl, setLogoUrl] = useState<string | null>(
    modal.club?.logo_url ?? null
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await saveClubAction(
        modal.mode === "edit" && modal.club ? modal.club.id : null,
        {
          name,
          faculty,
          description,
          contact_link: contactLink,
          logo_url: logoUrl,
        }
      );

      if (!result.success) {
        setError(result.error);
        return;
      }

      onSaved(
        modal.mode === "edit"
          ? `Updated "${name.trim()}".`
          : `Added "${name.trim()}" to the Clubs Directory.`
      );
      onClose();
      router.refresh();
    });
  }

  const inputClass =
    "mt-1.5 block w-full rounded-xl border border-white/10 bg-[#040814]/85 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 overflow-y-auto p-6"
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      <ImageUploadDropzone
        label="Club Logo"
        value={logoUrl}
        onChange={setLogoUrl}
        onUpload={uploadClubLogoAction}
        variant="logo"
      />

      <div>
        <label className="block text-xs font-medium text-slate-300">
          Club Name <span className="text-rose-400">*</span>
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., GDG on Campus EUI"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300">
          Faculty <span className="text-rose-400">*</span>
        </label>
        <select
          value={faculty}
          onChange={(e) => setFaculty(e.target.value)}
          className={inputClass}
        >
          {CLUB_FACULTY_OPTIONS.map((opt) => (
            <option
              key={opt}
              value={opt}
              className="bg-[#070d1f] text-slate-100"
            >
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300">
          Description
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What does this club organize, build, or host for EUI students?"
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-300">
          Contact / Community Link{" "}
          <span className="text-slate-500">(optional Discord / Instagram)</span>
        </label>
        <input
          type="url"
          value={contactLink}
          onChange={(e) => setContactLink(e.target.value)}
          placeholder="https://discord.gg/... or https://instagram.com/..."
          className={inputClass}
        />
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
                {modal.mode === "edit" ? "Save Changes" : "Create Club"}
              </span>
            </>
          )}
        </motion.button>
      </div>
    </form>
  );
}

interface ClubsDirectoryClientProps {
  clubs: ClubWithStats[];
  isAdmin: boolean;
  loadError: string | null;
}

export function ClubsDirectoryClient({
  clubs,
  isAdmin,
  loadError,
}: ClubsDirectoryClientProps) {
  const router = useRouter();
  const globalToast = useToast();
  const [query, setQuery] = useState("");
  const [activeFaculty, setActiveFaculty] = useState<string>("all");
  const [modal, setModal] = useState<ClubModalState | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!modal) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setModal(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal]);

  const filteredClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clubs.filter((club) => {
      if (
        activeFaculty !== "all" &&
        club.faculty.trim().toLowerCase() !== activeFaculty.toLowerCase()
      ) {
        return false;
      }

      if (!q) return true;
      return (
        club.name.toLowerCase().includes(q) ||
        (club.description ?? "").toLowerCase().includes(q) ||
        club.faculty.toLowerCase().includes(q)
      );
    });
  }, [clubs, query, activeFaculty]);

  function handleConfirmDelete(club: ClubWithStats) {
    setDeletingId(club.id);
    startTransition(async () => {
      const result = await deleteClubAction(club.id);
      setDeletingId(null);
      setConfirmDeleteId(null);
      if (!result.success) {
        globalToast.error(result.error ?? "Failed to delete club.");
      } else {
        globalToast.success(`Deleted "${club.name}" from the directory.`);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header Action Bar for Admins + Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-3.5 shadow-lg shadow-black/25 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search EUI clubs by name, topic, or faculty..."
            aria-label="Search student clubs"
            className="block w-full rounded-xl border border-white/10 bg-[#040814]/80 py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="px-2 text-xs font-medium text-slate-400">
            {filteredClubs.length}{" "}
            {filteredClubs.length === 1 ? "club" : "clubs"}
          </span>
          {isAdmin && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setModal({ mode: "create", club: null })}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Add Club</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Faculty Filter Pills */}
      <div
        role="group"
        aria-label="Filter clubs by faculty"
        className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-1.5 backdrop-blur-md"
      >
        {FACULTY_FILTER_PILLS.map((pill) => {
          const isActive = activeFaculty === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setActiveFaculty(pill.id)}
              aria-pressed={isActive}
              className={`relative rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                isActive ? "text-white" : "text-slate-400 hover:text-slate-100"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="clubFacultyFilter"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 shadow-sm shadow-blue-600/30"
                />
              )}
              <span className="relative z-10">{pill.label}</span>
            </button>
          );
        })}
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200"
        >
          {loadError}
        </div>
      ) : filteredClubs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-16 text-center backdrop-blur-md">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
            <SearchX className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-bold text-white">
            {query || activeFaculty !== "all"
              ? "No clubs match your filter"
              : "No student clubs listed yet"}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {query || activeFaculty !== "all"
              ? "Try a different keyword or switch the faculty filter."
              : "Check back soon as EUI student chapters are added."}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {isAdmin && !query && activeFaculty === "all" && (
              <button
                type="button"
                onClick={() => setModal({ mode: "create", club: null })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25"
              >
                <Plus className="h-4 w-4" />
                <span>Add First Club</span>
              </button>
            )}
            {(query || activeFaculty !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveFaculty("all");
                }}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredClubs.map((club, index) => {
            const majorKey = facultyToMajorKey(club.faculty);
            const isConfirming = confirmDeleteId === club.id;
            const isDeleting = isPending && deletingId === club.id;
            const initials = getClubInitials(club.name);

            return (
              <motion.article
                key={club.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  delay: Math.min(index * 0.04, 0.25),
                }}
                whileHover={{ y: -4 }}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#070d1f]/85 shadow-xl shadow-black/35 backdrop-blur-md transition-colors hover:border-cyan-400/40"
              >
                <div
                  className={`h-1 w-full bg-gradient-to-r ${getMajorAccentGradient([majorKey])}`}
                />
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      {/* Club Logo or Initials Badge */}
                      {club.logo_url ? (
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-[#040814] shadow-md">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={club.logo_url}
                            alt={`${club.name} logo`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-[#0b1738] to-[#040814] text-sm font-black tracking-wider text-cyan-300 shadow-inner">
                          {initials}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <MajorBadge major={majorKey} />
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ mode: "edit", club })
                              }
                              title={`Edit ${club.name}`}
                              aria-label={`Edit ${club.name}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-cyan-300"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteId(
                                  isConfirming ? null : club.id
                                )
                              }
                              title={`Delete ${club.name}`}
                              aria-label={`Delete ${club.name}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 transition hover:border-rose-400/50 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Inline Delete Confirmation */}
                    <AnimatePresence>
                      {isAdmin && isConfirming && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 overflow-hidden"
                        >
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs">
                            <span className="text-rose-200">
                              Delete this club?
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isDeleting}
                                className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(club)}
                                disabled={isDeleting}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                              >
                                {isDeleting && (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                )}
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <h2 className="mt-4 text-lg font-bold text-white transition group-hover:text-cyan-300">
                      {club.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {club.description ||
                        "Active EUI student club hosting workshops, meetups, and campus initiatives."}
                    </p>
                  </div>

                  <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-slate-400">
                        <CalendarDays className="h-3.5 w-3.5 text-cyan-400" />
                        <span>Upcoming Events</span>
                      </span>
                      <span
                        className={
                          club.upcomingCount > 0
                            ? "rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-300"
                            : "rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-medium text-slate-400"
                        }
                      >
                        {club.upcomingCount} upcoming
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/?q=${encodeURIComponent(club.name)}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110"
                      >
                        <span>View Events</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      {club.contact_link && (
                        <a
                          href={club.contact_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Visit ${club.name} community link`}
                          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Admin Add / Edit Club Modal */}
      <AnimatePresence>
        {isAdmin && modal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="club-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModal(null)}
              className="fixed inset-0 bg-[#02050d]/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#070d1f] shadow-2xl shadow-black/70"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <h2
                  id="club-modal-title"
                  className="text-lg font-bold text-white"
                >
                  {modal.mode === "edit" ? "Edit Club" : "Add New Club"}
                </h2>
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  aria-label="Close modal"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ClubFormModalBody
                key={`${modal.mode}-${modal.club?.id ?? "new"}`}
                modal={modal}
                onClose={() => setModal(null)}
                onSaved={(message) => globalToast.success(message)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
