"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Calculator,
  Compass,
  PackageSearch,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";

const SERVICES = [
  {
    href: "/services/gpa",
    title: "GPA Calculator",
    badge: "Academic Tool",
    description:
      "Calculate your semester and cumulative 4.0 GPA with live credit totals and auto-saved draft courses.",
    icon: Calculator,
    accent: "from-blue-600 via-blue-500 to-cyan-400",
    badgeClass: "border-blue-500/25 bg-blue-500/10 text-blue-300",
    iconClass: "text-cyan-300",
  },
  {
    href: "/services/clubs",
    title: "Clubs Directory",
    badge: "Student Life",
    description:
      "Explore EUI student clubs and technical chapters with live upcoming event counts across faculties.",
    icon: Users,
    accent: "from-emerald-500 via-teal-400 to-cyan-400",
    badgeClass: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
    iconClass: "text-emerald-300",
  },
  {
    href: "/services/lost-and-found",
    title: "Lost & Found",
    badge: "Campus Board",
    description:
      "Report lost belongings or post found items around EUI Knowledge City buildings and lecture halls.",
    icon: PackageSearch,
    accent: "from-amber-500 via-orange-400 to-yellow-400",
    badgeClass: "border-amber-500/25 bg-amber-500/10 text-amber-300",
    iconClass: "text-amber-300",
  },
] as const;

const gridVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: "easeOut" as const },
  },
};

export function ServicesHubClient() {
  return (
    <div>
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="relative mb-10 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#070d1f] via-[#0a1533] to-[#06182c] p-6 shadow-2xl shadow-black/50 sm:p-10"
      >
        <div
          aria-hidden="true"
          className="eui-tech-grid pointer-events-none absolute inset-0 opacity-55 [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_80%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/20 blur-3xl"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span>EUI Student Services Hub</span>
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Everything you need on{" "}
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-teal-200 bg-clip-text text-transparent">
              campus, in one place
            </span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Quick academic utilities, student clubs, and the EUI Lost &amp;
            Found board designed for everyday campus life.
          </p>
        </div>
      </motion.section>

      {/* 3 Service Cards */}
      <motion.div
        variants={gridVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-6 md:grid-cols-3"
      >
        {SERVICES.map((service) => {
          const Icon = service.icon;
          return (
            <motion.div
              key={service.href}
              variants={cardVariants}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.2 }}
            >
              <Link
                href={service.href}
                className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#070d1f]/85 shadow-xl shadow-black/35 backdrop-blur-xl transition hover:border-cyan-400/40 hover:shadow-[0_14px_38px_-14px_rgba(6,182,212,0.3)]"
              >
                <div
                  className={`h-1.5 w-full bg-gradient-to-r ${service.accent}`}
                />
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#040814]/80 shadow-inner transition group-hover:scale-105 group-hover:border-cyan-400/30">
                        <Icon className={`h-6 w-6 ${service.iconClass}`} />
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${service.badgeClass}`}
                      >
                        {service.badge}
                      </span>
                    </div>

                    <h2 className="mt-5 text-xl font-bold text-white transition group-hover:text-cyan-300">
                      {service.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm font-semibold text-cyan-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Compass className="h-4 w-4 text-blue-400" />
                      <span>Open {service.title}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
