import type { SupabaseClient } from "@supabase/supabase-js";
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
  created_at: string;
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
  category?: string,
  client?: SupabaseClient
): Promise<CampusEvent[]> {
  const normalizedCategory = category?.trim();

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
