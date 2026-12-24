export const STUDENT_MAJORS = [
  "engineering",
  "cs",
  "bis",
  "digital_arts",
] as const;

export type StudentMajor = (typeof STUDENT_MAJORS)[number];

export const TARGET_MAJORS = ["all", ...STUDENT_MAJORS] as const;

export type TargetMajor = (typeof TARGET_MAJORS)[number];

export interface MajorOption {
  value: TargetMajor;
  label: string;
  shortLabel: string;
}

export const STUDENT_MAJOR_OPTIONS: ReadonlyArray<{
  value: StudentMajor;
  label: string;
  shortLabel: string;
}> = [
  { value: "engineering", label: "Engineering", shortLabel: "Engineering" },
  { value: "cs", label: "Computer Science", shortLabel: "CS" },
  {
    value: "bis",
    label: "Business Information Systems",
    shortLabel: "BIS",
  },
  { value: "digital_arts", label: "Digital Arts", shortLabel: "Digital Arts" },
];

export const TARGET_MAJOR_OPTIONS: ReadonlyArray<MajorOption> = [
  { value: "all", label: "All Majors", shortLabel: "All Majors" },
  ...STUDENT_MAJOR_OPTIONS,
];

const MAJOR_LABELS: Record<TargetMajor, string> = {
  all: "All Majors",
  engineering: "Engineering",
  cs: "Computer Science",
  bis: "Business Information Systems",
  digital_arts: "Digital Arts",
};

const MAJOR_SHORT_LABELS: Record<TargetMajor, string> = {
  all: "All Majors",
  engineering: "Engineering",
  cs: "CS",
  bis: "BIS",
  digital_arts: "Digital Arts",
};

export const MAJOR_BADGE_STYLES: Record<TargetMajor, string> = {
  all: "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20",
  engineering: "bg-blue-500/10 text-blue-300 border border-blue-500/20",
  cs: "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20",
  bis: "bg-amber-500/10 text-amber-300 border border-amber-500/20",
  digital_arts: "bg-fuchsia-500/10 text-fuchsia-300 border border-fuchsia-500/20",
};

export const MAJOR_ACCENT_GRADIENTS: Record<TargetMajor, string> = {
  all: "from-blue-500 via-cyan-400 to-indigo-500",
  engineering: "from-blue-600 via-blue-400 to-cyan-400",
  cs: "from-emerald-500 via-teal-400 to-cyan-400",
  bis: "from-amber-500 via-yellow-400 to-orange-400",
  digital_arts: "from-fuchsia-500 via-violet-400 to-pink-400",
};

export function isStudentMajor(value: string): value is StudentMajor {
  return (STUDENT_MAJORS as readonly string[]).includes(value);
}

export function isTargetMajor(value: string): value is TargetMajor {
  return (TARGET_MAJORS as readonly string[]).includes(value);
}

export function getMajorLabel(major: string | null | undefined): string {
  if (!major) return "General";
  if (isTargetMajor(major)) {
    return MAJOR_LABELS[major];
  }
  return major;
}

export function getMajorShortLabel(major: string | null | undefined): string {
  if (!major) return "General";
  if (isTargetMajor(major)) {
    return MAJOR_SHORT_LABELS[major];
  }
  return major;
}

export function getMajorBadgeClass(major: string | null | undefined): string {
  if (major && isTargetMajor(major)) {
    return MAJOR_BADGE_STYLES[major];
  }
  return "bg-slate-500/10 text-slate-300 border border-slate-500/20";
}

export function getMajorAccentGradient(
  majors: readonly string[] | null | undefined
): string {
  if (!majors || majors.length === 0) {
    return MAJOR_ACCENT_GRADIENTS.all;
  }
  const primary = majors.includes("all") ? "all" : majors[0];
  if (primary && isTargetMajor(primary)) {
    return MAJOR_ACCENT_GRADIENTS[primary];
  }
  return MAJOR_ACCENT_GRADIENTS.all;
}

export function normalizeTargetMajors(
  majors: readonly string[] | null | undefined
): TargetMajor[] {
  if (!majors || majors.length === 0) {
    return [];
  }

  const unique: TargetMajor[] = [];
  for (const raw of majors) {
    const trimmed = raw.trim();
    if (isTargetMajor(trimmed) && !unique.includes(trimmed)) {
      unique.push(trimmed);
    }
  }

  if (unique.includes("all")) {
    return ["all"];
  }

  return unique;
}
