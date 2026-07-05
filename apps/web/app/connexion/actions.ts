"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createSession, clearSession, getRoleRedirect } from "@/lib/auth/session";
import { enforceRateLimits } from "@/lib/security/rate-limit";
import {
  ensureAppUserFromAuthIdentity,
  findAuthUserByEmail
} from "@/lib/auth/account";
import type { AppRole } from "@/lib/auth/shared";
import { resolveProductPhotoUrl } from "@/lib/supabase/storage";
import {
  getSupabaseAuthClient,
  getSupabaseWriteClient
} from "@/lib/supabase/server";

function getRateLimitRedirect(path: string, retryAfterSeconds: number) {
  const retry = Math.max(1, Math.ceil(retryAfterSeconds));
  return `${path}?error=rate&retry=${retry}`;
}

function normalizeField(value: FormDataEntryValue | null, fallback: string) {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function normalizeIdentifier(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();
  return trimmed.includes("@") ? trimmed.toLowerCase() : trimmed;
}

function deriveNameFromIdentifier(identifier: string) {
  const source = identifier.includes("@")
    ? identifier.split("@")[0]
    : identifier;

  const cleaned = source
    .replace(/[._-]+/g, " ")
    .trim();

  if (!cleaned) {
    return "Compte Zeta";
  }

  return cleaned
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

async function getRequestOrigin() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host?.includes("localhost") ? "http" : "https");

  if (!host) {
    return "http://localhost:3000";
  }

  return `${protocol}://${host}`;
}

async function getSellerAvatarUrlForSession(userId: string) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return null;
  }

  const { data } = await supabase
    .from("seller_profiles")
    .select("avatar_path")
    .eq("user_id", userId)
    .maybeSingle();

  const avatarPath =
    data && typeof data === "object" && "avatar_path" in data
      ? (data.avatar_path as string | null)
      : null;

  return avatarPath ? resolveProductPhotoUrl(avatarPath) : null;
}

async function openZetaSessionFromIdentity(input: {
  email: string;
  fallbackName: string;
  fallbackPhone: string;
  authPhone?: string | null;
  authName?: string | null;
}) {
  const ensureResult = await ensureAppUserFromAuthIdentity({
    email: input.email,
    fullName: input.authName ?? input.fallbackName,
    phone: input.authPhone ?? input.fallbackPhone
  });

  if (!ensureResult.user) {
    return ensureResult;
  }

  const accountUser = ensureResult.user;

  const role: AppRole =
    accountUser.role === "seller" || accountUser.role === "admin"
      ? "seller"
      : "buyer";
  const avatarUrl = await getSellerAvatarUrlForSession(accountUser.id);

  await createSession({
    id: accountUser.id,
    role,
    fullName: accountUser.full_name || input.fallbackName,
    phone: accountUser.phone || input.fallbackPhone,
    email: accountUser.email,
    avatarUrl,
    sessionVersion: accountUser.session_version
  });

  return {
    user: accountUser,
    error: null as null,
    role
  };
}

