import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL?.trim();
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY?.trim();
const TABLE_NAME = process.env.SUPABASE_KEEPALIVE_TABLE?.trim() || "products";
const INTERVAL_MS = 48 * 60 * 60 * 1000;

const args = new Set(process.argv.slice(2));
const runLoop = args.has("--loop");

function timestamp() {
  return new Date().toISOString();
}

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error(`[${timestamp()}] Missing SUPABASE_URL or SUPABASE_ANON_KEY.`);
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
});

async function pingSupabase() {
  const startedAt = Date.now();
  const now = timestamp();

  try {
    const { count, error } = await supabase.from(TABLE_NAME).select("*", {
      head: true,
      count: "exact"
    });

    if (error) {
      throw error;
    }

    const elapsedMs = Date.now() - startedAt;
    console.log(
      `[${now}] OK keep-alive on "${TABLE_NAME}"` +
        (typeof count === "number" ? ` (${count} rows)` : "") +
        ` in ${elapsedMs}ms`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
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
