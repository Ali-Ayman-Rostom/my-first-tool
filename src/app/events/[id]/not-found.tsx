import Link from "next/link";

export default function EventNotFound() {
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

      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Event not found
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            The event you&apos;re looking for doesn&apos;t exist or may have
            been removed.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Browse Campus Events
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
