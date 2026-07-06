const SUPABASE_URL = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY?.trim();
const TABLE_NAME = process.env.SUPABASE_KEEPALIVE_TABLE?.trim() || "products";
const INTERVAL_MS = 48 * 60 * 60 * 1000;

const args = new Set(process.argv.slice(2));
const runLoop = args.has("--loop");

function timestamp() {
  return new Date().toISOString();
}

function stringifyPayload(payload) {
  if (payload == null) {
    return "";
  }

  if (typeof payload === "string") {
    return payload;
  }

  try {
    return JSON.stringify(payload);
  } catch {
    return String(payload);
  }
}

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error(`[${timestamp()}] Missing SUPABASE_URL or SUPABASE_ANON_KEY.`);
  process.exit(1);
}

async function pingSupabase() {
  const startedAt = Date.now();
  const now = timestamp();

  try {
    const endpoint = new URL(`/rest/v1/${TABLE_NAME}`, SUPABASE_URL);
    endpoint.searchParams.set("select", "id");
    endpoint.searchParams.set("limit", "1");

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: "application/json"
      }
    });

    const rawBody = await response.text();
    let parsedBody = rawBody;

    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        parsedBody = rawBody;
      }
    }

    if (!response.ok) {
      const details = stringifyPayload(parsedBody);
      throw new Error(`HTTP ${response.status} ${response.statusText}${details ? ` - ${details}` : ""}`);
    }

    const elapsedMs = Date.now() - startedAt;
    const rows = Array.isArray(parsedBody) ? parsedBody.length : 0;

    console.log(`[${now}] OK keep-alive on "${TABLE_NAME}" (${rows} row sample) in ${elapsedMs}ms`);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : stringifyPayload(error);
    console.error(`[${now}] Supabase keep-alive failed on "${TABLE_NAME}": ${message}`);
    process.exitCode = 1;
  }
}

await pingSupabase();

if (runLoop) {
  console.log(`[${timestamp()}] Loop mode enabled. Next ping in 48 hours.`);
  setInterval(() => {
    void pingSupabase();
  }, INTERVAL_MS);
}
