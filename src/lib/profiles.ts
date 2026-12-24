import type { SupabaseClient } from "@supabase/supabase-js";
import type { StudentMajor } from "./majors";

export type UserRole = "student" | "admin";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  major: StudentMajor | null;
  avatar_url: string | null;
  created_at: string;
}

export interface CreateStudentProfileInput {
  id: string;
  email: string;
  full_name: string;
  major: StudentMajor;
}

export interface UpdateOwnProfileInput {
  full_name?: string;
  major?: StudentMajor;
  avatar_url?: string | null;
}

export async function getProfileById(
  userId: string,
  client: SupabaseClient
): Promise<UserProfile | null> {
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch profile: ${error.message}`);
  }

  return (data as UserProfile | null) ?? null;
}

export async function getAllProfiles(
  client: SupabaseClient
): Promise<UserProfile[]> {
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch profiles: ${error.message}`);
  }

  return (data ?? []) as UserProfile[];
}

export async function createStudentProfile(
  input: CreateStudentProfileInput,
  client: SupabaseClient
): Promise<UserProfile> {
  const { data, error } = await client
    .from("profiles")
    .insert({
      id: input.id,
      email: input.email.trim().toLowerCase(),
      full_name: input.full_name.trim(),
      major: input.major,
      role: "student",
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to create user profile: ${error.message}`);
  }

  return data as UserProfile;
}

export async function ensureStudentProfile(
  input: CreateStudentProfileInput,
  client: SupabaseClient
): Promise<UserProfile> {
  const existing = await getProfileById(input.id, client);
  if (existing) {
    return await updateOwnProfile(
      input.id,
      {
        full_name: input.full_name.trim(),
        major: input.major,
      },
      client
    );
  }
  return await createStudentProfile(input, client);
}

export async function updateOwnProfile(
  userId: string,
  input: UpdateOwnProfileInput,
  client: SupabaseClient
): Promise<UserProfile> {
  const payload: Record<string, string | null> = {};

  if (input.full_name !== undefined) {
    payload.full_name = input.full_name.trim();
  }
  if (input.major !== undefined) {
    payload.major = input.major;
  }
  if (input.avatar_url !== undefined) {
    payload.avatar_url = input.avatar_url;
  }

  const { data, error } = await client
    .from("profiles")
    .update(payload)
    .eq("id", userId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }

  return data as UserProfile;
}

export async function updateUserRole(
  targetUserId: string,
  newRole: UserRole,
  client: SupabaseClient
): Promise<UserProfile> {
  const { data, error } = await client
    .from("profiles")
    .update({ role: newRole })
    .eq("id", targetUserId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update user role: ${error.message}`);
  }

  return data as UserProfile;
}
