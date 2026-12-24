import { getMajorBadgeClass, getMajorShortLabel } from "@/lib/majors";

interface MajorBadgeProps {
  major: string;
  size?: "xs" | "sm";
}

export function MajorBadge({ major, size = "xs" }: MajorBadgeProps) {
  const sizeClass =
    size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-2 py-0.5 text-[11px]";

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium tracking-wide ${sizeClass} ${getMajorBadgeClass(major)}`}
    >
      {getMajorShortLabel(major)}
    </span>
  );
}

interface MajorBadgeListProps {
  majors: readonly string[] | null | undefined;
}

export function MajorBadgeList({ majors }: MajorBadgeListProps) {
  const items = majors && majors.length > 0 ? majors : ["all"];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((major) => (
        <MajorBadge key={major} major={major} />
      ))}
    </div>
  );
}
