import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign In — EUI Campus Hub",
  description:
    "Sign in to EUI Campus Hub to discover workshops, seminars, and campus events tailored to your faculty.",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

async function LoginFormSection({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  return <LoginForm nextPath={params.next} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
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
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to explore events and workshops curated for your faculty.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-72 animate-pulse rounded-2xl border border-white/10 bg-[#070d1f]/75" />
          }
        >
          <LoginFormSection searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
