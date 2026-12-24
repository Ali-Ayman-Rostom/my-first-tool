"use server";

import { revalidatePath } from "next/cache";
import {
  DuplicateRegistrationError,
  EventEndedError,
  EventFullError,
  EventNotFoundError,
  registerForEvent,
  RegistrationValidationError,
} from "@/lib/registrations";
import { createClient } from "@/lib/supabase/server";
import type { RegistrationValidationErrors } from "@/lib/validation";

export interface RegistrationFormValues {
  student_name: string;
  student_email: string;
}

export interface RegistrationActionState {
  success: boolean;
  message: string | null;
  error: string | null;
  fieldErrors: RegistrationValidationErrors;
  values: RegistrationFormValues;
  resetKey: number;
}

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function registerForEventAction(
  prevState: RegistrationActionState,
  formData: FormData
): Promise<RegistrationActionState> {
  const eventId = readField(formData, "event_id");
  const values: RegistrationFormValues = {
    student_name: readField(formData, "student_name"),
    student_email: readField(formData, "student_email"),
  };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        success: false,
        message: null,
        error: "Please sign in to register for this event.",
        fieldErrors: {},
        values,
        resetKey: prevState.resetKey,
      };
    }

    await registerForEvent(
      {
        event_id: eventId,
        student_name: values.student_name,
        student_email: values.student_email,
      },
      supabase
    );
  } catch (err) {
    if (err instanceof RegistrationValidationError) {
      return {
        success: false,
        message: null,
        error: "Please fix the highlighted fields and try again.",
        fieldErrors: err.errors,
        values,
        resetKey: prevState.resetKey,
      };
    }

    if (err instanceof DuplicateRegistrationError) {
      return {
        success: false,
        message: null,
        error: err.message,
        fieldErrors: { student_email: err.message },
        values,
        resetKey: prevState.resetKey,
      };
    }

    if (
      err instanceof EventEndedError ||
      err instanceof EventFullError ||
      err instanceof EventNotFoundError
    ) {
      revalidatePath(`/events/${eventId}`);
      revalidatePath("/");
      return {
        success: false,
        message: null,
        error: err.message,
        fieldErrors: {},
        values,
        resetKey: prevState.resetKey,
      };
    }

    const message =
      err instanceof Error
        ? err.message
        : "An unexpected error occurred while submitting your registration.";

    return {
      success: false,
      message: null,
      error: message,
      fieldErrors: {},
      values,
      resetKey: prevState.resetKey,
    };
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath("/");

  return {
    success: true,
    message: "You're registered for this event!",
    error: null,
    fieldErrors: {},
    values,
    resetKey: prevState.resetKey + 1,
  };
}
