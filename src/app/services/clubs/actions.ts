"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClub, deleteClub, updateClub } from "@/lib/clubs";
import { getProfileById } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

export interface ClubActionResult {
  success: boolean;
  error: string | null;
}

export interface UploadClubLogoResult {
  publicUrl: string | null;
  error: string | null;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_LOGO_BYTES = 5 * 1024 * 1024;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function uploadClubLogoAction(
  formData: FormData
): Promise<UploadClubLogoResult> {
  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return { publicUrl: null, error: "Please select a logo image." };
  }

  const ext = MIME_TO_EXT[fileEntry.type];
  if (!ext) {
    return {
      publicUrl: null,
      error: "Unsupported format. Please upload a PNG, JPG, or WebP image.",
    };
  }

  if (fileEntry.size > MAX_LOGO_BYTES) {
    return {
      publicUrl: null,
      error: "Logo image exceeds the 5MB size limit.",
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
      error: "Access denied. Only administrators can upload club logos.",
    };
  }

  const filePath = `logos/${randomUUID()}.${ext}`;
  const buffer = await fileEntry.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("club-logos")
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
  } = supabase.storage.from("club-logos").getPublicUrl(filePath);

  return { publicUrl, error: null };
}

export async function saveClubAction(
  clubId: string | null,
  input: {
    name: string;
    faculty: string;
    description: string;
    contact_link: string;
    logo_url?: string | null;
  }
): Promise<ClubActionResult> {
  const name = input.name.trim();
  const faculty = input.faculty.trim() || "All Faculties";
  const description = input.description.trim();
  const contactLink = input.contact_link.trim();
  const logoUrl = input.logo_url?.trim() || null;

  if (!name) {
    return { success: false, error: "Club name is required." };
  }

  if (contactLink && !isValidHttpUrl(contactLink)) {
    return {
      success: false,
      error: "Contact link must be a valid http:// or https:// URL.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be signed in as an admin." };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return {
      success: false,
      error: "Access denied. Only administrators can manage clubs.",
    };
  }

  try {
    if (clubId) {
      await updateClub(
        clubId,
        {
          name,
          faculty,
          description,
          contact_link: contactLink || null,
          logo_url: logoUrl,
        },
        supabase
      );
    } else {
      await createClub(
        {
          name,
          faculty,
          description,
          contact_link: contactLink || null,
          logo_url: logoUrl,
        },
        supabase
      );
    }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save club.",
    };
  }

  revalidatePath("/services/clubs");
  return { success: true, error: null };
}

export async function deleteClubAction(
  clubId: string
): Promise<ClubActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be signed in as an admin." };
  }

  const profile = await getProfileById(user.id, supabase);
  if (profile?.role !== "admin") {
    return {
      success: false,
      error: "Access denied. Only administrators can delete clubs.",
    };
  }

  try {
    await deleteClub(clubId, supabase);
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete club.",
    };
  }

  revalidatePath("/services/clubs");
  return { success: true, error: null };
}
