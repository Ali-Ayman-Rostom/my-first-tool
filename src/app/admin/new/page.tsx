import type { Metadata } from "next";
import Link from "next/link";
import { CreateEventForm } from "./CreateEventForm";

export const metadata: Metadata = {
  title: "Post New Event — CampusHub",
  description: "Create a new university workshop or student activity on CampusHub.",
};

export default function NewEventPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="text-lg font-bold tracking-tight text-indigo-600"
          >
            CampusHub
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            &larr; Back to Event Feed
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Post a New Event
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Publish a workshop, seminar, club activity, or competition to the
            CampusHub student event feed.
          </p>
        </div>

        <CreateEventForm />
      </main>
    </div>
  );
}
