"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useToast } from "@/components/ToastProvider";
import { deleteEventAction } from "./actions";

interface DeleteEventButtonProps {
  eventId: string;
  eventTitle: string;
}

export function DeleteEventButton({
  eventId,
  eventTitle,
}: DeleteEventButtonProps) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirmDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteEventAction(eventId);
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
        setConfirming(false);
      } else {
        toast.success(`Deleted "${eventTitle}".`);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <AnimatePresence mode="wait" initial={false}>
        {confirming ? (
          <motion.div
            key="confirm"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col items-end gap-1.5"
          >
            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setConfirming(false)}
                disabled={isPending}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleConfirmDelete}
                disabled={isPending}
                aria-label={`Confirm delete ${eventTitle}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-rose-600/30 transition hover:bg-rose-500 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isPending ? "Deleting..." : "Confirm Delete"}</span>
              </motion.button>
            </div>
            <span className="text-[11px] text-rose-300/90">
              Removes event &amp; registrations permanently.
            </span>
          </motion.div>
        ) : (
          <motion.button
            key="trigger"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.16 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => {
              setError(null);
              setConfirming(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </motion.button>
        )}
      </AnimatePresence>
      {error && <p className="text-[11px] text-rose-400">{error}</p>}
    </div>
  );
}
