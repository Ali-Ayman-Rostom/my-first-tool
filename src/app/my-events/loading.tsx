import { NavbarSkeleton } from "@/components/Navbar";

export default function MyEventsLoading() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="eui-shimmer mb-8 h-16 w-64 rounded-2xl" />
        <div className="eui-shimmer mb-6 h-11 w-56 rounded-2xl border border-white/10" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((card) => (
            <div
              key={card}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#070d1f]/80"
            >
              <div className="eui-shimmer aspect-video w-full" />
              <div className="space-y-3 p-5">
                <div className="eui-shimmer h-5 w-3/4 rounded-lg" />
                <div className="eui-shimmer h-4 w-1/2 rounded-lg" />
                <div className="eui-shimmer mt-4 h-10 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
