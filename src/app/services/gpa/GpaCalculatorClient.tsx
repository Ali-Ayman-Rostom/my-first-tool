"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  Calculator,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const GRADE_POINTS: Record<string, number> = {
  A: 4.0,
  "A-": 3.7,
  "B+": 3.3,
  B: 3.0,
  "B-": 2.7,
  "C+": 2.3,
  C: 2.0,
  "C-": 1.7,
  "D+": 1.3,
  D: 1.0,
  F: 0.0,
};

const GRADE_OPTIONS = Object.keys(GRADE_POINTS);
const STORAGE_KEY = "eui_gpa_calculator_draft_v1";

interface CourseRow {
  id: string;
  name: string;
  credits: string;
  grade: string;
}

interface SavedDraft {
  courses: CourseRow[];
  prevGpa: string;
  prevCredits: string;
}

const DEFAULT_COURSES: CourseRow[] = [
  { id: "c-1", name: "Data Structures & Algorithms", credits: "3", grade: "A" },
  { id: "c-2", name: "Linear Algebra", credits: "3", grade: "A-" },
  { id: "c-3", name: "Computer Architecture", credits: "3", grade: "B+" },
  { id: "c-4", name: "Technical Writing", credits: "2", grade: "A" },
];

function getStanding(gpa: number): { label: string; colorClass: string } {
  if (gpa >= 3.7) {
    return {
      label: "Highest Honors / Dean's List",
      colorClass: "border-cyan-400/35 bg-cyan-500/15 text-cyan-200",
    };
  }
  if (gpa >= 3.3) {
    return {
      label: "High Honors",
      colorClass: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
    };
  }
  if (gpa >= 2.0) {
    return {
      label: "Good Standing",
      colorClass: "border-blue-400/35 bg-blue-500/15 text-blue-200",
    };
  }
  return {
    label: "Academic Watch",
    colorClass: "border-amber-400/35 bg-amber-500/15 text-amber-200",
  };
}

