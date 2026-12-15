"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createEvent, EventValidationError } from "@/lib/events";
import type { EventValidationErrors } from "@/lib/validation";

export interface CreateEventFormValues {
  title: string;
  description: string;
  category: string;
  organizer: string;
  date_time: string;
  location: string;
  capacity: string;
}

export interface CreateEventActionState {
  error: string | null;
  fieldErrors: EventValidationErrors;
  values: CreateEventFormValues;
}

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createEventAction(
  _prevState: CreateEventActionState,
  formData: FormData
): Promise<CreateEventActionState> {
  const values: CreateEventFormValues = {
    title: readField(formData, "title"),
    description: readField(formData, "description"),
    category: readField(formData, "category"),
    organizer: readField(formData, "organizer"),
    date_time: readField(formData, "date_time"),
    location: readField(formData, "location"),
    capacity: readField(formData, "capacity"),
  };

  try {
    await createEvent(values);
  } catch (err) {
    if (err instanceof EventValidationError) {
      return {
        error: "Please fix the highlighted fields and try again.",
        fieldErrors: err.errors,
        values,
      };
    }

    const message =
      err instanceof Error
        ? err.message
        : "An unexpected error occurred while creating the event.";

    return {
      error: message,
      fieldErrors: {},
      values,
    };
  }

  revalidatePath("/");
  redirect("/");
}
