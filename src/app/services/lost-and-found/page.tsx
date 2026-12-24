import { ArrowLeft, PackageSearch } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import { requireAuth } from "@/lib/auth";
import {
  getLostAndFoundItems,
  type LostFoundItem,
} from "@/lib/lost-and-found";
import { LostAndFoundClient } from "./LostAndFoundClient";

export const metadata: Metadata = {
  title: "Lost & Found — EUI Campus Hub",
  description:
    "Report lost belongings or post found items across Egypt University of Informatics.",
};

async function LostAndFoundContent() {
  const { supabase, user, profile } = await requireAuth();
  const isAdmin = profile?.role === "admin";
  const defaultContact = profile?.email ?? user.email ?? "";

  let items: LostFoundItem[] = [];
  let loadError: string | null = null;

  try {
    items = await getLostAndFoundItems(supabase);
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Could not load Lost & Found items right now.";
  }

  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <Navbar profile={profile} userEmail={user.email} activePath="/services" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-cyan-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Student Services</span>
          </Link>
        </div>

        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
            <PackageSearch className="h-3.5 w-3.5 text-amber-400" />
            <span>Campus Board</span>
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            Lost &amp; Found
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Help reunite EUI students with misplaced laptops, IDs, chargers, and
            accessories across campus.
          </p>
        </div>

        <LostAndFoundClient
          items={items}
          currentUserId={user.id}
          defaultContact={defaultContact}
          isAdmin={isAdmin}
          loadError={loadError}
        />
      </main>

      <Footer />
    </div>
  );
}

export default function LostAndFoundPage() {
  return (
    <Suspense
      fallback={
        <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
          <NavbarSkeleton />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
            <div className="h-80 animate-pulse rounded-3xl border border-white/10 bg-[#070d1f]/75" />
          </main>
        </div>
      }
    >
      <LostAndFoundContent />
    </Suspense>
  );
}
