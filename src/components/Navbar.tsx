import {
  CalendarDays,
  Compass,
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldCheck,
  Ticket,
  UserCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { signOutAction } from "@/app/auth/actions";
import type { UserProfile } from "@/lib/profiles";
import { MajorBadge } from "./MajorBadge";
import { MobileNavMenu } from "./MobileNavMenu";
import { UserAvatar } from "./UserAvatar";

interface NavbarProps {
  profile: UserProfile | null;
  userEmail?: string | null;
  activePath?:
    | "/"
    | "/my-events"
    | "/admin"
    | "/admin/new"
    | "/events"
    | "/account"
    | "/services";
}

export function Navbar({ profile, userEmail, activePath = "/" }: NavbarProps) {
  const isAdmin = profile?.role === "admin";
  const displayName =
    profile?.full_name?.trim() || userEmail?.split("@")[0] || "Student";
  const isEventsActive = activePath === "/" || activePath === "/events";
  const isMyEventsActive = activePath === "/my-events";
  const isServicesActive = activePath === "/services";
  const isAdminActive = activePath === "/admin" || activePath === "/admin/new";
  const isAccountActive = activePath === "/account";

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070d1f]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl flex-nowrap items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left Group: Brand + Primary Nav */}
        <div className="flex shrink-0 items-center gap-6">
          <Link
            href="/"
            className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-bold tracking-tight text-white transition"
          >
            <Image
              src="/eui-logo.png"
              alt="EUI"
              width={225}
              height={225}
              preload
              className="h-8 w-auto shrink-0 rounded-lg bg-white p-0.5 object-contain shadow-sm ring-1 ring-white/20 transition duration-200 group-hover:scale-105 sm:h-9"
            />
            <div className="flex flex-col leading-none">
              <span className="bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-sm font-bold text-transparent sm:text-base">
                Campus Hub
              </span>
              <span className="hidden text-[10px] font-medium tracking-wider text-slate-400 uppercase sm:block">
                Knowledge City
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden shrink-0 items-center gap-1 lg:flex"
          >
            <Link
              href="/"
              className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-sm font-medium transition ${
                isEventsActive
                  ? "text-white"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <CalendarDays className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>Events</span>
              {isEventsActive && (
                <span className="absolute inset-x-2 -bottom-[14px] h-0.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.7)]" />
              )}
            </Link>

            <Link
              href="/my-events"
              className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-sm font-medium transition ${
                isMyEventsActive
                  ? "text-white"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Ticket className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>My Tickets</span>
              {isMyEventsActive && (
                <span className="absolute inset-x-2 -bottom-[14px] h-0.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.7)]" />
              )}
            </Link>

            <Link
              href="/services"
              className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-sm font-medium transition ${
                isServicesActive
                  ? "text-white"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Compass className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>Services</span>
              {isServicesActive && (
                <span className="absolute inset-x-2 -bottom-[14px] h-0.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.7)]" />
              )}
            </Link>

            <Link
              href="/account"
              className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-sm font-medium transition ${
                isAccountActive
                  ? "text-white"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <UserCircle className="h-4 w-4 shrink-0 text-cyan-400" />
              <span>My Account</span>
              {isAccountActive && (
                <span className="absolute inset-x-2 -bottom-[14px] h-0.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.7)]" />
              )}
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-sm font-medium transition ${
                  isAdminActive
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0 text-blue-400" />
                <span>Admin</span>
                {isAdminActive && (
                  <span className="absolute inset-x-2 -bottom-[14px] h-0.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.7)]" />
                )}
              </Link>
            )}
          </nav>
        </div>

        {/* Right Group: Actions + User Pill + Sign Out + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          {isAdmin && (
            <Link
              href="/admin/new"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3.5 py-1.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 lg:inline-flex"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add Event</span>
            </Link>
          )}

          {profile || userEmail ? (
            <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
              <Link
                href="/account"
                title="Manage My Account"
                className="group flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-[#0b132b]/90 py-1 pl-1.5 pr-2.5 text-xs shadow-inner transition hover:border-cyan-400/40 hover:bg-[#101c3d]"
              >
                <UserAvatar
                  name={profile?.full_name}
                  email={userEmail}
                  avatarUrl={profile?.avatar_url}
                  size="xs"
                />
                <span className="max-w-[140px] truncate font-medium text-slate-100 transition group-hover:text-cyan-200">
                  {displayName}
                </span>
                {profile?.major && (
                  <span className="hidden xl:inline-flex">
                    <MajorBadge major={profile.major} />
                  </span>
                )}
                {isAdmin && (
                  <span className="hidden items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/15 px-2 py-0.5 text-[11px] font-semibold text-blue-200 xl:inline-flex">
                    <ShieldCheck className="h-3 w-3 shrink-0 text-cyan-300" />
                    <span>Admin</span>
                  </span>
                )}
              </Link>

              <form action={signOutAction} className="shrink-0">
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="hidden shrink-0 items-center gap-2 lg:flex">
              <Link
                href="/login"
                className="whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:text-white"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3.5 py-1.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110"
              >
                Sign Up
              </Link>
            </div>
          )}

          <MobileNavMenu
            profile={profile}
            userEmail={userEmail}
            activePath={activePath}
          />
        </div>
      </div>
    </header>
  );
}

export function NavbarSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070d1f]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl flex-nowrap items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <Image
            src="/eui-logo.png"
            alt="EUI"
            width={225}
            height={225}
            preload
            className="h-8 w-auto shrink-0 rounded-lg bg-white p-0.5 object-contain shadow-sm ring-1 ring-white/20 sm:h-9"
          />
          <span className="text-sm font-bold tracking-tight text-white sm:text-base">
            Campus Hub
          </span>
        </div>
        <div className="h-8 w-44 shrink-0 animate-pulse rounded-full bg-white/10" />
      </div>
    </header>
  );
}
