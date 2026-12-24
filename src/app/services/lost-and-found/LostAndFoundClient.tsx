"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  PackageCheck,
  PackageSearch,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { ImageUploadDropzone } from "@/components/ImageUploadDropzone";
import { useToast } from "@/components/ToastProvider";
import type { LostFoundItem, LostFoundType } from "@/lib/lost-and-found";
import {
  deleteLostFoundItemAction,
  markItemReturnedAction,
  reportLostFoundItemAction,
  uploadLostFoundImageAction,
} from "./actions";

type FilterTab = "all" | "lost" | "found" | "returned";

const FILTER_TABS: ReadonlyArray<{ id: FilterTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "lost", label: "Lost" },
  { id: "found", label: "Found" },
  { id: "returned", label: "Returned" },
];

function formatPostedDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

interface LostAndFoundClientProps {
  items: LostFoundItem[];
  currentUserId: string;
  defaultContact: string;
  isAdmin: boolean;
  loadError: string | null;
}

export function LostAndFoundClient({
  items,
  currentUserId,
  defaultContact,
  isAdmin,
  loadError,
}: LostAndFoundClientProps) {
  const router = useRouter();
  const globalToast = useToast();
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<LostFoundItem | null>(null);

  // Form state
  const [type, setType] = useState<LostFoundType>("lost");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [contactInfo, setContactInfo] = useState(defaultContact);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!modalOpen && !lightboxItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalOpen(false);
        setLightboxItem(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, lightboxItem]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      if (activeFilter === "returned" && item.status !== "returned") {
        return false;
      }
      if (
        activeFilter === "lost" &&
        (item.type !== "lost" || item.status === "returned")
      ) {
        return false;
      }
      if (
        activeFilter === "found" &&
        (item.type !== "found" || item.status === "returned")
      ) {
        return false;
      }

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, activeFilter, searchQuery]);

  function openReportModal() {
    setFormError(null);
    setType("lost");
    setTitle("");
    setDescription("");
    setLocation("");
    setContactInfo(defaultContact);
    setImageUrl(null);
    setModalOpen(true);
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending) return;
    setFormError(null);

    startTransition(async () => {
      const result = await reportLostFoundItemAction({
        type,
        title,
        description,
        location,
        contact_info: contactInfo,
        image_url: imageUrl,
      });

      if (!result.success) {
        setFormError(result.error);
        if (result.error) globalToast.error(result.error);
        return;
      }

      setModalOpen(false);
      globalToast.success(`Posted "${title.trim()}" to the Lost & Found board.`);
      router.refresh();
    });
  }

  function handleMarkReturned(item: LostFoundItem) {
    setBusyItemId(item.id);
    startTransition(async () => {
      const result = await markItemReturnedAction(item.id);
      setBusyItemId(null);
      if (!result.success) {
        globalToast.error(result.error ?? "Failed to update item.");
      } else {
        globalToast.success(`"${item.title}" marked as returned.`);
        router.refresh();
      }
    });
  }

  function handleDelete(item: LostFoundItem) {
    setBusyItemId(item.id);
    startTransition(async () => {
      const result = await deleteLostFoundItemAction(item.id);
      setBusyItemId(null);
      if (!result.success) {
        globalToast.error(result.error ?? "Failed to delete item.");
      } else {
        globalToast.success(`Removed "${item.title}" from the board.`);
        router.refresh();
      }
    });
  }

  const inputClass =
    "mt-1.5 block w-full rounded-xl border border-white/10 bg-[#040814]/85 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25";

  return (
    <div className="space-y-6">
      {/* Top Controls: Search + Filter Pills + Report Button */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#070d1f]/80 p-3.5 shadow-lg shadow-black/25 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by item title or location (e.g., B02-218, AirPods)..."
            aria-label="Search lost and found items"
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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter items"
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#040814]/75 p-1"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  aria-pressed={isActive}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? "text-white"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="lostFoundFilter"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 shadow-sm shadow-blue-600/30"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={openReportModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Report Item</span>
          </motion.button>
        </div>
      </div>

      {/* Items List */}
      {loadError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200"
        >
          {loadError}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#070d1f]/65 px-6 py-16 text-center backdrop-blur-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-300">
            <PackageSearch className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-lg font-bold text-white">
            {searchQuery || activeFilter !== "all"
              ? "No items match your filter"
              : "No lost or found items posted yet"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Misplaced something on campus or found an item in a lecture hall?
            Post it here to reconnect it with its owner.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openReportModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span>Report Item</span>
            </button>
            {(searchQuery || activeFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("all");
                }}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredItems.map((item) => {
            const canManage = isAdmin || item.user_id === currentUserId;
            const isReturned = item.status === "returned";
            const isBusy = isPending && busyItemId === item.id;

            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#070d1f]/85 shadow-xl shadow-black/30 backdrop-blur-md transition hover:border-cyan-400/35"
              >
                {/* Photo Banner or Sleek Fallback */}
                {item.image_url ? (
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    aria-label={`View larger photo of ${item.title}`}
                    className="relative aspect-video w-full overflow-hidden bg-[#040814] text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070d1f] via-[#070d1f]/20 to-transparent"
                    />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#040814]/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md transition group-hover:border-cyan-400/50 group-hover:text-cyan-200">
                      <Maximize2 className="h-3 w-3" />
                      <span>Zoom</span>
                    </span>
                    <div className="absolute bottom-3 left-4 flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide backdrop-blur-md ${
                          item.type === "lost"
                            ? "border-rose-400/40 bg-[#040814]/80 text-rose-200"
                            : "border-cyan-400/40 bg-[#040814]/80 text-cyan-200"
                        }`}
                      >
                        {item.type}
                      </span>
                      {isReturned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-[#040814]/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-200 backdrop-blur-md">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Returned</span>
                        </span>
                      )}
                    </div>
                  </button>
                ) : (
                  <div
                    className={`relative flex aspect-video w-full items-center justify-center overflow-hidden ${
                      item.type === "lost"
                        ? "bg-gradient-to-br from-[#160b18] via-[#0b1126] to-[#070d1f]"
                        : "bg-gradient-to-br from-[#061a29] via-[#0a1530] to-[#070d1f]"
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="eui-dot-matrix pointer-events-none absolute inset-0 opacity-35"
                    />
                    <div
                      className={`relative flex h-14 w-14 items-center justify-center rounded-2xl border bg-[#040814]/70 shadow-lg ${
                        item.type === "lost"
                          ? "border-rose-500/30 text-rose-300"
                          : "border-cyan-500/30 text-cyan-300"
                      }`}
                    >
                      {item.type === "lost" ? (
                        <PackageSearch className="h-7 w-7" />
                      ) : (
                        <PackageCheck className="h-7 w-7" />
                      )}
                    </div>
                    <div className="absolute bottom-3 left-4 flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                          item.type === "lost"
                            ? "border-rose-500/30 bg-rose-500/15 text-rose-200"
                            : "border-cyan-500/30 bg-cyan-500/15 text-cyan-200"
                        }`}
                      >
                        {item.type}
                      </span>
                      {isReturned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Returned</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-white">
                        {item.title}
                      </h3>
                      <span className="inline-flex shrink-0 items-center gap-1 pt-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {formatPostedDate(item.created_at)}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                        {item.description}
                      </p>
                    )}

                    <dl className="mt-4 space-y-2 border-t border-white/10 pt-3.5 text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                        <span>Location: {item.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                        <span className="truncate">
                          Contact: {item.contact_info}
                        </span>
                      </div>
                    </dl>
                  </div>

                  {canManage && (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3.5">
                      {!isReturned && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkReturned(item)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          <span>Mark as Returned</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Report Item Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-item-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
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
                  id="report-item-title"
                  className="text-lg font-bold text-white"
                >
                  Report a Lost or Found Item
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                onSubmit={handleCreateSubmit}
                className="space-y-4 overflow-y-auto p-6"
              >
                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
                  >
                    {formError}
                  </div>
                )}

                <div>
                  <span className="block text-xs font-medium text-slate-300">
                    Report Type
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {(["lost", "found"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setType(option)}
                        className={`rounded-xl border py-2.5 text-sm font-semibold capitalize transition ${
                          type === option
                            ? option === "lost"
                              ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                              : "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                            : "border-white/10 bg-[#040814]/70 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        I {option} an item
                      </button>
                    ))}
                  </div>
                </div>

                <ImageUploadDropzone
                  label="Item Photo"
                  value={imageUrl}
                  onChange={setImageUrl}
                  onUpload={uploadLostFoundImageAction}
                  variant="banner"
                />

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Item Title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Silver USB-C Charger / EUI Student ID"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Location <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., B02-218, Food Court, Library 2nd Floor"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Contact Info <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    placeholder="Email or phone number"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Description{" "}
                    <span className="text-slate-500">(optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Color, distinguishing marks, or time seen..."
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/10"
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
                        <span>Posting...</span>
                      </>
                    ) : (
                      <span>Post Item</span>
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox Modal */}
      <AnimatePresence>
        {lightboxItem && lightboxItem.image_url && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Photo of ${lightboxItem.title}`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxItem(null)}
              className="fixed inset-0 bg-[#02050d]/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-[#070d1f] shadow-2xl shadow-black/80"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {lightboxItem.title}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {lightboxItem.location}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Close photo lightbox"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex max-h-[75vh] items-center justify-center bg-[#040814] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={lightboxItem.image_url}
                  alt={lightboxItem.title}
                  className="max-h-[72vh] w-auto rounded-2xl object-contain"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
