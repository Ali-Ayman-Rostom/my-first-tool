import { NavbarSkeleton } from "@/components/Navbar";

export default function LostAndFoundLoading() {
  return (
    <div className="eui-ambient-bg flex min-h-screen flex-col text-slate-50">
      <NavbarSkeleton />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="eui-shimmer mb-6 h-5 w-44 rounded-lg" />
        <div className="eui-shimmer mb-8 h-16 w-72 rounded-2xl" />
        <div className="eui-shimmer mb-6 h-16 rounded-2xl border border-white/10" />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((card) => (
            <div
              key={card}
              className="rounded-2xl border border-white/10 bg-[#070d1f]/80 p-5"
            >
              <div className="flex items-center justify-between">
                <div className="eui-shimmer h-6 w-20 rounded-full" />
                <div className="eui-shimmer h-4 w-24 rounded-lg" />
              </div>
              <div className="eui-shimmer mt-4 h-5 w-3/4 rounded-lg" />
              <div className="eui-shimmer mt-2 h-4 w-full rounded-lg" />
              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                <div className="eui-shimmer h-4 w-1/2 rounded-lg" />
                <div className="eui-shimmer h-4 w-2/3 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
