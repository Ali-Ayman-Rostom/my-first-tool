"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isStudentMajor, type StudentMajor } from "@/lib/majors";
import { ensureStudentProfile } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";
import {
  validateSignInInput,
  validateSignUpInput,
  type SignInValidationErrors,
  type SignUpValidationErrors,
} from "@/lib/validation";

export interface SignInActionState {
  needsOtp: boolean;
  error: string | null;
  fieldErrors: SignInValidationErrors;
  values: {
    email: string;
  };
}

export interface SignUpActionState {
  needsOtp: boolean;
  error: string | null;
  info: string | null;
  fieldErrors: SignUpValidationErrors;
  values: {
    full_name: string;
    email: string;
    major: string;
  };
}

export interface VerifyOtpActionState {
  success: boolean;
  error: string | null;
}

export interface ResendOtpResult {
  success: boolean;
  message: string | null;
  error: string | null;
}

const OTP_CODE_PATTERN = /^\d{6,8}$/;

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function sanitizeNextPath(rawNext: string): string {
  const trimmed = rawNext.trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  if (trimmed.startsWith("/login") || trimmed.startsWith("/signup")) {
    return "/";
  }
  return trimmed;
}

export async function signInAction(
  _prevState: SignInActionState,
  formData: FormData
): Promise<SignInActionState> {
  const email = readField(formData, "email");
  const password = readField(formData, "password");
  const nextPath = sanitizeNextPath(readField(formData, "next"));
  const isDeviceTrusted = readField(formData, "device_trusted") === "true";

  const validation = validateSignInInput({ email, password });
  if (!validation.success) {
    return {
      needsOtp: false,
      error: "Please check your email and password.",
      fieldErrors: validation.errors,
      values: { email },
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: validation.data.email,
    password: validation.data.password,
  });

  if (error) {
    return {
      needsOtp: false,
      error: error.message || "Invalid email or password.",
      fieldErrors: {},
      values: { email },
    };
  }

  // Trusted device: skip email OTP and go straight into the app
  if (isDeviceTrusted) {
    revalidatePath("/", "layout");
    redirect(nextPath);
  }

  // Untrusted device: sign out the unverified session and send an 8-digit OTP
  await supabase.auth.signOut();

  const { error: otpError } = await supabase.auth.signInWithOtp({
    email: validation.data.email,
    options: {
      shouldCreateUser: false,
    },
  });

  if (otpError) {
    return {
      needsOtp: false,
      error:
        otpError.message ||
        "Could not send verification code. Please try again.",
      fieldErrors: {},
      values: { email: validation.data.email },
    };
  }

  return {
    needsOtp: true,
    error: null,
    fieldErrors: {},
    values: { email: validation.data.email },
  };
}

export async function verifyLoginOtpAction(
  _prevState: VerifyOtpActionState,
  formData: FormData
): Promise<VerifyOtpActionState> {
  const email = readField(formData, "email").trim().toLowerCase();
  const token = readField(formData, "token").replace(/\s+/g, "");

  if (!email) {
    return {
      success: false,
      error: "Missing email address. Please sign in again.",
    };
  }

  if (!OTP_CODE_PATTERN.test(token)) {
    return {
      success: false,
      error: "Please enter the verification code from your email.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });

  if (error || !data.user) {
    return {
      success: false,
      error:
        error?.message ||
        "Invalid or expired verification code. Please try again or resend a new code.",
    };
  }

  revalidatePath("/", "layout");
  return {
    success: true,
    error: null,
  };
}

export async function resendLoginOtpAction(
  email: string
): Promise<ResendOtpResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return {
      success: false,
      message: null,
      error: "Missing email address.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: normalizedEmail,
    options: {
      shouldCreateUser: false,
    },
  });

  if (error) {
    return {
      success: false,
      message: null,
      error: error.message || "Could not resend verification code.",
    };
  }

  return {
    success: true,
    message: `A new verification code was sent to ${normalizedEmail}.`,
    error: null,
  };
}

