import "server-only";

import { createClient } from "@supabase/supabase-js";

import {
  getSupabasePublishableKey,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
  hasSupabaseReadConfig,
  hasSupabaseWriteConfig
} from "@/lib/supabase/env";

function createBaseClient(key: string) {
  const url = getSupabaseUrl();

  if (!url) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is missing.");
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

export function getSupabaseReadClient() {
  if (hasSupabaseWriteConfig()) {
    return createBaseClient(getSupabaseServiceRoleKey() as string);
  }

  if (!hasSupabaseReadConfig()) {
    return null;
  }

  return createBaseClient(getSupabasePublishableKey() as string);
}

export function getSupabaseWriteClient() {
  if (!hasSupabaseWriteConfig()) {
    return null;
  }

  return createBaseClient(getSupabaseServiceRoleKey() as string);
}

export function getSupabaseAuthClient() {
  if (!hasSupabaseReadConfig()) {
    return null;
  }

  return createBaseClient(getSupabasePublishableKey() as string);
}
