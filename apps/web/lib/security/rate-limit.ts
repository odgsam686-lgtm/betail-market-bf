import "server-only";

import { headers } from "next/headers";

import { getSupabaseWriteClient } from "@/lib/supabase/server";

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

type RateLimitRule = {
  action: string;
  keyParts?: string[];
  limit: number;
  windowMs: number;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

type RateLimitFingerprint = {
  action: string;
  identityHash: string;
  ip: string;
  keyParts: string[];
  scopeHash: string;
  subjectHash: string;
  userAgent: string;
};

type SupabaseRateLimitRow = {
  allowed: boolean | null;
  remaining: number | null;
  retry_after_seconds: number | null;
};

const RATE_LIMIT_STORE_KEY = "__zetaRateLimitStore";

function getRateLimitStore() {
  const globalStore = globalThis as typeof globalThis & {
    [RATE_LIMIT_STORE_KEY]?: Map<string, RateLimitBucket>;
  };

  if (!globalStore[RATE_LIMIT_STORE_KEY]) {
    globalStore[RATE_LIMIT_STORE_KEY] = new Map<string, RateLimitBucket>();
  }

  return globalStore[RATE_LIMIT_STORE_KEY];
}

function normalizePart(value?: string | null) {
  return (value ?? "").trim().toLowerCase();
}

function extractRequestIp(requestHeaders: Headers) {
  const forwardedFor = requestHeaders.get("x-forwarded-for");

  if (forwardedFor) {
    const firstIp = forwardedFor
      .split(",")
      .map((part) => part.trim())
      .find(Boolean);

    if (firstIp) {
      return firstIp;
    }
  }

  return (
    requestHeaders.get("cf-connecting-ip") ??
    requestHeaders.get("x-real-ip") ??
    "unknown-ip"
  );
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function buildRateLimitFingerprint(
  rule: RateLimitRule
): Promise<RateLimitFingerprint> {
  const requestHeaders = await headers();
  const ip = normalizePart(extractRequestIp(requestHeaders));
  const userAgent = normalizePart(requestHeaders.get("user-agent"));
  const keyParts = (rule.keyParts ?? []).map((part) => normalizePart(part));
  const identitySource = keyParts.filter(Boolean);
  const identityHash = await sha256Hex(
    [rule.action, ...(identitySource.length > 0 ? identitySource : ["anonymous"])]
      .join("|")
  );
  const scopeHash = await sha256Hex([rule.action, ip || "unknown-ip"].join("|"));
  const subjectHash = await sha256Hex(
    [rule.action, scopeHash, identityHash].join("|")
  );

  return {
    action: rule.action,
    identityHash,
    ip: ip || "unknown-ip",
    keyParts,
    scopeHash,
    subjectHash,
    userAgent: userAgent || "unknown-agent"
  };
}

function cleanupExpiredBuckets(store: Map<string, RateLimitBucket>, now: number) {
  if (store.size < 500) {
    return;
  }

  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
}

async function logBlockedAttempt(
  fingerprint: RateLimitFingerprint,
  rule: RateLimitRule,
  retryAfterSeconds: number
) {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    console.warn("[rate-limit] blocked attempt", {
      action: fingerprint.action,
      ip: fingerprint.ip,
      retryAfterSeconds
    });
    return;
  }

  try {
    await supabase.from("security_rate_limit_events").insert({
      action: fingerprint.action,
      blocked: true,
      identity_hash: fingerprint.identityHash,
      ip_address: fingerprint.ip,
      key_parts: fingerprint.keyParts,
      limit_count: rule.limit,
      retry_after_seconds: retryAfterSeconds,
      scope_hash: fingerprint.scopeHash,
      subject_hash: fingerprint.subjectHash,
      user_agent: fingerprint.userAgent,
      window_ms: rule.windowMs
    });
  } catch (error) {
    console.warn("[rate-limit] unable to log blocked attempt", error);
  }
}

async function consumeDistributedRateLimit(
  rule: RateLimitRule,
  fingerprint: RateLimitFingerprint
): Promise<RateLimitResult | null> {
  const supabase = getSupabaseWriteClient();

  if (!supabase) {
    return null;
  }

  try {
    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_action: fingerprint.action,
      p_identity_hash: fingerprint.identityHash,
      p_limit_count: rule.limit,
      p_scope_hash: fingerprint.scopeHash,
      p_subject_hash: fingerprint.subjectHash,
      p_window_ms: rule.windowMs
    });

    if (error) {
      console.warn("[rate-limit] supabase rpc failed", error);
      return null;
    }

    const row = Array.isArray(data) ? (data[0] as SupabaseRateLimitRow | undefined) : undefined;

    if (!row) {
      return null;
    }

    const result = {
      allowed: Boolean(row.allowed),
      remaining: Math.max(row.remaining ?? 0, 0),
      retryAfterSeconds: Math.max(row.retry_after_seconds ?? 0, 0)
    } satisfies RateLimitResult;

    if (!result.allowed) {
      await logBlockedAttempt(fingerprint, rule, result.retryAfterSeconds);
    }

    return result;
  } catch (error) {
    console.warn("[rate-limit] distributed limiter unavailable", error);
    return null;
  }
}

async function consumeMemoryRateLimit(
  rule: RateLimitRule,
  fingerprint: RateLimitFingerprint
): Promise<RateLimitResult> {
  const store = getRateLimitStore();
  const now = Date.now();
  const key = fingerprint.subjectHash;

  cleanupExpiredBuckets(store, now);

  const currentBucket = store.get(key);

  if (!currentBucket || currentBucket.resetAt <= now) {
    store.set(key, {
      count: 1,
      resetAt: now + rule.windowMs
    });

    return {
      allowed: true,
      remaining: Math.max(rule.limit - 1, 0),
      retryAfterSeconds: Math.ceil(rule.windowMs / 1000)
    };
  }

  if (currentBucket.count >= rule.limit) {
    const result = {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((currentBucket.resetAt - now) / 1000)
      )
    } satisfies RateLimitResult;

    await logBlockedAttempt(fingerprint, rule, result.retryAfterSeconds);
    return result;
  }

  currentBucket.count += 1;
  store.set(key, currentBucket);

  return {
    allowed: true,
    remaining: Math.max(rule.limit - currentBucket.count, 0),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((currentBucket.resetAt - now) / 1000)
    )
  };
}

export async function consumeRateLimit(rule: RateLimitRule): Promise<RateLimitResult> {
  const fingerprint = await buildRateLimitFingerprint(rule);
  const distributedResult = await consumeDistributedRateLimit(rule, fingerprint);

  if (distributedResult) {
    return distributedResult;
  }

  return consumeMemoryRateLimit(rule, fingerprint);
}

export async function enforceRateLimits(rules: RateLimitRule[]) {
  for (const rule of rules) {
    const result = await consumeRateLimit(rule);

    if (!result.allowed) {
      return result;
    }
  }

  return {
    allowed: true,
    remaining: 0,
    retryAfterSeconds: 0
  } satisfies RateLimitResult;
}
