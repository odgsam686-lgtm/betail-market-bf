export const AUTH_COOKIE_NAME = "betail-market-bf-session";
export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export type AppRole = "buyer" | "seller";

export type UserSession = {
  id: string;
  role: AppRole;
  fullName: string;
  phone: string;
  email?: string | null;
  avatarUrl?: string | null;
  sessionVersion?: number;
};

export function getRoleLabel(role: AppRole) {
  return role === "buyer" ? "Acheteur" : "Vendeur";
}

export function getDashboardPath(role: AppRole) {
  void role;
  return "/dashboard";
}

export function getSessionContactLabel(session: Pick<UserSession, "phone" | "email">) {
  if (session.phone && !session.phone.startsWith("zeta-")) {
    return session.phone;
  }

  return session.email ?? session.phone;
}

function isValidSession(session: unknown): session is UserSession {
  if (!session || typeof session !== "object") {
    return false;
  }

  const candidate = session as Partial<UserSession>;

  return (
    typeof candidate.id === "string" &&
    candidate.id.trim().length > 0 &&
    (candidate.role === "buyer" || candidate.role === "seller") &&
    typeof candidate.fullName === "string" &&
    candidate.fullName.trim().length > 0 &&
    typeof candidate.phone === "string" &&
    candidate.phone.trim().length > 0
  );
}

function getSessionSecret() {
  const explicitSecret = process.env.ZETA_SESSION_SECRET?.trim();

  if (explicitSecret) {
    return explicitSecret;
  }

  if (process.env.NODE_ENV !== "production") {
    return "zeta-local-session-secret";
  }

  return null;
}

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlToBytes(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(`${normalized}${padding}`);

  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function importSessionSigningKey() {
  const secret = getSessionSecret();

  if (!secret) {
    return null;
  }

  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function encodeSessionCookie(session: UserSession) {
  const signingKey = await importSessionSigningKey();

  if (!signingKey) {
    throw new Error("missing_session_secret");
  }

  const payload = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify(session))
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    signingKey,
    new TextEncoder().encode(payload)
  );

  return `${payload}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

export async function decodeSessionCookie(value?: string | null) {
  if (!value) {
    return null;
  }

  const [payload, signature] = value.split(".");

  if (payload && signature) {
    try {
      const signingKey = await importSessionSigningKey();

      if (!signingKey) {
        return null;
      }

      const isValidSignature = await crypto.subtle.verify(
        "HMAC",
        signingKey,
        base64UrlToBytes(signature),
        new TextEncoder().encode(payload)
      );

      if (!isValidSignature) {
        return null;
      }

      const parsed = JSON.parse(
        new TextDecoder().decode(base64UrlToBytes(payload))
      ) as unknown;

      return isValidSession(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as unknown;
    return isValidSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE,
    priority: "high" as const
  };
}

export function sanitizeInternalPath(path: string | null | undefined, fallback: string) {
  const candidate = (path ?? "").trim();

  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\n")) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, "https://zeta.local");

    if (parsed.origin !== "https://zeta.local") {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
