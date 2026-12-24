"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Ticket,
  UserCircle,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { signOutAction } from "@/app/auth/actions";
import type { UserProfile } from "@/lib/profiles";
import { MajorBadge } from "./MajorBadge";
import { UserAvatar } from "./UserAvatar";

interface MobileNavMenuProps {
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

export function MobileNavMenu({
  profile,
  userEmail,
  activePath = "/",
}: MobileNavMenuProps) {
  const [open, setOpen] = useState(false);

  const isAdmin = profile?.role === "admin";
  const displayName =
    profile?.full_name?.trim() || userEmail?.split("@")[0] || "Student";

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const navItems = [
    {
      href: "/",
      label: "Events",
      icon: CalendarDays,
      active: activePath === "/" || activePath === "/events",
    },
    {
      href: "/my-events",
      label: "My Tickets",
      icon: Ticket,
      active: activePath === "/my-events",
    },
    {
      href: "/services",
      label: "Services",
      icon: Compass,
      active: activePath === "/services",
    },
    {
      href: "/account",
      label: "My Account",
      icon: UserCircle,
      active: activePath === "/account",
    },
    ...(isAdmin
      ? [
          {
            href: "/admin",
            label: "Admin Dashboard",
            icon: LayoutDashboard,
            active: activePath === "/admin" || activePath === "/admin/new",
          },
        ]
      : []),
  ];

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 top-16 z-50 lg:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 top-16 bg-[#02050d]/75 backdrop-blur-sm"
            />

            {/* Slide-down Glassmorphic Drawer */}
            <motion.nav
              aria-label="Mobile navigation"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 mx-4 mt-3 overflow-hidden rounded-3xl border border-white/15 bg-[#070d1f]/95 p-4 shadow-2xl shadow-black/70 backdrop-blur-2xl"
            >
              {/* User Profile Card */}
              {(profile || userEmail) && (
                <Link
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="mb-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#040814]/80 p-3 transition hover:border-cyan-400/35"
                >
                  <UserAvatar
                    name={profile?.full_name}
                    email={userEmail}
                    avatarUrl={profile?.avatar_url}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">
                      {displayName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {profile?.major && <MajorBadge major={profile.major} />}
                      {isAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-200">
                          <ShieldCheck className="h-3 w-3 text-cyan-300" />
                          <span>Admin</span>
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              )}

              {/* Nav Links */}
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        item.active
                          ? "border border-cyan-400/30 bg-cyan-500/15 text-white"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 text-cyan-400" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Admin Add Event + Sign Out */}
              <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                {isAdmin && (
                  <Link
                    href="/admin/new"
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Event</span>
                  </Link>
                )}

                {profile || userEmail ? (
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </form>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="rounded-xl border border-white/10 bg-white/5 py-2 text-center text-sm font-medium text-slate-200"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setOpen(false)}
                      className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-2 text-center text-sm font-semibold text-white"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
