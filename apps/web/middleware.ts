import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  AUTH_COOKIE_NAME,
  decodeSessionCookie,
  getAuthCookieOptions
} from "@/lib/auth/shared";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProtectedPath =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/commande") ||
    pathname.startsWith("/vendeur");

  if (!isProtectedPath) {
    return NextResponse.next();
  }

  const cookieValue = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = await decodeSessionCookie(cookieValue);

  if (!session) {
    const url = new URL("/connexion", request.url);
    const response = NextResponse.redirect(url);
    response.cookies.set(AUTH_COOKIE_NAME, "", {
      ...getAuthCookieOptions(),
      maxAge: 0
    });
    return response;
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store, no-cache, must-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  response.headers.set("Vary", "Cookie");

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/commande/:path*", "/vendeur/:path*"]
};
