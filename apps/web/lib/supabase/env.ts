export function getSupabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
}

export function getSupabasePublishableKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || null;
}

export function getSupabaseServiceRoleKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;
}

export function getSupabaseStorageBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "product-photos";
}

export function hasSupabaseReadConfig() {
  return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
}

export function hasSupabaseWriteConfig() {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

export function hasSupabaseStorageConfig() {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey() && getSupabaseStorageBucket());
}
