import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "./SignUpForm";

export const metadata: Metadata = {
  title: "Create Account — EUI Campus Hub",
  description:
    "Join EUI Campus Hub to browse university events and workshops tailored to your faculty.",
};

export default function SignUpPage() {
  return (
    <div className="eui-ambient-bg relative flex min-h-screen flex-col justify-center overflow-hidden px-4 py-12 text-slate-50 sm:px-6">
      <div
        aria-hidden="true"
        className="eui-tech-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
      />

      <div className="relative mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-3 text-lg font-bold tracking-tight text-white"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 text-sm font-black tracking-wider text-white shadow-lg shadow-blue-600/35 ring-1 ring-white/20">
              EUI
            </span>
            <span className="bg-gradient-to-r from-white to-cyan-200 bg-clip-text text-transparent">
              EUI Campus Hub
            </span>
          </Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Egypt University of Informatics &bull; Knowledge City
          </p>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Create your student account
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Select your faculty to unlock events and workshops tailored to you.
          </p>
        </div>

        <SignUpForm />
      </div>
    </div>
  );
}
