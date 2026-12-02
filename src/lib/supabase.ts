import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../types/database.types.js";

// Holds the client once it has been created, so every request reuses the same one.
let client: SupabaseClient<Database> | undefined;

export function getSupabase(): SupabaseClient<Database> {
  // Already created on an earlier call, so just hand it back.
  if (client) {
    return client;
  }

  // We read the variables here instead of at the top of the file so a missing
  // variable throws during a request. Our error handler then turns it into a
  // JSON 500, instead of the whole server crashing before it can answer anything.
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;

  // Only the variable NAME goes in the message, never the key's value.
  if (!url) {
    throw new Error("Missing environment variable: SUPABASE_URL");
  }
  if (!serviceKey) {
    throw new Error("Missing environment variable: SUPABASE_SERVICE_KEY");
  }

  client = createClient<Database>(url, serviceKey, {
    // This is a backend with no logged-in users, so there is no session to
    // save or refresh. Turning these off avoids pointless background work.
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return client;
}
