import type { SupabaseClient } from "@supabase/supabase-js";
import { getEventById, isEventEnded } from "./events";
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
