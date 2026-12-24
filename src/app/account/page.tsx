import { ArrowLeft, ArrowRight, Ticket, UserCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { getRegisteredEventsWithTicketsByEmail } from "@/lib/registrations";
import { AccountForm } from "./AccountForm";

export const metadata: Metadata = {
  title: "My Account — EUI Campus Hub",
  description:
    "Manage your EUI Campus Hub profile picture, display name, and faculty preferences.",
};

async function AccountContent() {
  const { supabase, user, profile } = await requireAuth();
  const userEmail = profile?.email ?? user.email ?? "";

  let ticketCount = 0;
  try {
    if (userEmail) {
      const tickets = await getRegisteredEventsWithTicketsByEmail(
        userEmail,
        supabase
      );
      ticketCount = tickets.length;
    }
  } catch {
    ticketCount = 0;
  }

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/account" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Events Feed</span>
          </Link>
        </div>

        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            <UserCircle className="h-3.5 w-3.5 text-cyan-400" />
            <span>Account &amp; Profile</span>
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            My Account
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Customize your profile photo, display name, and faculty preferences.
          </p>
        </div>

        <div className="space-y-6">
          {/* Compact Shortcut Card to My Tickets */}
          <Link
            href="/my-events"
            className="group flex items-center justify-between gap-4 rounded-2xl border border-cyan-400/25 bg-gradient-to-r from-[#070d1f] via-[#0b1736] to-[#06182c] p-5 shadow-xl shadow-black/35 transition hover:border-cyan-400/50"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white transition group-hover:text-cyan-200">
                  View My Tickets
                </p>
                <p className="text-xs text-slate-400">
                  {ticketCount === 0
                    ? "Access your registered events and QR check-in passes."
                    : `You have ${ticketCount} registered ${ticketCount === 1 ? "event" : "events"} and QR check-in ${ticketCount === 1 ? "pass" : "passes"}.`}
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-cyan-300">
              <span className="hidden sm:inline">Open</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>

          <AccountForm profile={profile} userEmail={userEmail} />
        </div>
      </main>

      <Footer />
    </div>
  );
}

function AccountFallback() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="eui-shimmer mb-8 h-16 w-64 rounded-2xl" />
        <div className="space-y-6">
          <div className="eui-shimmer h-24 rounded-2xl border border-white/10" />
          <div className="eui-shimmer h-44 rounded-3xl border border-white/10" />
          <div className="eui-shimmer h-80 rounded-3xl border border-white/10" />
        </div>
      </main>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountContent />
    </Suspense>
  );
}
