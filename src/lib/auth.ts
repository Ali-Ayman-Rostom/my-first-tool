import type { SupabaseClient, User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getProfileById, type UserProfile } from "./profiles";
import { createClient } from "./supabase/server";

export interface AuthContext {
  supabase: SupabaseClient;
  user: User | null;
  profile: UserProfile | null;
}

export interface AuthenticatedContext {
  supabase: SupabaseClient;
  user: User;
  profile: UserProfile | null;
}

export const getAuthContext = cache(async (): Promise<AuthContext> => {
  const supabase = await createClient();

  let user: User | null = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) {
      user = data.user;
    }
  } catch {
    user = null;
  }

  if (!user) {
    return { supabase, user: null, profile: null };
  }

  let profile: UserProfile | null = null;
  try {
    profile = await getProfileById(user.id, supabase);
  } catch {
    profile = null;
  }

  return { supabase, user, profile };
});

export async function requireAuth(): Promise<AuthenticatedContext> {
  const context = await getAuthContext();
  if (!context.user) {
    redirect("/login");
  }
  return {
    supabase: context.supabase,
    user: context.user,
    profile: context.profile,
  };
}
