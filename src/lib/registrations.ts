import type { SupabaseClient } from "@supabase/supabase-js";
import { getEventById, isEventEnded, type CampusEvent } from "./events";
import { getSupabaseClient } from "./supabase";
import {
  isValidUuid,
  validateRegistrationInput,
  type CreateRegistrationInput,
  type RegistrationValidationErrors,
} from "./validation";

export interface EventRegistration {
  id: string;
  event_id: string;
  student_name: string;
  student_email: string;
  created_at: string;
  checked_in?: boolean;
  checked_in_at?: string | null;
}

export class RegistrationValidationError extends Error {
  readonly errors: RegistrationValidationErrors;

  constructor(message: string, errors: RegistrationValidationErrors) {
    super(message);
    this.name = "RegistrationValidationError";
    this.errors = errors;
  }
}

export class EventNotFoundError extends Error {
  constructor(message = "Event not found.") {
    super(message);
    this.name = "EventNotFoundError";
  }
}

export class EventEndedError extends Error {
  constructor(
    message = "This event has already ended and is no longer accepting registrations."
  ) {
    super(message);
    this.name = "EventEndedError";
  }
}

export class EventFullError extends Error {
  constructor(
    message = "This event is full and can no longer accept registrations."
  ) {
    super(message);
    this.name = "EventFullError";
  }
}

export class DuplicateRegistrationError extends Error {
  constructor(
    message = "This email address is already registered for this event."
  ) {
    super(message);
    this.name = "DuplicateRegistrationError";
  }
}

export function calculateRemainingSeats(
  capacity: number,
  registeredCount: number
): number {
  return Math.max(0, capacity - registeredCount);
}

export async function getRegistrationCount(
  eventId: string,
  client?: SupabaseClient
): Promise<number> {
  const normalizedId = eventId.trim();

  if (!isValidUuid(normalizedId)) {
    return 0;
  }

  const supabase = client ?? getSupabaseClient();
  const { count, error } = await supabase
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", normalizedId);

  if (error) {
    throw new Error(`Failed to count registrations: ${error.message}`);
  }

  return count ?? 0;
}

export async function getRegistrationCountsByEventIds(
  eventIds: string[],
  client?: SupabaseClient
): Promise<Record<string, number>> {
  const validIds = eventIds
    .map((id) => id.trim())
    .filter((id) => isValidUuid(id));

  if (validIds.length === 0) {
    return {};
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("registrations")
    .select("event_id")
    .in("event_id", validIds);

  if (error) {
    throw new Error(`Failed to fetch registration counts: ${error.message}`);
  }

  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as Array<{ event_id: string }>) {
    counts[row.event_id] = (counts[row.event_id] ?? 0) + 1;
  }

  return counts;
}

export async function getRegisteredEventIdsByEmail(
  email: string,
  eventIds: string[],
  client?: SupabaseClient
): Promise<Set<string>> {
  const normalizedEmail = email.trim().toLowerCase();
  const validIds = eventIds
    .map((id) => id.trim())
    .filter((id) => isValidUuid(id));

  if (!normalizedEmail || validIds.length === 0) {
    return new Set();
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("registrations")
    .select("event_id")
    .eq("student_email", normalizedEmail)
    .in("event_id", validIds);

  if (error) {
    throw new Error(`Failed to fetch user registrations: ${error.message}`);
  }

  return new Set(
    ((data ?? []) as Array<{ event_id: string }>).map((row) => row.event_id)
  );
}

export async function isStudentRegisteredForEvent(
  eventId: string,
  email: string,
  client?: SupabaseClient
): Promise<boolean> {
  const normalizedId = eventId.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (!isValidUuid(normalizedId) || !normalizedEmail) {
    return false;
  }

  const supabase = client ?? getSupabaseClient();
  const { count, error } = await supabase
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", normalizedId)
    .eq("student_email", normalizedEmail);

  if (error) {
    throw new Error(`Failed to check registration status: ${error.message}`);
  }

  return (count ?? 0) > 0;
}

export async function registerForEvent(
  input: CreateRegistrationInput,
  client?: SupabaseClient,
  now: Date = new Date()
): Promise<EventRegistration> {
  const validation = validateRegistrationInput(input);

  if (!validation.success) {
    throw new RegistrationValidationError(
      validation.message,
      validation.errors
    );
  }

  const supabase = client ?? getSupabaseClient();
  const event = await getEventById(validation.data.event_id, supabase);

  if (!event) {
    throw new EventNotFoundError();
  }

  if (isEventEnded(event.date_time, now)) {
    throw new EventEndedError();
  }

  const registeredCount = await getRegistrationCount(event.id, supabase);
  if (calculateRemainingSeats(event.capacity, registeredCount) <= 0) {
    throw new EventFullError();
  }

  const { data, error } = await supabase
    .from("registrations")
    .insert(validation.data)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new DuplicateRegistrationError();
    }
    if (error.code === "P0002") {
      throw new EventNotFoundError();
    }
    if (error.code === "P0001") {
      if (
        error.hint === "EVENT_FULL" ||
        /event is full/i.test(error.message ?? "")
      ) {
        throw new EventFullError();
      }
      if (
        error.hint === "EVENT_ENDED" ||
        /already ended/i.test(error.message ?? "")
      ) {
        throw new EventEndedError();
      }
    }
    throw new Error(`Failed to register for event: ${error.message}`);
  }

  return data as EventRegistration;
}

