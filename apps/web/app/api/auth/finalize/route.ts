import { NextResponse } from "next/server";

import { ensureAppUserFromAuthIdentity } from "@/lib/auth/account";
import {
  encodeSessionCookie,
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  type AppRole
} from "@/lib/auth/shared";
import { resolveProductPhotoUrl } from "@/lib/supabase/storage";
import { getSupabaseWriteClient } from "@/lib/supabase/server";

type FinalizePayload = {
  email?: string;
  fullName?: string;
  phone?: string | null;
};

export async function POST(request: Request) {
  const payload = (await request.json()) as FinalizePayload;
  const email = payload.email?.trim().toLowerCase();
  const fullName = payload.fullName?.trim() || "Compte Zeta";
  const phone = payload.phone?.trim() || null;

  if (!email) {
    return NextResponse.json({ error: "missing_email" }, { status: 400 });
  }

  const accountUser = await ensureAppUserFromAuthIdentity({
    email,
    fullName,
    phone
  });

  if (!accountUser.user) {
    if (accountUser.error === "phone_conflict") {
      return NextResponse.json({ error: "phone_conflict" }, { status: 409 });
    }

    return NextResponse.json({ error: "account_unavailable" }, { status: 500 });
  }

  const appUser = accountUser.user;

  if (appUser.status === "suspended") {
    return NextResponse.json({ error: "disabled" }, { status: 403 });
  }

  const role: AppRole =
    appUser.role === "seller" || appUser.role === "admin" ? "seller" : "buyer";
  const supabase = getSupabaseWriteClient();
  const { data: sellerProfile } = supabase
    ? await supabase
        .from("seller_profiles")
        .select("avatar_path")
        .eq("user_id", appUser.id)
        .maybeSingle()
    : { data: null };
  const avatarPath =
    sellerProfile && typeof sellerProfile === "object" && "avatar_path" in sellerProfile
      ? (sellerProfile.avatar_path as string | null)
      : null;

  const response = NextResponse.json({
    ok: true,
    redirectTo: "/dashboard"
  });

  response.cookies.set(
    AUTH_COOKIE_NAME,
    await encodeSessionCookie({
      id: appUser.id,
      role,
      fullName: appUser.full_name,
      phone: appUser.phone,
      email: appUser.email,
      avatarUrl: avatarPath ? resolveProductPhotoUrl(avatarPath) : null,
      sessionVersion: appUser.session_version
    }),
    getAuthCookieOptions()
  );
  response.headers.set("Cache-Control", "no-store");

  return response;
}
