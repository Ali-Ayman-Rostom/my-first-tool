import { Ticket } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import { isEventEnded } from "@/lib/events";
import {
  getRegisteredEventsWithTicketsByEmail,
  type RegisteredEventTicket,
} from "@/lib/registrations";
import { MyEventsClient } from "./MyEventsClient";

export const metadata: Metadata = {
  title: "My Tickets — EUI Campus Hub",
  description:
    "View your registered EUI events, QR check-in passes, and calendar exports.",
};

async function MyEventsContent() {
  const { supabase, user, profile } = await requireAuth();
  const userEmail = profile?.email ?? user.email ?? "";
  const displayName =
    profile?.full_name?.trim() || userEmail.split("@")[0] || "EUI Student";

  let tickets: RegisteredEventTicket[] = [];
  try {
    if (userEmail) {
      tickets = await getRegisteredEventsWithTicketsByEmail(
        userEmail,
        supabase
      );
    }
  } catch {
    tickets = [];
  }

  const now = new Date();
  const endedEventIds = tickets
    .filter((t) => isEventEnded(t.event.date_time, now))
    .map((t) => t.event.id);

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar
        profile={profile}
        userEmail={user.email}
        activePath="/my-events"
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            <Ticket className="h-3.5 w-3.5 text-cyan-400" />
            <span>QR Check-In Passes</span>
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            My Tickets
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Access your registered EUI workshops, download calendar invites, and
            show your QR pass at check-in.
          </p>
        </div>

        <MyEventsClient
          initialTickets={tickets}
          endedEventIds={endedEventIds}
          studentId={user.id}
          studentName={displayName}
          studentEmail={userEmail}
        />
      </main>

      <Footer />
    </div>
  );
}

export default function MyEventsPage() {
  return (
    <Suspense
      fallback={
        <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
          <NavbarSkeleton />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
            <div className="eui-shimmer mb-8 h-16 w-64 rounded-2xl" />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="eui-shimmer h-96 rounded-2xl border border-white/10"
                />
              ))}
            </div>
          </main>
        </div>
      }
    >
      <MyEventsContent />
    </Suspense>
  );
}
