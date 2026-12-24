"use server";

import { revalidatePath } from "next/cache";
import { isStudentMajor } from "@/lib/majors";
import { updateOwnProfile } from "@/lib/profiles";
import { createClient } from "@/lib/supabase/server";

export interface AccountProfileActionState {
  success: boolean;
  message: string | null;
  error: string | null;
  values: {
    full_name: string;
    major: string;
  };
}

export interface AvatarUploadResult {
  success: boolean;
  avatarUrl: string | null;
  error: string | null;
}

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5MB

function readField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function updateAccountProfileAction(
  _prevState: AccountProfileActionState,
  formData: FormData
): Promise<AccountProfileActionState> {
  const full_name = readField(formData, "full_name").trim();
  const major = readField(formData, "major").trim();

  if (!full_name) {
    return {
      success: false,
      message: null,
      error: "Full name cannot be empty.",
      values: { full_name, major },
    };
  }

  if (!isStudentMajor(major)) {
    return {
      success: false,
      message: null,
      error: "Please select a valid faculty/major.",
      values: { full_name, major },
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      message: null,
      error: "You must be signed in to update your profile.",
      values: { full_name, major },
    };
  }

  try {
    await updateOwnProfile(user.id, { full_name, major }, supabase);
  } catch (err) {
    return {
      success: false,
      message: null,
      error:
        err instanceof Error ? err.message : "Failed to save profile changes.",
      values: { full_name, major },
    };
  }

  revalidatePath("/account");
  revalidatePath("/", "layout");

  return {
    success: true,
    message: "Your profile has been updated.",
    error: null,
    values: { full_name, major },
  };
}

export async function uploadAvatarAction(
  formData: FormData
): Promise<AvatarUploadResult> {
  const fileEntry = formData.get("avatar");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return {
      success: false,
      avatarUrl: null,
      error: "Please choose an image file to upload.",
    };
  }

  const ext = MIME_TO_EXT[fileEntry.type];
  if (!ext) {
    return {
      success: false,
      avatarUrl: null,
      error: "Unsupported file format. Please upload a JPG, PNG, WebP, or GIF image.",
    };
  }

  if (fileEntry.size > MAX_AVATAR_BYTES) {
    return {
      success: false,
      avatarUrl: null,
      error: "Image is too large. Maximum file size is 5MB.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      avatarUrl: null,
      error: "You must be signed in to upload a profile picture.",
    };
  }

  const filePath = `${user.id}/avatar.${ext}`;
  const fileBuffer = await fileEntry.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(filePath, fileBuffer, {
      upsert: true,
      contentType: fileEntry.type,
    });

  if (uploadError) {
    return {
      success: false,
      avatarUrl: null,
      error: `Upload failed: ${uploadError.message}`,
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("avatars").getPublicUrl(filePath);

  const cacheBustedUrl = `${publicUrl}?t=${Date.now()}`;

  try {
    await updateOwnProfile(
      user.id,
      { avatar_url: cacheBustedUrl },
      supabase
    );
  } catch (err) {
    return {
      success: false,
      avatarUrl: null,
      error:
        err instanceof Error
          ? err.message
          : "Avatar uploaded, but failed to update your profile.",
    };
  }

  revalidatePath("/account");
  revalidatePath("/", "layout");

  return {
    success: true,
    avatarUrl: cacheBustedUrl,
    error: null,
  };
}
