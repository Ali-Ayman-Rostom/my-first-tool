"use client";

import { Presentation, Trophy, Users, Wrench } from "lucide-react";
import { useState, type ReactNode } from "react";
import { getMajorAccentGradient } from "@/lib/majors";
import type { EventCategory } from "@/lib/validation";

function FallbackCategoryIcon({ category }: { category: EventCategory }) {
  const cls = "h-10 w-10 text-cyan-300/80";
  switch (category) {
    case "Workshop":
      return <Wrench className={cls} />;
    case "Seminar":
      return <Presentation className={cls} />;
    case "Club Activity":
      return <Users className={cls} />;
    case "Competition":
      return <Trophy className={cls} />;
  }
}

interface EventCoverBannerProps {
  title: string;
  category: EventCategory;
  targetMajors: readonly string[] | null | undefined;
  imageUrl?: string | null;
  children?: ReactNode;
  className?: string;
}

export function EventCoverBanner({
  title,
  category,
  targetMajors,
  imageUrl,
  children,
  className = "",
}: EventCoverBannerProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl && failedUrl !== imageUrl);
  const accentGradient = getMajorAccentGradient(targetMajors);

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden bg-[#060d20] ${className}`}
    >
      {/* Top 2px Faculty Accent Strip */}
      <div
        className={`absolute inset-x-0 top-0 z-20 h-1 bg-gradient-to-r ${accentGradient}`}
      />

      {showImage && imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={title}
            onError={() => setFailedUrl(imageUrl)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070d1f] via-[#070d1f]/35 to-[#040814]/40"
          />
        </>
      ) : (
        <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#07112b] via-[#0b1a3d] to-[#06182c]">
          <div
            aria-hidden="true"
            className="eui-dot-matrix pointer-events-none absolute inset-0 opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-cyan-500/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-blue-600/25 blur-2xl"
          />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-[#040814]/65 shadow-xl shadow-black/40 backdrop-blur-md">
            <FallbackCategoryIcon category={category} />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070d1f]/90 via-transparent to-transparent"
          />
        </div>
      )}

      {children && (
        <div className="absolute inset-0 z-10 flex flex-col justify-between p-4">
          {children}
        </div>
      )}
    </div>
  );
}