export async function signIn(formData: FormData) {
  const identifier = normalizeIdentifier(formData.get("email"));
  const password = normalizeField(formData.get("password"), "");

  if (!identifier || !password) {
    redirect("/connexion?error=missing");
  }

  const signInRateLimit = await enforceRateLimits([
    {
      action: "auth:sign-in:ip",
      limit: 12,
      windowMs: 10 * 60 * 1000
    },
    {
      action: "auth:sign-in:identifier",
      keyParts: [identifier],
      limit: 5,
      windowMs: 10 * 60 * 1000
    }
  ]);

  if (!signInRateLimit.allowed) {
    redirect(getRateLimitRedirect("/connexion", signInRateLimit.retryAfterSeconds));
  }

  const authClient = getSupabaseAuthClient();
  let fullName = deriveNameFromIdentifier(identifier);
  let phone = identifier.startsWith("+") ? identifier : "+226 00 00 00 00";
  let role: AppRole = "buyer";
  let sessionVersion: number | undefined;
  const supabase = getSupabaseWriteClient();

  if (authClient && identifier.includes("@")) {
    const { data, error } = await authClient.auth.signInWithPassword({
      email: identifier,
      password
    });

    if (error || !data.user?.email) {
      const normalizedMessage = error?.message?.toLowerCase() ?? "";

      if (normalizedMessage.includes("email not confirmed")) {
        redirect("/connexion?error=confirm");
      }

      redirect("/connexion?error=invalid");
    }

    const sessionResult = await openZetaSessionFromIdentity({
      email: data.user.email,
      fallbackName:
        data.user.user_metadata.full_name ??
        data.user.user_metadata.name ??
        fullName,
      fallbackPhone:
        data.user.user_metadata.phone ??
        data.user.phone ??
        phone,
      authName:
        data.user.user_metadata.full_name ??
        data.user.user_metadata.name ??
        null,
      authPhone:
        data.user.user_metadata.phone ??
        data.user.phone ??
        null
    });

    if (!sessionResult.user) {
      if (sessionResult.error === "phone_conflict") {
        redirect("/connexion?error=phone");
      }

      redirect("/connexion?error=unavailable");
    }

    redirect(getRoleRedirect(sessionResult.role));
  }

  if (supabase) {
    const lookupColumn = identifier.includes("@") ? "email" : "phone";
    const { data: userRow } = await supabase
      .from("app_users")
      .select("*")
      .eq(lookupColumn, identifier)
      .maybeSingle();

    if (userRow) {
      const accountUser = userRow as {
        role: AppRole | "admin";
        status: "active" | "pending" | "suspended";
        session_version: number;
        full_name: string;
        phone: string;
      };

      if (accountUser.status === "suspended") {
        redirect("/connexion?disabled=1");
      }

      if (accountUser.role === "seller" || accountUser.role === "admin") {
        role = "seller";
      }

      fullName = accountUser.full_name || fullName;
      phone = accountUser.phone || phone;
      sessionVersion = accountUser.session_version ?? 1;
      const avatarUrl = await getSellerAvatarUrlForSession(userRow.id as string);

      await createSession({
        id: userRow.id as string,
        role,
        fullName,
        phone,
        email: identifier.includes("@") ? identifier : null,
        avatarUrl,
        sessionVersion
      });

      redirect(getRoleRedirect(role));
    }
  }

  await createSession({
    role,
    fullName,
    phone,
    email: identifier.includes("@") ? identifier : null,
    sessionVersion
  });

  redirect(getRoleRedirect(role));
}

