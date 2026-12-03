import { Router } from "express";
import { HttpError } from "../lib/HttpError.js";
import { getSupabase } from "../lib/supabase.js";
import { parseId, parseQuestBody, parseQuestQuery } from "../lib/validation.js";

// A Router is a mini app holding only the quest routes. app.ts mounts it at
// "/quests", so "/" here means "/quests" and "/:id" means "/quests/:id".
export const questsRouter = Router();

// None of these handlers use try/catch. That is safe because of Express 5:
// when an async handler throws (or its promise rejects), Express 5 passes the
// error to our error handler automatically. Express 4 did NOT do this, and the
// request would hang unless we caught the error and called next(error) ourselves.

// Supabase does not throw when a query fails; it returns { data, error }.
// So after every call we check error ourselves and throw a plain Error. The
// error handler turns a plain Error into a vague 500 for the client and logs
// the real cause (passed as "cause") on the server, so the database's message
// never reaches the client.

// GET /quests: list quests, with optional filters, sorting and a limit.
questsRouter.get("/", async (req, res) => {
  const filters = parseQuestQuery(req.query);

  // The query is only built here; nothing is sent to the database until we
  // await it below. That lets us add each filter only when the client asked for it.
  let query = getSupabase().from("quests").select();
  if (filters.status !== undefined) {
    query = query.eq("status", filters.status);
  }
  if (filters.difficulty !== undefined) {
    query = query.eq("difficulty", filters.difficulty);
  }
  // Compare to undefined, not truthiness: min_reward=0 is a real filter value.
  if (filters.min_reward !== undefined) {
    query = query.gte("reward_gold", filters.min_reward);
  }

  const { data, error } = await query
    .order(filters.sort, { ascending: filters.order === "asc" })
    .limit(filters.limit);
  if (error) {
    throw new Error("Failed to list quests", { cause: error });
  }

  res.status(200).json(data);
});

// GET /quests/:id: one quest.
questsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);

  // maybeSingle() gives data = null when no row matches. single() would treat
  // zero rows as an error, and we could not tell that apart from a real failure.
  const { data, error } = await getSupabase()
    .from("quests")
    .select()
    .eq("id", id)
    .maybeSingle();
  if (error) {
    throw new Error(`Failed to read quest ${id}`, { cause: error });
  }
  if (data === null) {
    throw new HttpError(404, `Quest ${id} not found`);
  }

  res.status(200).json(data);
});

// POST /quests: create a quest.
questsRouter.post("/", async (req, res) => {
  const quest = parseQuestBody(req.body, "create");

  // Without .select() an insert returns no data. .single() gives us the one
  // new row as an object instead of an array holding one row.
  const { data, error } = await getSupabase()
    .from("quests")
    .insert(quest)
    .select()
    .single();
  if (error) {
    throw new Error("Failed to create quest", { cause: error });
  }

  // REST convention for 201: the Location header says where the new quest lives.
  res.location(`/quests/${data.id}`);
  res.status(201).json(data);
});

// PUT /quests/:id: replace a quest with a full new version.
questsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const quest = parseQuestBody(req.body, "replace");

  // .select() makes Supabase return the updated rows as an array.
  const { data, error } = await getSupabase()
    .from("quests")
    .update(quest)
    .eq("id", id)
    .select();
  if (error) {
    throw new Error(`Failed to update quest ${id}`, { cause: error });
  }
  // Updating a missing id is not an error to the database; it just changes
  // zero rows. An empty array is how we know the quest doesn't exist.
  if (data.length === 0) {
    throw new HttpError(404, `Quest ${id} not found`);
  }

  res.status(200).json(data[0]);
});

// DELETE /quests/:id: remove a quest.
questsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);

  // Same idea as PUT: .select("id") returns the deleted rows, so an empty
  // array means there was nothing to delete. We only ask for the id because
  // we don't send the row back anyway.
  const { data, error } = await getSupabase()
    .from("quests")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) {
    throw new Error(`Failed to delete quest ${id}`, { cause: error });
  }
  if (data.length === 0) {
    throw new HttpError(404, `Quest ${id} not found`);
  }

  // 204 means "done, nothing to send back", so end() sends no body at all.
  res.status(204).end();
});
