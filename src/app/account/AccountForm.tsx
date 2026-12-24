"use client";

import { motion } from "framer-motion";
import {
  Camera,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Mail,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { MajorBadge } from "@/components/MajorBadge";
import { UserAvatar } from "@/components/UserAvatar";
import { STUDENT_MAJOR_OPTIONS } from "@/lib/majors";
import type { UserProfile } from "@/lib/profiles";
import { isDeviceTrusted } from "@/lib/trusted-device";
import {
  updateAccountProfileAction,
  uploadAvatarAction,
  type AccountProfileActionState,
} from "./actions";

interface AccountFormProps {
  profile: UserProfile | null;
  userEmail: string;
}

export function AccountForm({ profile, userEmail }: AccountFormProps) {
  const initialState: AccountProfileActionState = {
    success: false,
    message: null,
    error: null,
    values: {
      full_name: profile?.full_name ?? "",
      major: profile?.major ?? "cs",
    },
  };

  const [state, formAction, isSaving] = useActionState(
    updateAccountProfileAction,
    initialState
  );

  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    profile?.avatar_url ?? null
  );
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);
  const [trustedOnThisBrowser, setTrustedOnThisBrowser] = useState<
    boolean | null
  >(null);
  const [isUploading, startUploadTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTrustedOnThisBrowser(isDeviceTrusted(userEmail));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [userEmail]);

  const isAdmin = profile?.role === "admin";

  function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setAvatarError(null);
    setAvatarSuccess(null);

    const formData = new FormData();
    formData.append("avatar", file);

    startUploadTransition(async () => {
      const result = await uploadAvatarAction(formData);
      if (result.error) {
        setAvatarError(result.error);
      } else if (result.avatarUrl) {
        setAvatarUrl(result.avatarUrl);
        setAvatarSuccess("Profile picture updated!");
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    });
  }

  const inputClass =
    "block w-full rounded-xl border border-white/10 bg-[#040814]/85 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25";

  return (
    <div className="space-y-8">
      {/* Avatar & Identity Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#070d1f]/85 p-6 shadow-2xl shadow-black/45 backdrop-blur-xl sm:p-8"
      >
        <div
          aria-hidden="true"
          className="eui-dot-matrix pointer-events-none absolute inset-0 opacity-25"
        />

        <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <div className="relative">
            <UserAvatar
              name={state.values.full_name || profile?.full_name}
              email={userEmail}
              avatarUrl={avatarUrl}
              size="xl"
            />
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              title="Change profile picture"
              className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-600/35 transition hover:brightness-110 disabled:opacity-60"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
            </motion.button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="text-xl font-bold text-white">
                {state.values.full_name || profile?.full_name || "EUI Student"}
              </h2>
              {isAdmin ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Admin</span>
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                  Student
                </span>
              )}
              {state.values.major && (
                <MajorBadge major={state.values.major} size="sm" />
              )}
              {trustedOnThisBrowser !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    trustedOnThisBrowser
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>
                    {trustedOnThisBrowser
                      ? "Trusted Device"
                      : "Unverified Device"}
                  </span>
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-slate-400">{userEmail}</p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Upload New Photo</span>
                  </>
                )}
              </motion.button>
              <span className="text-xs text-slate-500">
                JPG, PNG, WebP or GIF &bull; Max 5MB
              </span>
            </div>

            {avatarSuccess && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{avatarSuccess}</span>
              </p>
            )}
            {avatarError && (
              <p className="mt-3 text-xs font-medium text-rose-400">
                {avatarError}
              </p>
            )}
          </div>
        </div>
      </motion.section>

      {/* Profile Details Form */}
      <motion.form
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.06 }}
        action={formAction}
        noValidate
        className="space-y-6 rounded-3xl border border-white/10 bg-[#070d1f]/85 p-6 shadow-2xl shadow-black/45 backdrop-blur-xl sm:p-8"
      >
        <div>
          <h3 className="text-lg font-bold text-white">Profile Settings</h3>
          <p className="mt-1 text-sm text-slate-400">
            Keep your name and faculty up to date so your event feed stays
            personalized.
          </p>
        </div>

        {state.success && state.message && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{state.message}</span>
          </div>
        )}

        {state.error && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            {state.error}
          </div>
        )}

        <div>
          <label
            htmlFor="full_name"
            className="block text-sm font-medium text-slate-200"
          >
            Full Name
          </label>
          <div className="relative mt-1.5">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="full_name"
              name="full_name"
              type="text"
              required
              defaultValue={state.values.full_name}
              placeholder="Your full name"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-slate-200"
          >
            University Email
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="email"
              type="email"
              value={userEmail}
              readOnly
              disabled
              className="block w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#040814]/50 py-2.5 pl-10 pr-4 text-sm text-slate-400"
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Email address is managed by your EUI Campus Hub login credentials.
          </p>
        </div>

        <div>
          <label
            htmlFor="major"
            className="block text-sm font-medium text-slate-200"
          >
            Major / Faculty
          </label>
          <div className="relative mt-1.5">
            <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <select
              key={state.values.major}
              id="major"
              name="major"
              defaultValue={state.values.major}
              className={inputClass}
            >
              {STUDENT_MAJOR_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  className="bg-[#070d1f] text-slate-100"
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end border-t border-white/10 pt-5">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </motion.button>
        </div>
      </motion.form>
    </div>
  );
}
