import { NextResponse } from "next/server";

import { getReminderRunnerSecret } from "@/lib/reminders/env";
import { dispatchDuePaymentReminders } from "@/lib/reminders/payment-reminders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isAuthorized(request: Request) {
  const secret = getReminderRunnerSecret();

  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  const url = new URL(request.url);
  const headerToken =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  const queryToken = url.searchParams.get("secret")?.trim() ?? "";

  return headerToken === secret || queryToken === secret;
}

async function handleRequest(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, reason: "unauthorized" }, { status: 401 });
  }

  const origin = new URL(request.url).origin;
  const result = await dispatchDuePaymentReminders({ origin });
  return NextResponse.json(result);
}

export async function GET(request: Request) {
  return handleRequest(request);
}

export async function POST(request: Request) {
  return handleRequest(request);
}
