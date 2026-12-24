import type { SupabaseClient } from "@supabase/supabase-js";
import { isValidUuid } from "./validation";

export type LostFoundType = "lost" | "found";
export type LostFoundStatus = "open" | "returned";

export interface LostFoundItem {
  id: string;
  user_id: string;
  type: LostFoundType;
  title: string;
  description: string | null;
  location: string;
  contact_info: string;
  image_url: string | null;
  status: LostFoundStatus;
  created_at: string;
}

export interface CreateLostFoundInput {
  user_id: string;
  type: LostFoundType;
  title: string;
  description?: string;
  location: string;
  contact_info: string;
  image_url?: string | null;
}

export async function getLostAndFoundItems(
  client: SupabaseClient
): Promise<LostFoundItem[]> {
  const { data, error } = await client
    .from("lost_and_found")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load Lost & Found items: ${error.message}`);
  }

  return (data ?? []) as LostFoundItem[];
}

export async function createLostAndFoundItem(
  input: CreateLostFoundInput,
  client: SupabaseClient
): Promise<LostFoundItem> {
  const { data, error } = await client
    .from("lost_and_found")
    .insert({
      user_id: input.user_id,
      type: input.type,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      location: input.location.trim(),
      contact_info: input.contact_info.trim(),
      image_url: input.image_url?.trim() || null,
      status: "open",
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to post item: ${error.message}`);
  }

  return data as LostFoundItem;
}

export async function markLostAndFoundReturned(
  id: string,
  client: SupabaseClient
): Promise<LostFoundItem> {
  if (!isValidUuid(id)) {
    throw new Error("Invalid item ID.");
  }

  const { data, error } = await client
    .from("lost_and_found")
    .update({ status: "returned" })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to mark item as returned: ${error.message}`);
  }

  return data as LostFoundItem;
}

export async function deleteLostAndFoundItem(
  id: string,
  client: SupabaseClient
): Promise<void> {
  if (!isValidUuid(id)) {
    throw new Error("Invalid item ID.");
  }

  const { error } = await client
    .from("lost_and_found")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Failed to delete item: ${error.message}`);
  }
}