export async function cancelRegistration(
  eventId: string,
  studentEmail: string,
  client?: SupabaseClient
): Promise<void> {
  const normalizedId = eventId.trim();
  const normalizedEmail = studentEmail.trim().toLowerCase();

  if (!isValidUuid(normalizedId) || !normalizedEmail) {
    throw new Error("A valid event ID and email are required.");
  }

  const supabase = client ?? getSupabaseClient();
  const { error } = await supabase
    .from("registrations")
    .delete()
    .eq("event_id", normalizedId)
    .eq("student_email", normalizedEmail);

  if (error) {
    throw new Error(`Failed to cancel registration: ${error.message}`);
  }
}

export interface RegisteredEventTicket {
  registration: EventRegistration;
  event: CampusEvent;
}

export async function getRegisteredEventsWithTicketsByEmail(
  email: string,
  client?: SupabaseClient
): Promise<RegisteredEventTicket[]> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return [];
  }

  const supabase = client ?? getSupabaseClient();
  const { data: registrations, error } = await supabase
    .from("registrations")
    .select("*")
    .eq("student_email", normalizedEmail)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load registrations: ${error.message}`);
  }

  const rows = (registrations ?? []) as EventRegistration[];
  if (rows.length === 0) {
    return [];
  }

  const eventIds = Array.from(new Set(rows.map((r) => r.event_id)));
  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select("*")
    .in("id", eventIds);

  if (eventsError) {
    throw new Error(`Failed to load registered events: ${eventsError.message}`);
  }

  const eventMap = new Map(
    ((events ?? []) as CampusEvent[]).map((event) => [event.id, event])
  );

  const tickets: RegisteredEventTicket[] = [];
  for (const registration of rows) {
    const event = eventMap.get(registration.event_id);
    if (event) {
      tickets.push({ registration, event });
    }
  }

  tickets.sort(
    (a, b) =>
      new Date(a.event.date_time).getTime() -
      new Date(b.event.date_time).getTime()
  );

  return tickets;
}

export interface EventAttendeeRecord {
  full_name: string;
  email: string;
  major: string;
  registered_at: string;
}

export async function getEventAttendees(
  eventId: string,
  client?: SupabaseClient
): Promise<EventAttendeeRecord[]> {
  const normalizedId = eventId.trim();
  if (!isValidUuid(normalizedId)) {
    throw new Error("A valid event ID is required.");
  }

  const supabase = client ?? getSupabaseClient();
  const { data: registrations, error } = await supabase
    .from("registrations")
    .select("*")
    .eq("event_id", normalizedId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch attendees: ${error.message}`);
  }

  const rows = (registrations ?? []) as EventRegistration[];
  if (rows.length === 0) {
    return [];
  }

  const emails = Array.from(
    new Set(rows.map((r) => r.student_email.trim().toLowerCase()))
  );

  const { data: profiles } = await supabase
    .from("profiles")
    .select("email, full_name, major")
    .in("email", emails);

  const profileByEmail = new Map(
    ((profiles ?? []) as Array<{
      email: string;
      full_name: string | null;
      major: string | null;
    }>).map((p) => [p.email.trim().toLowerCase(), p])
  );

  return rows.map((row) => {
    const normalizedEmail = row.student_email.trim().toLowerCase();
    const profile = profileByEmail.get(normalizedEmail);
    return {
      full_name: profile?.full_name?.trim() || row.student_name,
      email: normalizedEmail,
      major: profile?.major ?? "N/A",
      registered_at: row.created_at,
    };
  });
}

export async function getEventRegistrations(
  eventId: string,
  client?: SupabaseClient
): Promise<EventRegistration[]> {
  const normalizedId = eventId.trim();
  if (!isValidUuid(normalizedId)) {
    return [];
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("registrations")
    .select("*")
    .eq("event_id", normalizedId)
    .order("student_name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch event registrations: ${error.message}`);
  }

  return (data ?? []) as EventRegistration[];
}

export interface CheckInVerificationResult {
  status: "checked_in" | "already_checked_in" | "invalid";
  message: string;
  registration?: EventRegistration;
}

export async function verifyAndCheckInRegistration(
  eventId: string,
  registrationId: string,
  client?: SupabaseClient
): Promise<CheckInVerificationResult> {
  if (!isValidUuid(eventId) || !isValidUuid(registrationId)) {
    return {
      status: "invalid",
      message: "Invalid ticket for this event",
    };
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("registrations")
    .select("*")
    .eq("id", registrationId)
    .maybeSingle();

  if (error || !data) {
    return {
      status: "invalid",
      message: "Invalid ticket for this event",
    };
  }

  const reg = data as EventRegistration;
  if (reg.event_id !== eventId) {
    return {
      status: "invalid",
      message: "Invalid ticket for this event",
    };
  }

  if (reg.checked_in) {
    return {
      status: "already_checked_in",
      message: `Already Checked In — ${reg.student_name}`,
      registration: reg,
    };
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error: updateError } = await supabase
    .from("registrations")
    .update({ checked_in: true, checked_in_at: nowIso })
    .eq("id", reg.id)
    .select("*")
    .single();

  if (updateError) {
    throw new Error(`Failed to check in attendee: ${updateError.message}`);
  }

  const updatedReg = updated as EventRegistration;
  return {
    status: "checked_in",
    message: `Checked In! — ${updatedReg.student_name}`,
    registration: updatedReg,
  };
}

export async function setRegistrationCheckIn(
  registrationId: string,
  checkedIn: boolean,
  client?: SupabaseClient
): Promise<EventRegistration> {
  if (!isValidUuid(registrationId)) {
    throw new Error("Invalid registration ID.");
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("registrations")
    .update({
      checked_in: checkedIn,
      checked_in_at: checkedIn ? new Date().toISOString() : null,
    })
    .eq("id", registrationId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update check-in status: ${error.message}`);
  }

  return data as EventRegistration;
}