export async function signUpAction(
  _prevState: SignUpActionState,
  formData: FormData
): Promise<SignUpActionState> {
  const full_name = readField(formData, "full_name");
  const email = readField(formData, "email");
  const password = readField(formData, "password");
  const major = readField(formData, "major");

  const values = { full_name, email, major };

  const validation = validateSignUpInput({ full_name, email, password, major });
  if (!validation.success) {
    return {
      needsOtp: false,
      error: "Please fix the highlighted fields and try again.",
      info: null,
      fieldErrors: validation.errors,
      values,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: validation.data.email,
    password: validation.data.password,
    options: {
      data: {
        full_name: validation.data.full_name,
        major: validation.data.major,
      },
    },
  });

  if (error) {
    return {
      needsOtp: false,
      error: error.message || "Unable to create account. Please try again.",
      info: null,
      fieldErrors: {},
      values,
    };
  }

  if (!data.user) {
    return {
      needsOtp: false,
      error: "Account could not be created. Please try again.",
      info: null,
      fieldErrors: {},
      values,
    };
  }

  // If email confirmation is required, Supabase returns no active session yet.
  // Transition to the 8-digit OTP verification step on the same page.
  if (!data.session) {
    return {
      needsOtp: true,
      error: null,
      info: `We sent a verification code to ${validation.data.email}.`,
      fieldErrors: {},
      values: {
        full_name: validation.data.full_name,
        email: validation.data.email,
        major: validation.data.major,
      },
    };
  }

  // Session is active immediately: create/update the student's profile row
  try {
    await ensureStudentProfile(
      {
        id: data.user.id,
        email: validation.data.email,
        full_name: validation.data.full_name,
        major: validation.data.major,
      },
      supabase
    );
  } catch (profileError) {
    const message =
      profileError instanceof Error
        ? profileError.message
        : "Your account was created, but we could not save your student profile.";
    return {
      needsOtp: false,
      error: message,
      info: null,
      fieldErrors: {},
      values,
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function verifySignUpOtpAction(
  _prevState: VerifyOtpActionState,
  formData: FormData
): Promise<VerifyOtpActionState> {
  const email = readField(formData, "email").trim().toLowerCase();
  const token = readField(formData, "token").replace(/\s+/g, "");
  const fullName = readField(formData, "full_name").trim();
  const rawMajor = readField(formData, "major").trim();

  if (!email) {
    return {
      success: false,
      error: "Missing email address. Please start sign up again.",
    };
  }

  if (!OTP_CODE_PATTERN.test(token)) {
    return {
      success: false,
      error: "Please enter the verification code from your email.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "signup",
  });

  if (error || !data.user) {
    return {
      success: false,
      error:
        error?.message ||
        "Invalid or expired verification code. Please try again or resend a new code.",
    };
  }

  const resolvedMajor: StudentMajor = isStudentMajor(rawMajor)
    ? rawMajor
    : "cs";
  const resolvedName = fullName || email.split("@")[0] || "EUI Student";

  try {
    await ensureStudentProfile(
      {
        id: data.user.id,
        email,
        full_name: resolvedName,
        major: resolvedMajor,
      },
      supabase
    );
  } catch (profileError) {
    return {
      success: false,
      error:
        profileError instanceof Error
          ? profileError.message
          : "Email verified, but we could not finish setting up your profile.",
    };
  }

  revalidatePath("/", "layout");
  return {
    success: true,
    error: null,
  };
}

export async function resendSignUpOtpAction(
  email: string
): Promise<ResendOtpResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return {
      success: false,
      message: null,
      error: "Missing email address.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: normalizedEmail,
  });

  if (error) {
    return {
      success: false,
      message: null,
      error: error.message || "Could not resend verification code.",
    };
  }

  return {
    success: true,
    message: `A new verification code was sent to ${normalizedEmail}.`,
    error: null,
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
