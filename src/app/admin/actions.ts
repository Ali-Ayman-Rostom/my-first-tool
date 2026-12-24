"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  createEvent,
  deleteEvent,
  EventValidationError,
  updateEvent,
} from "@/lib/events";
import { getMajorLabel } from "@/lib/majors";
import {
  getProfileById,
  updateUserRole,
  type UserRole,
} from "@/lib/profiles";
import { getEventAttendees } from "@/lib/registrations";
import { createClient } from "@/lib/supabase/server";
import {
  isValidUuid,
  type CreateEventInput,
  type EventValidationErrors,
} from "@/lib/validation";

export interface DeleteEventResult {
  error: string | null;
}

export interface UpdateUserRoleResult {
  error: string | null;
}

export interface UploadEventCoverResult {
  publicUrl: string | null;
  error: string | null;
}

export interface SaveAdminEventResult {
  success: boolean;
  error: string | null;
  fieldErrors: EventValidationErrors;
}

export interface ExportAttendeesResult {
  csv: string | null;
  count: number;
  error: string | null;
}

const COVER_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_COVER_BYTES = 5 * 1024 * 1024; // 5MB

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function uploadEventCoverAction(
  formData: FormData
): Promise<UploadEventCoverResult> {
  const fileEntry = formData.get("cover");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return { publicUrl: null, error: "Please select an image file." };
  }

  const ext = COVER_MIME_TO_EXT[fileEntry.type];
  if (!ext) {
    return {
      publicUrl: null,
      error: "Unsupported format. Please upload a PNG, JPG, or WebP image.",
    };
  }

  if (fileEntry.size > MAX_COVER_BYTES) {
    return {
      publicUrl: null,
      error: "Image exceeds the 5MB size limit.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { publicUrl: null, error: "You must be signed in as an admin." };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return {
      publicUrl: null,
      error: "Access denied. Only administrators can upload event covers.",
    };
  }

  const filePath = `covers/${randomUUID()}.${ext}`;
  const buffer = await fileEntry.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("event-covers")
    .upload(filePath, buffer, {
      upsert: false,
      contentType: fileEntry.type,
    });

  if (uploadError) {
    return {
      publicUrl: null,
      error: `Upload failed: ${uploadError.message}`,
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("event-covers").getPublicUrl(filePath);

  return { publicUrl, error: null };
}

export async function saveAdminEventAction(
  eventId: string | null,
  input: CreateEventInput
): Promise<SaveAdminEventResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "You must be signed in as an admin.",
      fieldErrors: {},
    };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return {
      success: false,
      error: "Access denied. Only administrators can manage events.",
      fieldErrors: {},
    };
  }

  try {
    if (eventId) {
      await updateEvent(eventId, input, supabase);
    } else {
      await createEvent(input, supabase);
    }
  } catch (err) {
    if (err instanceof EventValidationError) {
      return {
        success: false,
        error: "Please fix the highlighted fields and try again.",
        fieldErrors: err.errors,
      };
    }

    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while saving the event.",
      fieldErrors: {},
    };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  if (eventId) {
    revalidatePath(`/events/${eventId}`);
  }

  return { success: true, error: null, fieldErrors: {} };
}

export async function exportEventAttendeesAction(
  eventId: string
): Promise<ExportAttendeesResult> {
  if (!isValidUuid(eventId)) {
    return { csv: null, count: 0, error: "Invalid event ID." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { csv: null, count: 0, error: "You must be signed in." };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return {
      csv: null,
      count: 0,
      error: "Access denied. Only administrators can export attendees.",
    };
  }

  try {
    const attendees = await getEventAttendees(eventId, supabase);
    const header = "Full Name,Email,Major,Registered At";
    const rows = attendees.map((a) =>
      [
        escapeCsvCell(a.full_name),
        escapeCsvCell(a.email),
        escapeCsvCell(
          a.major === "N/A" ? "N/A" : getMajorLabel(a.major)
        ),
        escapeCsvCell(a.registered_at),
      ].join(",")
    );

    return {
      csv: [header, ...rows].join("\r\n"),
      count: attendees.length,
      error: null,
    };
  } catch (err) {
    return {
      csv: null,
      count: 0,
      error:
        err instanceof Error ? err.message : "Failed to export attendees.",
    };
  }
}

export async function deleteEventAction(
  eventId: string
): Promise<DeleteEventResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to perform this action." };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return { error: "Access denied. Only administrators can delete events." };
  }

  try {
    await deleteEvent(eventId, supabase);
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Failed to delete event. Please try again.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return { error: null };
}

export async function updateUserRoleAction(
  targetUserId: string,
  newRole: UserRole
): Promise<UpdateUserRoleResult> {
  if (!isValidUuid(targetUserId)) {
    return { error: "Invalid user ID." };
  }

  if (newRole !== "student" && newRole !== "admin") {
    return { error: "Invalid target role." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to perform this action." };
  }

  const callerProfile = await getProfileById(user.id, supabase);
  if (callerProfile?.role !== "admin") {
    return { error: "Access denied. Only administrators can change user roles." };
  }

  if (targetUserId === user.id && newRole !== "admin") {
    return { error: "You cannot demote your own admin account." };
  }

  try {
    await updateUserRole(targetUserId, newRole, supabase);
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Failed to update user role. Please try again.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/", "layout");
  return { error: null };
}
