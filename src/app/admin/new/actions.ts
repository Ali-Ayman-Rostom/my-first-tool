"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createEvent, EventValidationError } from "@/lib/events";
import { getProfileById } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";
import type { EventValidationErrors } from "@/lib/validation";

export interface CreateEventFormValues {
  title: string;
  description: string;
  category: string;
  organizer: string;
  date_time: string;
  location: string;
  capacity: string;
  target_majors: string[];
  image_url: string;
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

function readStringArray(formData: FormData, key: string): string[] {
  return formData
    .getAll(key)
    .filter((entry): entry is string => typeof entry === "string");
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
    target_majors: readStringArray(formData, "target_majors"),
    image_url: readField(formData, "image_url"),
  };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        error: "You must be signed in as an admin to create events.",
        fieldErrors: {},
        values,
      };
    }

    const profile = await getProfileById(user.id, supabase);
    if (profile?.role !== "admin") {
      return {
        error: "Access denied. Only administrators can create events.",
        fieldErrors: {},
        values,
      };
    }

    await createEvent(values, supabase);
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
  revalidatePath("/admin");
  redirect("/admin");
}