export function GpaCalculatorClient() {
  const [courses, setCourses] = useState<CourseRow[]>(DEFAULT_COURSES);
  const [prevGpa, setPrevGpa] = useState("");
  const [prevCredits, setPrevCredits] = useState("");
  const [hydrated, setHydrated] = useState(false);

  // Restore draft from localStorage after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SavedDraft>;
          if (Array.isArray(parsed.courses) && parsed.courses.length > 0) {
            setCourses(parsed.courses);
          }
          if (typeof parsed.prevGpa === "string") {
            setPrevGpa(parsed.prevGpa);
          }
          if (typeof parsed.prevCredits === "string") {
            setPrevCredits(parsed.prevCredits);
          }
        }
      } catch {
        // Ignore malformed localStorage entries
      }
      setHydrated(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Persist draft whenever values change after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: SavedDraft = { courses, prevGpa, prevCredits };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [courses, prevGpa, prevCredits, hydrated]);

  const stats = useMemo(() => {
    let semesterCredits = 0;
    let semesterPoints = 0;

    for (const course of courses) {
      const cr = Number(course.credits);
      const pts = GRADE_POINTS[course.grade];
      if (Number.isFinite(cr) && cr > 0 && pts !== undefined) {
        semesterCredits += cr;
        semesterPoints += cr * pts;
      }
    }

    const semesterGpa =
      semesterCredits > 0 ? semesterPoints / semesterCredits : 0;

    const parsedPrevGpa = Number(prevGpa);
    const parsedPrevCredits = Number(prevCredits);
    const hasPrev =
      prevGpa.trim() !== "" &&
      prevCredits.trim() !== "" &&
      Number.isFinite(parsedPrevGpa) &&
      parsedPrevGpa >= 0 &&
      parsedPrevGpa <= 4 &&
      Number.isFinite(parsedPrevCredits) &&
      parsedPrevCredits > 0;

    const totalCredits =
      semesterCredits + (hasPrev ? parsedPrevCredits : 0);
    const cumulativeGpa =
      totalCredits > 0
        ? (semesterPoints +
            (hasPrev ? parsedPrevGpa * parsedPrevCredits : 0)) /
          totalCredits
        : 0;

    return {
      semesterCredits,
      semesterGpa,
      totalCredits,
      cumulativeGpa,
      hasPrev,
    };
  }, [courses, prevGpa, prevCredits]);

  function addCourse() {
    setCourses((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        credits: "3",
        grade: "A",
      },
    ]);
  }

  function updateCourse(
    id: string,
    field: keyof Omit<CourseRow, "id">,
    value: string
  ) {
    setCourses((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  }

  function removeCourse(id: string) {
    setCourses((prev) =>
      prev.length <= 1 ? prev : prev.filter((row) => row.id !== id)
    );
  }

  function handleReset() {
    setCourses(DEFAULT_COURSES);
    setPrevGpa("");
    setPrevCredits("");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  const displayGpa = stats.hasPrev ? stats.cumulativeGpa : stats.semesterGpa;
  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const progressRatio = Math.min(1, Math.max(0, displayGpa / 4.0));
  const strokeOffset = ringCircumference * (1 - progressRatio);
  const standing = getStanding(displayGpa);

  const inputClass =
    "block w-full rounded-xl border border-white/10 bg-[#040814]/85 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25";

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      {/* Left: Courses & Previous GPA Inputs */}
      <div className="space-y-6">
        {/* Current Semester Courses */}
        <section className="rounded-3xl border border-white/10 bg-[#070d1f]/85 p-5 shadow-2xl shadow-black/45 backdrop-blur-xl sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-white">
                <BookOpen className="h-5 w-5 text-cyan-400" />
                <span>Current Semester Courses</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Your entries are saved automatically in your browser.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={addCourse}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Course</span>
              </motion.button>
            </div>
          </div>

          <div className="hidden grid-cols-[minmax(0,1fr)_96px_110px_40px] gap-3 px-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
            <span>Course Name</span>
            <span>Credits</span>
            <span>Grade</span>
            <span className="sr-only">Remove</span>
          </div>

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {courses.map((course, idx) => (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                  transition={{ duration: 0.18 }}
                  className="grid grid-cols-1 gap-2.5 rounded-2xl border border-white/5 bg-[#040814]/55 p-3 sm:grid-cols-[minmax(0,1fr)_96px_110px_40px] sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
                >
                  <input
                    type="text"
                    value={course.name}
                    onChange={(e) =>
                      updateCourse(course.id, "name", e.target.value)
                    }
                    placeholder={`Course ${idx + 1} (e.g., Operating Systems)`}
                    aria-label={`Course ${idx + 1} name`}
                    className={inputClass}
                  />

                  <input
                    type="number"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={course.credits}
                    onChange={(e) =>
                      updateCourse(course.id, "credits", e.target.value)
                    }
                    placeholder="3"
                    aria-label={`Course ${idx + 1} credit hours`}
                    className={inputClass}
                  />

                  <select
                    value={course.grade}
                    onChange={(e) =>
                      updateCourse(course.id, "grade", e.target.value)
                    }
                    aria-label={`Course ${idx + 1} grade`}
                    className={inputClass}
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option
                        key={g}
                        value={g}
                        className="bg-[#070d1f] text-slate-100"
                      >
                        {g} ({GRADE_POINTS[g].toFixed(1)})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => removeCourse(course.id)}
                    disabled={courses.length <= 1}
                    aria-label={`Remove course ${idx + 1}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* Prior Academic Record (Optional) */}
        <section className="rounded-3xl border border-white/10 bg-[#070d1f]/85 p-5 shadow-2xl shadow-black/45 backdrop-blur-xl sm:p-7">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-white">
            <Calculator className="h-4 w-4 text-blue-400" />
            <span>Previous Cumulative Record</span>
            <span className="text-xs font-normal text-slate-500">
              (optional)
            </span>
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Enter your existing GPA and completed credit hours to project your
            new cumulative GPA.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prev-gpa"
                className="block text-xs font-medium text-slate-300"
              >
                Previous Cumulative GPA (0.00 – 4.00)
              </label>
              <input
                id="prev-gpa"
                type="number"
                min={0}
                max={4}
                step={0.01}
                value={prevGpa}
                onChange={(e) => setPrevGpa(e.target.value)}
                placeholder="e.g., 3.45"
                className={`mt-1.5 ${inputClass}`}
              />
            </div>

            <div>
              <label
                htmlFor="prev-credits"
                className="block text-xs font-medium text-slate-300"
              >
                Previous Total Credits
              </label>
              <input
                id="prev-credits"
                type="number"
                min={0}
                step={1}
                value={prevCredits}
                onChange={(e) => setPrevCredits(e.target.value)}
                placeholder="e.g., 60"
                className={`mt-1.5 ${inputClass}`}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Right: Sticky Live GPA Summary & Progress Ring */}
      <aside className="lg:sticky lg:top-24">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#070d1f]/90 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl">
          <div className="flex flex-col items-center text-center">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="10"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#gpaRingGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  animate={{ strokeDashoffset: strokeOffset }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />
                <defs>
                  <linearGradient
                    id="gpaRingGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop offset="0%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold tracking-tight text-white">
                  {displayGpa.toFixed(2)}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {stats.hasPrev ? "Cumulative" : "Semester"}
                </span>
              </div>
            </div>

            <span
              className={`mt-4 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${standing.colorClass}`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>{standing.label}</span>
            </span>
          </div>

          <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-[#040814]/65 px-3.5 py-2.5">
              <dt className="text-slate-400">Semester GPA</dt>
              <dd className="font-mono font-bold text-cyan-300">
                {stats.semesterGpa.toFixed(2)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-[#040814]/65 px-3.5 py-2.5">
              <dt className="text-slate-400">New Cumulative GPA</dt>
              <dd className="font-mono font-bold text-white">
                {stats.cumulativeGpa.toFixed(2)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-[#040814]/65 px-3.5 py-2.5">
              <dt className="text-slate-400">Semester Credits</dt>
              <dd className="font-semibold text-slate-200">
                {stats.semesterCredits}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-[#040814]/65 px-3.5 py-2.5">
              <dt className="text-slate-400">Total Credits</dt>
              <dd className="font-semibold text-emerald-300">
                {stats.totalCredits}
              </dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
