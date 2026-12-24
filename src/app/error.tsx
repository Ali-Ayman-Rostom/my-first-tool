"use client";

import { motion } from "framer-motion";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: GlobalErrorProps) {
  return (
    <div className="eui-ambient-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-16 text-slate-50 sm:px-6">
      <div
        aria-hidden="true"
        className="eui-tech-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="relative z-10 w-full max-w-lg rounded-3xl border border-rose-500/25 bg-[#070d1f]/90 p-8 text-center shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-10"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <p className="mt-5 font-mono text-xs font-bold uppercase tracking-widest text-rose-400">
          Something went wrong
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Unexpected error occurred
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">
          {error.message ||
            "We ran into a temporary issue loading this page. Try again or return to the EUI Campus Hub home page."}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Try again</span>
          </motion.button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
