import type { SupabaseClient } from "@supabase/supabase-js";
import type { TargetMajor } from "./majors";
import { isValidUuid } from "./validation";

export const CLUB_FACULTY_OPTIONS = [
  "All Faculties",
  "Engineering",
  "Computer Science",
  "Business Information Systems",
  "Digital Arts",
] as const;

export type ClubFaculty = (typeof CLUB_FACULTY_OPTIONS)[number];

export interface CampusClub {
  id: string;
  name: string;
  faculty: string;
  description: string | null;
  contact_link: string | null;
  logo_url: string | null;
  created_at: string;
}

export interface UpsertClubInput {
  name: string;
  faculty: string;
  description?: string | null;
  contact_link?: string | null;
  logo_url?: string | null;
}

export function facultyToMajorKey(faculty: string): TargetMajor {
  const lower = faculty.trim().toLowerCase();
  if (lower === "engineering") return "engineering";
  if (lower === "cs" || lower === "computer science") return "cs";
  if (lower === "bis" || lower === "business information systems") return "bis";
  if (lower === "digital_arts" || lower === "digital arts") {
    return "digital_arts";
  }
  return "all";
}

export async function getClubs(client: SupabaseClient): Promise<CampusClub[]> {
  const { data, error } = await client
    .from("clubs")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch clubs: ${error.message}`);
  }

  return (data ?? []) as CampusClub[];
}

export async function createClub(
  input: UpsertClubInput,
  client: SupabaseClient
): Promise<CampusClub> {
  const { data, error } = await client
    .from("clubs")
    .insert({
      name: input.name.trim(),
      faculty: input.faculty.trim() || "All Faculties",
      description: input.description?.trim() || null,
      contact_link: input.contact_link?.trim() || null,
      logo_url: input.logo_url?.trim() || null,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to create club: ${error.message}`);
  }

  return data as CampusClub;
}

export async function updateClub(
  id: string,
  input: UpsertClubInput,
  client: SupabaseClient
): Promise<CampusClub> {
  if (!isValidUuid(id)) {
    throw new Error("A valid club ID is required.");
  }

  const { data, error } = await client
    .from("clubs")
    .update({
      name: input.name.trim(),
      faculty: input.faculty.trim() || "All Faculties",
      description: input.description?.trim() || null,
      contact_link: input.contact_link?.trim() || null,
      logo_url: input.logo_url?.trim() || null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update club: ${error.message}`);
  }

  return data as CampusClub;
}

export async function deleteClub(
  id: string,
  client: SupabaseClient
): Promise<void> {
  if (!isValidUuid(id)) {
    throw new Error("A valid club ID is required.");
  }

  const { error } = await client.from("clubs").delete().eq("id", id);

  if (error) {
    throw new Error(`Failed to delete club: ${error.message}`);
  }
}
