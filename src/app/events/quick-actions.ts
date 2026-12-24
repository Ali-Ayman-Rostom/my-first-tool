"use server";

import { revalidatePath } from "next/cache";
import { getProfileById } from "@/lib/profiles";
import {
  cancelRegistration,
  DuplicateRegistrationError,
  EventEndedError,
  EventFullError,
  EventNotFoundError,
  registerForEvent,
} from "@/lib/registrations";
import { createClient } from "@/lib/supabase/server";

export interface QuickRegistrationResult {
  success: boolean;
  error: string | null;
}

export async function quickRegisterEventAction(
  eventId: string
): Promise<QuickRegistrationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "Please sign in to register for this event.",
    };
  }

  const profile = await getProfileById(user.id, supabase);
  const studentEmail = (profile?.email ?? user.email ?? "").trim();
  const studentName =
    profile?.full_name?.trim() || studentEmail.split("@")[0] || "EUI Student";

  if (!studentEmail) {
    return {
      success: false,
      error: "Your account is missing an email address.",
    };
  }

  try {
    await registerForEvent(
      {
        event_id: eventId,
        student_name: studentName,
        student_email: studentEmail,
      },
      supabase
    );
  } catch (err) {
    if (
      err instanceof DuplicateRegistrationError ||
      err instanceof EventEndedError ||
      err instanceof EventFullError ||
      err instanceof EventNotFoundError
    ) {
      revalidatePath("/");
      revalidatePath("/account");
      return { success: false, error: err.message };
    }

    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to complete registration. Please try again.",
    };
  }

  revalidatePath("/");
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/account");
  revalidatePath("/admin");

  return { success: true, error: null };
}

export async function cancelEventRegistrationAction(
  eventId: string
): Promise<QuickRegistrationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "Please sign in to manage your registration.",
    };
  }

  const profile = await getProfileById(user.id, supabase);
  const studentEmail = (profile?.email ?? user.email ?? "").trim();

  if (!studentEmail) {
    return {
      success: false,
      error: "Unable to verify your email address.",
    };
  }

  try {
    await cancelRegistration(eventId, studentEmail, supabase);
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to cancel registration. Please try again.",
    };
  }

  revalidatePath("/");
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/account");
  revalidatePath("/admin");

  return { success: true, error: null };
}
