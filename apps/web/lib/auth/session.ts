import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  AUTH_COOKIE_NAME,
  decodeSessionCookie,
  encodeSessionCookie,
  getAuthCookieOptions,
  getDashboardPath,
  type AppRole,
  type UserSession
} from "@/lib/auth/shared";
import { findAppUserByIdentity } from "@/lib/auth/account";
import { getSupabaseWriteClient } from "@/lib/supabase/server";

export const getCurrentSession = cache(async function getCurrentSession() {
  const cookieStore = await cookies();

  return decodeSessionCookie(cookieStore.get(AUTH_COOKIE_NAME)?.value);
});

export async function createSession(input: {
  role: AppRole;
  fullName: string;
  phone: string;
  email?: string | null;
  avatarUrl?: string | null;
  id?: string;
  sessionVersion?: number;
}) {
  const cookieStore = await cookies();
  const session: UserSession = {
    id: input.id ?? `${input.role}-${Date.now()}`,
    role: input.role,
    fullName: input.fullName,
    phone: input.phone,
    email: input.email ?? null,
    avatarUrl: input.avatarUrl ?? null,
    sessionVersion: input.sessionVersion
  };

  cookieStore.set(
    AUTH_COOKIE_NAME,
    await encodeSessionCookie(session),
    getAuthCookieOptions()
  );

  return session;
}

export async function updateSession(
  input: Partial<Pick<UserSession, "fullName" | "phone" | "email" | "avatarUrl">>
) {
  const cookieStore = await cookies();
  const currentSession = await decodeSessionCookie(cookieStore.get(AUTH_COOKIE_NAME)?.value);

  if (!currentSession) {
    return null;
  }

  const nextSession: UserSession = {
    ...currentSession,
    fullName: input.fullName ?? currentSession.fullName,
    phone: input.phone ?? currentSession.phone,
    email: input.email ?? currentSession.email,
    avatarUrl: input.avatarUrl ?? currentSession.avatarUrl ?? null
  };

  cookieStore.set(
    AUTH_COOKIE_NAME,
    await encodeSessionCookie(nextSession),
    getAuthCookieOptions()
  );

  return nextSession;
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
}

export async function requireSession() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/connexion");
  }

  const supabase = getSupabaseWriteClient();

  if (supabase) {
    const userRow = await findAppUserByIdentity({
      userId: session.id,
      email: session.email,
      phone: session.phone
    });
    const error = null;

    if (!error && userRow) {
      const accountUser = userRow as {
        id: string;
        status: "active" | "pending" | "suspended";
        session_version: number;
        phone: string;
        email: string | null;
      };

      const sessionVersion = session.sessionVersion ?? 1;

      if (accountUser.status === "suspended") {
        redirect("/connexion?disabled=1");
      }

      if (accountUser.session_version !== sessionVersion) {
        redirect("/connexion?revoked=1");
      }

      if (
        accountUser.id !== session.id ||
        accountUser.phone !== session.phone ||
        accountUser.email !== (session.email ?? null)
      ) {
        await updateSession({
          phone: accountUser.phone,
          email: accountUser.email
        });
      }
    }
  }

  return session;
}

export async function requireRole(role: AppRole) {
  const session = await requireSession();

  if (session.role !== role && role === "seller") {
    redirect(`/connexion?required=${role}&current=${session.role}`);
  }

  return session;
}

export function getRoleRedirect(role: AppRole) {
  return getDashboardPath(role);
}
