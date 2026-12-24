"use server";

import { revalidatePath } from "next/cache";
import { getProfileById } from "@/lib/profiles";
import {
  setRegistrationCheckIn,
  verifyAndCheckInRegistration,
  type CheckInVerificationResult,
  type EventRegistration,
} from "@/lib/registrations";
import { createClient } from "@/lib/supabase/server";

interface ParsedQrTicket {
  registrationId: string;
  eventId?: string;
}

function parseQrPayload(raw: string): ParsedQrTicket | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const regId =
      typeof parsed.registration_id === "string"
        ? parsed.registration_id
        : typeof parsed.registrationId === "string"
          ? parsed.registrationId
          : "";
    const evId =
      typeof parsed.event_id === "string"
        ? parsed.event_id
        : typeof parsed.eventId === "string"
          ? parsed.eventId
          : undefined;

    if (!regId) return null;
    return { registrationId: regId.trim(), eventId: evId?.trim() };
  } catch {
    return null;
  }
}

export async function verifyQrTicketAction(
  expectedEventId: string,
  rawPayload: string
): Promise<CheckInVerificationResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: "invalid", message: "You must be signed in as an admin." };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return {
      status: "invalid",
      message: "Access denied. Only administrators can verify tickets.",
    };
  }

  const parsed = parseQrPayload(rawPayload);
  if (!parsed) {
    return {
      status: "invalid",
      message: "Invalid ticket for this event",
    };
  }

  if (parsed.eventId && parsed.eventId !== expectedEventId) {
    return {
      status: "invalid",
      message: "Invalid ticket for this event",
    };
  }

  try {
    const result = await verifyAndCheckInRegistration(
      expectedEventId,
      parsed.registrationId,
      supabase
    );
    if (result.status === "checked_in") {
      revalidatePath("/admin/check-in");
    }
    return result;
  } catch (err) {
    return {
      status: "invalid",
      message:
        err instanceof Error ? err.message : "Failed to verify ticket.",
    };
  }
}

export interface ManualCheckInResult {
  success: boolean;
  registration: EventRegistration | null;
  error: string | null;
}

export async function toggleManualCheckInAction(
  registrationId: string,
  checkedIn: boolean
): Promise<ManualCheckInResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      registration: null,
      error: "You must be signed in as an admin.",
    };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return {
      success: false,
      registration: null,
      error: "Access denied. Only administrators can update check-in status.",
    };
  }

  try {
    const updated = await setRegistrationCheckIn(
      registrationId,
      checkedIn,
      supabase
    );
    revalidatePath("/admin/check-in");
    return { success: true, registration: updated, error: null };
  } catch (err) {
    return {
      success: false,
      registration: null,
      error:
        err instanceof Error
          ? err.message
          : "Failed to update check-in status.",
    };
  }
}
