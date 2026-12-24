"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  createLostAndFoundItem,
  deleteLostAndFoundItem,
  markLostAndFoundReturned,
  type LostFoundType,
} from "@/lib/lost-and-found";
import { createClient } from "@/lib/supabase/server";

export interface LostFoundActionResult {
  success: boolean;
  error: string | null;
}

export interface UploadLostFoundImageResult {
  publicUrl: string | null;
  error: string | null;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function uploadLostFoundImageAction(
  formData: FormData
): Promise<UploadLostFoundImageResult> {
  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return { publicUrl: null, error: "Please select an image file." };
  }

  const ext = MIME_TO_EXT[fileEntry.type];
  if (!ext) {
    return {
      publicUrl: null,
      error: "Unsupported format. Please upload a PNG, JPG, or WebP image.",
    };
  }

  if (fileEntry.size > MAX_IMAGE_BYTES) {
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
    return { publicUrl: null, error: "Please sign in to upload a photo." };
  }

  const filePath = `${user.id}/${randomUUID()}.${ext}`;
  const buffer = await fileEntry.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("lost-found-images")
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
  } = supabase.storage.from("lost-found-images").getPublicUrl(filePath);

  return { publicUrl, error: null };
}

export async function reportLostFoundItemAction(input: {
  type: string;
  title: string;
  description: string;
  location: string;
  contact_info: string;
  image_url?: string | null;
}): Promise<LostFoundActionResult> {
  const type: LostFoundType | null =
    input.type === "lost" || input.type === "found" ? input.type : null;
  if (!type) {
    return { success: false, error: "Please choose Lost or Found." };
  }
  if (!input.title.trim()) {
    return { success: false, error: "Item title is required." };
  }
  if (!input.location.trim()) {
    return {
      success: false,
      error: "Location is required (e.g., B02-218 or Library).",
    };
  }
  if (!input.contact_info.trim()) {
    return { success: false, error: "Contact info is required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Please sign in to report an item." };
  }

  try {
    await createLostAndFoundItem(
      {
        user_id: user.id,
        type,
        title: input.title,
        description: input.description,
        location: input.location,
        contact_info: input.contact_info,
        image_url: input.image_url ?? null,
      },
      supabase
    );
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to post item.",
    };
  }

  revalidatePath("/services/lost-and-found");
  return { success: true, error: null };
}

export async function markItemReturnedAction(
  itemId: string
): Promise<LostFoundActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Please sign in first." };
  }

  try {
    await markLostAndFoundReturned(itemId, supabase);
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unable to update item status.",
    };
  }

  revalidatePath("/services/lost-and-found");
  return { success: true, error: null };
}

export async function deleteLostFoundItemAction(
  itemId: string
): Promise<LostFoundActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Please sign in first." };
  }

  try {
    await deleteLostAndFoundItem(itemId, supabase);
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unable to delete item.",
    };
  }

  revalidatePath("/services/lost-and-found");
  return { success: true, error: null };
}
