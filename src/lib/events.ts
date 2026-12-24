import type { SupabaseClient } from "@supabase/supabase-js";
import type { StudentMajor, TargetMajor } from "./majors";
import { getSupabaseClient } from "./supabase";
import {
  isEventCategory,
  isValidUuid,
  validateEventInput,
  type CreateEventInput,
  type EventCategory,
  type EventValidationErrors,
} from "./validation";

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  organizer: string;
  date_time: string;
  location: string;
  capacity: number;
  target_majors: TargetMajor[];
  image_url?: string | null;
  created_at: string;
}

export interface GetEventsOptions {
  category?: string;
  studentMajor?: StudentMajor | null;
}

export class EventValidationError extends Error {
  readonly errors: EventValidationErrors;

  constructor(message: string, errors: EventValidationErrors) {
    super(message);
    this.name = "EventValidationError";
    this.errors = errors;
  }
}

export function isEventEnded(
  dateTime: string,
  now: Date = new Date()
): boolean {
  const eventDate = new Date(dateTime);
  if (Number.isNaN(eventDate.getTime())) {
    return false;
  }
  return eventDate.getTime() <= now.getTime();
}

export async function getEvents(
  categoryOrOptions?: string | GetEventsOptions,
  client?: SupabaseClient
): Promise<CampusEvent[]> {
  const options: GetEventsOptions =
    typeof categoryOrOptions === "string"
      ? { category: categoryOrOptions }
      : (categoryOrOptions ?? {});

  const normalizedCategory = options.category?.trim();

  if (
    normalizedCategory &&
    normalizedCategory !== "All" &&
    !isEventCategory(normalizedCategory)
  ) {
    return [];
  }

  const supabase = client ?? getSupabaseClient();
  let query = supabase
    .from("events")
    .select("*")
    .order("date_time", { ascending: true });

  if (normalizedCategory && normalizedCategory !== "All") {
    query = query.eq("category", normalizedCategory);
  }

  if (options.studentMajor) {
    query = query.overlaps("target_majors", ["all", options.studentMajor]);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch events: ${error.message}`);
  }

  return (data ?? []) as CampusEvent[];
}

export async function getEventById(
  id: string,
  client?: SupabaseClient
): Promise<CampusEvent | null> {
  const normalizedId = id.trim();

  if (!isValidUuid(normalizedId)) {
    return null;
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", normalizedId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch event: ${error.message}`);
  }

  return (data as CampusEvent | null) ?? null;
}

export async function createEvent(
  input: CreateEventInput,
  client?: SupabaseClient
): Promise<CampusEvent> {
  const validation = validateEventInput(input);

  if (!validation.success) {
    throw new EventValidationError(validation.message, validation.errors);
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .insert(validation.data)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to create event: ${error.message}`);
  }

  return data as CampusEvent;
}

export async function updateEvent(
  id: string,
  input: CreateEventInput,
  client?: SupabaseClient
): Promise<CampusEvent> {
  const normalizedId = id.trim();

  if (!isValidUuid(normalizedId)) {
    throw new Error("A valid event ID is required.");
  }

  const validation = validateEventInput(input);
  if (!validation.success) {
    throw new EventValidationError(validation.message, validation.errors);
  }

  const supabase = client ?? getSupabaseClient();
  const { data, error } = await supabase
    .from("events")
    .update(validation.data)
    .eq("id", normalizedId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update event: ${error.message}`);
  }

  return data as CampusEvent;
}

export async function deleteEvent(
  id: string,
  client?: SupabaseClient
): Promise<void> {
  const normalizedId = id.trim();

  if (!isValidUuid(normalizedId)) {
    throw new Error("A valid event ID is required.");
  }

  const supabase = client ?? getSupabaseClient();
  const { error } = await supabase
    .from("events")
    .delete()
    .eq("id", normalizedId);

  if (error) {
    throw new Error(`Failed to delete event: ${error.message}`);
  }
}
