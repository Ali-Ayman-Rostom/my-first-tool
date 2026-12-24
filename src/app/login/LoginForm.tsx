"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import {
  resendLoginOtpAction,
  signInAction,
  verifyLoginOtpAction,
  type SignInActionState,
  type VerifyOtpActionState,
} from "@/app/auth/actions";
import { isDeviceTrusted, trustDevice } from "@/lib/trusted-device";

const INITIAL_SIGN_IN_STATE: SignInActionState = {
  needsOtp: false,
  error: null,
  fieldErrors: {},
  values: {
    email: "",
  },
};

const INITIAL_VERIFY_STATE: VerifyOtpActionState = {
  success: false,
  error: null,
};

const RESEND_COOLDOWN_SECONDS = 45;

interface LoginFormProps {
  nextPath?: string;
}

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();

  const [state, formAction, isPending] = useActionState(
    signInAction,
    INITIAL_SIGN_IN_STATE
  );

  const [verifyState, verifyAction, isVerifying] = useActionState(
    verifyLoginOtpAction,
    INITIAL_VERIFY_STATE
  );

  const [otpToken, setOtpToken] = useState("");
  const [rememberDevice, setRememberDevice] = useState(true);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isResending, startResendTransition] = useTransition();

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!verifyState.success) return;
    if (rememberDevice && state.values.email) {
      trustDevice(state.values.email);
    }
    const target =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : "/";
    router.push(target);
    router.refresh();
  }, [verifyState.success, rememberDevice, state.values.email, nextPath, router]);

  function handleSignInSubmit(formData: FormData) {
    const email = String(formData.get("email") ?? "");
    formData.set("device_trusted", isDeviceTrusted(email) ? "true" : "false");
    return formAction(formData);
  }

  function handleResend() {
    if (cooldownSeconds > 0 || isResending) return;
    setResendMessage(null);
    setResendError(null);
    startResendTransition(async () => {
      const result = await resendLoginOtpAction(state.values.email);
      if (result.error) {
        setResendError(result.error);
      } else {
        setResendMessage(result.message);
        setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
      }
    });
  }

  const inputBase =
    "block w-full rounded-xl border bg-[#040814]/85 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 transition focus:outline-none focus:ring-2";

  function inputClass(hasError: boolean) {
    return hasError
      ? `${inputBase} border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/30`
      : `${inputBase} border-white/10 focus:border-cyan-400/70 focus:ring-cyan-500/25`;
  }

  return (
    <AnimatePresence mode="wait">
      {state.needsOtp ? (
        <motion.form
          key="login-otp-step"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          action={verifyAction}
          noValidate
          className="space-y-5 rounded-3xl border border-white/10 bg-[#070d1f]/85 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8"
        >
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300 shadow-lg shadow-cyan-500/10">
              <MailCheck className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-white">
              Verify this device
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              We sent a verification code to{" "}
              <span className="font-semibold text-cyan-300">
                {state.values.email}
              </span>
            </p>
          </div>

          <input type="hidden" name="email" value={state.values.email} />

          {verifyState.error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              {verifyState.error}
            </div>
          )}

          {resendMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{resendMessage}</span>
            </div>
          )}

          {resendError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              {resendError}
            </div>
          )}

          <div>
            <label
              htmlFor="login-otp-token"
              className="block text-sm font-medium text-slate-200"
            >
              Verification code
            </label>
            <div className="relative mt-2">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="login-otp-token"
                name="token"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                required
                value={otpToken}
                onChange={(e) =>
                  setOtpToken(e.target.value.replace(/\D/g, "").slice(0, 8))
                }
                placeholder="00000000"
                className="block w-full rounded-xl border border-white/15 bg-[#040814]/90 py-3 pl-10 pr-4 text-center font-mono text-xl font-bold tracking-[0.35em] text-white placeholder:tracking-[0.25em] placeholder:text-slate-600 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-[#040814]/60 px-3.5 py-2.5 text-xs text-slate-300 transition hover:border-cyan-400/30">
            <input
              type="checkbox"
              checked={rememberDevice}
              onChange={(e) => setRememberDevice(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-[#040814] text-cyan-500 focus:ring-cyan-500/40"
            />
            <ShieldCheck className="h-4 w-4 shrink-0 text-cyan-400" />
            <span>Remember this device (skip code next time)</span>
          </label>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={isVerifying || otpToken.length < 6}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isVerifying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Verify &amp; Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </motion.button>

          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
            <span>Didn&apos;t receive the code?</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending || cooldownSeconds > 0}
              className="inline-flex items-center gap-1.5 font-semibold text-cyan-400 transition hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isResending ? "animate-spin" : ""}`}
              />
              <span>
                {isResending
                  ? "Sending..."
                  : cooldownSeconds > 0
                    ? `Resend in ${cooldownSeconds}s`
                    : "Resend code"}
              </span>
            </button>
          </div>
        </motion.form>
      ) : (
        <motion.form
          key="login-password-step"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          action={handleSignInSubmit}
          noValidate
          className="space-y-5 rounded-3xl border border-white/10 bg-[#070d1f]/80 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8"
        >
          {nextPath && <input type="hidden" name="next" value={nextPath} />}

          {state.error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              <p className="font-medium text-rose-100">Sign in failed</p>
              <p className="mt-0.5 text-rose-300/90">{state.error}</p>
            </div>
          )}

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
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={state.values.email}
                placeholder="you@eui.edu.eg"
                aria-invalid={Boolean(state.fieldErrors.email)}
                className={inputClass(Boolean(state.fieldErrors.email))}
              />
            </div>
            {state.fieldErrors.email && (
              <p className="mt-1.5 text-xs text-rose-400">
                {state.fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-200"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                aria-invalid={Boolean(state.fieldErrors.password)}
                className={inputClass(Boolean(state.fieldErrors.password))}
              />
            </div>
            {state.fieldErrors.password && (
              <p className="mt-1.5 text-xs text-rose-400">
                {state.fieldErrors.password}
              </p>
            )}
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isPending ? "Signing in..." : "Sign In"}</span>
            {!isPending && <ArrowRight className="h-4 w-4" />}
          </motion.button>

          <p className="pt-2 text-center text-sm text-slate-400">
            New to EUI Campus Hub?{" "}
            <Link
              href="/signup"
              className="font-semibold text-cyan-400 transition hover:text-cyan-300"
            >
              Create an account
            </Link>
          </p>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
