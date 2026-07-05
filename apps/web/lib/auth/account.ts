import "server-only";

import { cache } from "react";
import type { User } from "@supabase/supabase-js";

import type { DbAppUserRow } from "@/lib/supabase/types";
import { getSupabaseWriteClient } from "@/lib/supabase/server";

function slugifySeed(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildFallbackPhone(seed: string) {
  const normalized = slugifySeed(seed) || `zeta-${Date.now()}`;
  return `zeta-${normalized}`.slice(0, 40);
}

const findAppUserByIdentityCached = cache(async function findAppUserByIdentityCached(
  userId?: string | null,
  email?: string | null,
  phone?: string | null
) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return null;
  }

  if (userId) {
    const { data } = await supabase
      .from("app_users")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (data) {
      return data as DbAppUserRow;
    }
  }

  if (email) {
    const { data } = await supabase
      .from("app_users")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (data) {
      return data as DbAppUserRow;
    }
  }

  if (phone) {
    const { data } = await supabase
      .from("app_users")
      .select("*")
      .eq("phone", phone)
      .maybeSingle();

    if (data) {
      return data as DbAppUserRow;
    }
  }

  return null;
});

export async function findAppUserByIdentity(input: {
  userId?: string | null;
  email?: string | null;
  phone?: string | null;
}) {
  return findAppUserByIdentityCached(
    input.userId ?? null,
    input.email ?? null,
    input.phone ?? null
  );
}

export type EnsureAppUserResult =
  | {
      user: DbAppUserRow;
      error: null;
    }
  | {
      user: null;
      error: "phone_conflict" | "create_failed";
    };

export async function ensureAppUserFromAuthIdentity(input: {
  email: string;
  fullName: string;
  phone?: string | null;
}): Promise<EnsureAppUserResult> {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return { user: null, error: "create_failed" };
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedPhone = input.phone?.trim() || buildFallbackPhone(normalizedEmail);
  const existingByEmail = await findAppUserByIdentity({
    email: normalizedEmail
  });
  const existingByPhone = await findAppUserByIdentity({
    phone: normalizedPhone
  });

  if (existingByEmail) {
    if (existingByPhone && existingByPhone.id !== existingByEmail.id) {
      return { user: null, error: "phone_conflict" };
    }

    const nextRole = existingByEmail.role === "admin" ? "seller" : existingByEmail.role;

    const { data: updatedUser } = await supabase
      .from("app_users")
      .update({
        email: existingByEmail.email ?? normalizedEmail,
        full_name: input.fullName || existingByEmail.full_name,
        role: nextRole
      })
      .eq("id", existingByEmail.id)
      .select("*")
      .single();

    await supabase.from("buyer_profiles").upsert({
      user_id: existingByEmail.id
    });

    return {
      user: (updatedUser as DbAppUserRow | null) ?? existingByEmail,
      error: null
    };
  }

  if (existingByPhone) {
    if (existingByPhone.email && existingByPhone.email !== normalizedEmail) {
      return { user: null, error: "phone_conflict" };
    }

    const nextRole = existingByPhone.role === "admin" ? "seller" : existingByPhone.role;

    const { data: updatedUser } = await supabase
      .from("app_users")
      .update({
        email: normalizedEmail,
        full_name: input.fullName || existingByPhone.full_name,
        role: nextRole
      })
      .eq("id", existingByPhone.id)
      .select("*")
      .single();

    await supabase.from("buyer_profiles").upsert({
      user_id: existingByPhone.id
    });

    return {
      user: (updatedUser as DbAppUserRow | null) ?? existingByPhone,
      error: null
    };
  }

  const { data: createdUser, error } = await supabase
    .from("app_users")
    .insert({
      role: "buyer",
      full_name: input.fullName,
      phone: normalizedPhone,
      email: normalizedEmail,
      status: "active"
    })
    .select("*")
    .single();

  if (error || !createdUser) {
    return { user: null, error: "create_failed" };
  }

  await supabase.from("buyer_profiles").upsert({
    user_id: createdUser.id
  });

  return {
    user: createdUser as DbAppUserRow,
    error: null
  };
}

export const findAuthUserByEmail = cache(async function findAuthUserByEmail(
  email: string
) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();
  let page = 1;

  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200
    });

    if (error || !data?.users?.length) {
      return null;
    }

    const matchedUser =
      data.users.find(
        (user) => user.email?.trim().toLowerCase() === normalizedEmail
      ) ?? null;

    if (matchedUser) {
      return matchedUser as User;
    }

    if (data.users.length < 200) {
      return null;
    }

    page += 1;
  }

  return null;
});
