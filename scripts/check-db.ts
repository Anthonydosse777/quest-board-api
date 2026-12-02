import { getSupabase } from "../src/lib/supabase.js";

// TEMPORARY: proves the database connection works by reading every quest.
const { data, error } = await getSupabase().from("quests").select("*");

if (error) {
  console.error("Query failed:", error.message);
  process.exit(1);
}

console.log(`Rows returned: ${data.length}`);
for (const quest of data) {
  console.log(`- ${quest.title}`);
}