export async function createAccount(formData: FormData) {
  const fullName = normalizeField(formData.get("fullName"), "Compte Zeta");
  const phone = normalizeField(formData.get("phone"), "+226 00 00 00 00");
  const email = normalizeIdentifier(formData.get("email"));
  const password = normalizeField(formData.get("password"), "");
  const confirmPassword = normalizeField(formData.get("confirmPassword"), "");

  if (!fullName || !phone || !email || !password || !confirmPassword) {
    redirect("/connexion/creer-compte?error=missing");
  }

  if (password !== confirmPassword) {
    redirect("/connexion/creer-compte?error=match");
  }

  const createAccountRateLimit = await enforceRateLimits([
    {
      action: "auth:sign-up:ip",
      limit: 6,
      windowMs: 30 * 60 * 1000
    },
    {
      action: "auth:sign-up:identity",
      keyParts: [email, phone],
      limit: 3,
      windowMs: 30 * 60 * 1000
    }
  ]);

  if (!createAccountRateLimit.allowed) {
    redirect(
      getRateLimitRedirect(
        "/connexion/creer-compte",
        createAccountRateLimit.retryAfterSeconds
      )
    );
  }

  const authClient = getSupabaseAuthClient();

  if (!authClient) {
    const ensureResult = await ensureAppUserFromAuthIdentity({
      email,
      fullName,
      phone
    });

    if (!ensureResult.user) {
      if (ensureResult.error === "phone_conflict") {
        redirect("/connexion/creer-compte?error=phone");
      }

      redirect("/connexion/creer-compte?error=unavailable");
    }

    const accountUser = ensureResult.user;
    const avatarUrl = await getSellerAvatarUrlForSession(accountUser.id);

    await createSession({
      id: accountUser.id,
      role: accountUser.role === "seller" || accountUser.role === "admin" ? "seller" : "buyer",
      fullName: accountUser.full_name,
      phone: accountUser.phone,
      email: accountUser.email,
      avatarUrl
    });

    redirect("/dashboard");
  }

  const { data, error } = await authClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone
      }
    }
  });

  if (error) {
    const normalizedMessage = error.message.toLowerCase();
    const looksLikeExistingAccount =
      normalizedMessage.includes("already registered") ||
      normalizedMessage.includes("already exists") ||
      normalizedMessage.includes("already been registered") ||
      normalizedMessage.includes("user already registered");

    if (
      normalizedMessage.includes("signups not allowed") ||
      normalizedMessage.includes("email signups are disabled") ||
      normalizedMessage.includes("signup is disabled")
    ) {
      redirect("/connexion/creer-compte?error=email_disabled");
    }

    if (
      normalizedMessage.includes("password should be at least") ||
      normalizedMessage.includes("password is too weak")
    ) {
      redirect("/connexion/creer-compte?error=weak_password");
    }

    if (looksLikeExistingAccount) {
      const existingAuthUser = await findAuthUserByEmail(email);

      if (existingAuthUser?.email) {
        const ensureResult = await ensureAppUserFromAuthIdentity({
          email,
          fullName:
            existingAuthUser.user_metadata.full_name ??
            existingAuthUser.user_metadata.name ??
            fullName,
          phone:
            existingAuthUser.user_metadata.phone ??
            existingAuthUser.phone ??
            phone
        });

        if (!ensureResult.user && ensureResult.error === "phone_conflict") {
          redirect("/connexion/creer-compte?error=phone");
        }

        const { data: signInData, error: signInError } =
          await authClient.auth.signInWithPassword({
            email,
            password
          });

        if (!signInError && signInData.user?.email) {
          const sessionResult = await openZetaSessionFromIdentity({
            email: signInData.user.email,
            fallbackName:
              signInData.user.user_metadata.full_name ??
              signInData.user.user_metadata.name ??
              fullName,
            fallbackPhone:
              signInData.user.user_metadata.phone ??
              signInData.user.phone ??
              phone,
            authName:
              signInData.user.user_metadata.full_name ??
              signInData.user.user_metadata.name ??
              null,
            authPhone:
              signInData.user.user_metadata.phone ??
              signInData.user.phone ??
              null
          });

          if (sessionResult.user) {
            redirect(getRoleRedirect(sessionResult.role));
          }

          if (sessionResult.error === "phone_conflict") {
            redirect("/connexion/creer-compte?error=phone");
          }
        }
      }

      redirect("/connexion/creer-compte?error=exists_reset");
    }

    redirect("/connexion/creer-compte?error=auth_blocked");
  }

  const sessionResult = await openZetaSessionFromIdentity({
    email,
    fallbackName: fullName,
    fallbackPhone: phone,
    authName:
      data.user?.user_metadata.full_name ??
      data.user?.user_metadata.name ??
      fullName,
    authPhone:
      data.user?.user_metadata.phone ??
      data.user?.phone ??
      phone
  });

  if (!sessionResult.user) {
    if (data.user?.id && sessionResult.error === "phone_conflict") {
      const adminClient = getSupabaseWriteClient();
      await adminClient?.auth.admin.deleteUser(data.user.id);
      redirect("/connexion/creer-compte?error=phone");
    }

    redirect("/connexion/creer-compte?error=unavailable");
  }

  if (data.user && !data.session) {
    redirect("/dashboard?welcome=1");
  }

  redirect("/dashboard");
}

export async function requestPasswordReset(formData: FormData) {
  const email = normalizeIdentifier(formData.get("email"));

  if (!email) {
    redirect("/connexion/mot-de-passe-oublie?error=missing");
  }

  const resetRateLimit = await enforceRateLimits([
    {
      action: "auth:reset-password:ip",
      limit: 5,
      windowMs: 30 * 60 * 1000
    },
    {
      action: "auth:reset-password:email",
      keyParts: [email],
      limit: 3,
      windowMs: 30 * 60 * 1000
    }
  ]);

  if (!resetRateLimit.allowed) {
    redirect(
      getRateLimitRedirect(
        "/connexion/mot-de-passe-oublie",
        resetRateLimit.retryAfterSeconds
      )
    );
  }

  const authClient = getSupabaseAuthClient();

  if (!authClient) {
    redirect("/connexion/mot-de-passe-oublie?error=unavailable");
  }

  const origin = await getRequestOrigin();

  await authClient.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/connexion/reinitialiser`
  });

  redirect("/connexion/mot-de-passe-oublie?sent=1");
}

export async function continueWithGoogle() {
  redirect("/connexion/google");
}

export async function signOut() {
  await clearSession();
  redirect("/connexion?loggedOut=1");
}
