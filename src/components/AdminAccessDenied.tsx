import { ArrowLeft, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import type { UserProfile } from "@/lib/profiles";

interface AdminAccessDeniedProps {
  profile: UserProfile | null;
  userEmail?: string | null;
}

export function AdminAccessDenied({
  profile,
  userEmail,
}: AdminAccessDeniedProps) {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={userEmail} activePath="/admin" />

      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <div className="w-full rounded-3xl border border-rose-500/25 bg-[#070d1f]/85 p-8 text-center shadow-2xl shadow-black/50 backdrop-blur-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-white">
            Access Denied
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            This area is restricted to EUI Campus Hub administrators. Your
            current account does not have admin permissions.
          </p>

          <div className="mt-7">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:brightness-110"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return to Events Feed</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
