import { NavbarSkeleton } from "@/components/Navbar";

export default function HomeLoading() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {/* Hero Shimmer */}
        <div className="eui-shimmer mb-8 h-52 rounded-3xl border border-white/10" />

        {/* Split-View Skeleton */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <div className="eui-shimmer mb-5 h-14 rounded-2xl border border-white/10" />
            <div className="mb-6 flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="eui-shimmer h-10 w-24 rounded-xl border border-white/10"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {[1, 2, 3, 4].map((card) => (
                <div
                  key={card}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#070d1f]/80"
                >
                  <div className="eui-shimmer aspect-video w-full" />
                  <div className="space-y-3 p-5">
                    <div className="eui-shimmer h-5 w-3/4 rounded-lg" />
                    <div className="eui-shimmer h-4 w-full rounded-lg" />
                    <div className="eui-shimmer h-4 w-2/3 rounded-lg" />
                    <div className="eui-shimmer mt-4 h-9 w-full rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Available Events Sidebar Shimmer */}
          <aside className="hidden rounded-3xl border border-white/10 bg-[#070d1f]/80 p-5 lg:block">
            <div className="eui-shimmer h-5 w-40 rounded-lg" />
            <div className="mt-3 flex gap-2">
              <div className="eui-shimmer h-6 w-24 rounded-full" />
              <div className="eui-shimmer h-6 w-20 rounded-full" />
            </div>
            <div className="mt-5 space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="eui-shimmer h-20 rounded-2xl border border-white/5"
                />
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
