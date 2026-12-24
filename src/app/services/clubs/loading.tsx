import { NavbarSkeleton } from "@/components/Navbar";

export default function ClubsLoading() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="eui-shimmer mb-6 h-5 w-44 rounded-lg" />
        <div className="eui-shimmer mb-8 h-16 w-80 rounded-2xl" />
        <div className="eui-shimmer mb-5 h-14 rounded-2xl border border-white/10" />
        <div className="mb-6 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="eui-shimmer h-9 w-24 rounded-xl border border-white/10"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((card) => (
            <div
              key={card}
              className="rounded-2xl border border-white/10 bg-[#070d1f]/80 p-6"
            >
              <div className="flex items-center justify-between">
                <div className="eui-shimmer h-10 w-10 rounded-xl" />
                <div className="eui-shimmer h-6 w-20 rounded-full" />
              </div>
              <div className="eui-shimmer mt-5 h-5 w-2/3 rounded-lg" />
              <div className="eui-shimmer mt-3 h-4 w-full rounded-lg" />
              <div className="eui-shimmer mt-2 h-4 w-4/5 rounded-lg" />
              <div className="eui-shimmer mt-6 h-9 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
