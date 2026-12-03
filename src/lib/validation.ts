import { HttpError } from "./HttpError.js";
import { Constants } from "../types/database.types.js";
import type { Enums, Tables, TablesInsert } from "../types/database.types.js";

// Short names for the generated types, so the code below stays readable.
// These come from the database schema, so if the schema changes and we
// regenerate the types, TypeScript will point out every place that breaks.
type QuestInsert = TablesInsert<"quests">;
type QuestStatus = Enums<"quest_status">;
type QuestDifficulty = Enums<"quest_difficulty">;

// The allowed enum values at RUNTIME. Types disappear when the code runs, so we
// need real arrays to check against. Constants is generated from the schema,
// so we never hardcode "easy", "open", and so on ourselves.
const STATUS_VALUES = Constants.public.Enums.quest_status;
const DIFFICULTY_VALUES = Constants.public.Enums.quest_difficulty;

// Fields a client may send in a quest body. "satisfies" makes TypeScript check
// that every name is a real column in the generated insert type, so a typo
// here is a compile error. id, created_at and updated_at are left out on
// purpose: the database sets those, not the client.
const ALLOWED_FIELDS = [
  "title",
  "description",
  "difficulty",
  "reward_gold",
  "status",
  "claimed_by",
] as const satisfies readonly (keyof QuestInsert)[];

// Columns the list can be sorted by, checked against the generated row type.
const SORT_FIELDS = [
  "created_at",
  "reward_gold",
  "title",
] as const satisfies readonly (keyof Tables<"quests">)[];
type SortField = (typeof SORT_FIELDS)[number];

const ORDER_VALUES = ["asc", "desc"] as const;
type SortOrder = (typeof ORDER_VALUES)[number];

// The largest number a Postgres "integer" column can store (2^31 - 1).
const MAX_POSTGRES_INTEGER = 2147483647;

// Only digits, at least one. This rules out "-1", "1.5", "1e3", " 7" and "".
const WHOLE_NUMBER = /^\d+$/;

// The validated filters for GET /quests. Filters the client did not send stay
// undefined; sort, order and limit always have a value thanks to defaults.
export type QuestFilters = {
  status?: QuestStatus;
  difficulty?: QuestDifficulty;
  min_reward?: number;
  sort: SortField;
  order: SortOrder;
  limit: number;
};

// Checks that a value is one of the allowed options. The "value is T" return
// type tells TypeScript that, when this returns true, the value really has
// that type (for example "easy" | "medium" | "hard"), so we can store it.
function isOneOf<T extends string>(
  allowed: readonly T[],
  value: unknown,
): value is T {
  return allowed.some((option) => option === value);
}

// Turns the :id from the URL into a number, or rejects it with a 400.
export function parseId(raw: string): number {
  const id = Number(raw);
  // The regex rejects anything that is not plain digits. "0" passes the regex
  // but is not a valid id, so we also need id > 0. isSafeInteger catches ids
  // so long that JavaScript would round them to a different number.
  if (!WHOLE_NUMBER.test(raw) || id <= 0 || !Number.isSafeInteger(id)) {
    throw new HttpError(400, "Invalid id", [
      "id must be a positive whole number",
    ]);
  }
  return id;
}

// Checks a quest body from POST ("create") or PUT ("replace").
// Every problem goes into a list, and we throw once at the end, so the client
// can fix all of its mistakes in one go instead of one per request.
export function parseQuestBody(
  body: unknown,
  mode: "create" | "replace",
): QuestInsert {
  // typeof null is "object" and so is an array, so both need their own check.
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Request body must be a JSON object", [
      `expected an object with these fields: ${ALLOWED_FIELDS.join(", ")}`,
    ]);
  }

  // We now know it is an object, but not what is inside it, so every value is
  // "unknown" until we check it.
  const input = body as Record<string, unknown>;
  const problems: string[] = [];

  // Reject fields we don't recognise, by name, so a typo like "titel" is
  // reported instead of being silently ignored.
  for (const field of Object.keys(input)) {
    if (!isOneOf(ALLOWED_FIELDS, field)) {
      problems.push(
        `unknown field "${field}" (allowed: ${ALLOWED_FIELDS.join(", ")})`,
      );
    }
  }

  // PUT replaces the whole quest, so it must send every field without a
  // sensible empty value. POST only needs title; the database fills in the rest.
  const isReplace = mode === "replace";

  // title: required in both modes. Trimmed first so "   " counts as empty.
  // We use a local variable because title must exist before we build the object.
  let title = "";
  if (input.title === undefined) {
    problems.push("title is required");
  } else if (typeof input.title !== "string") {
    problems.push("title must be a string");
  } else {
    title = input.title.trim();
    if (title.length < 1 || title.length > 100) {
      problems.push("title must be 1-100 characters (after trimming spaces)");
    }
  }

  // Fields we leave off this object are not sent to the database at all,
  // which is what lets the database defaults apply on create.
  const quest: QuestInsert = { title };

  // Each field is copied into a local constant first. TypeScript remembers the
  // result of a typeof check on a local constant, so after the check it knows
  // the exact type and lets us store the value.
  const description = input.description;
  if (description === undefined) {
    // Omitted on PUT means "no description", because PUT replaces everything.
    if (isReplace) quest.description = null;
  } else if (description === null) {
    quest.description = null;
  } else if (typeof description === "string" && description.length <= 500) {
    quest.description = description;
  } else {
    problems.push("description must be a string of at most 500 characters, or null");
  }

  const difficulty = input.difficulty;
  if (difficulty === undefined) {
    if (isReplace) problems.push("difficulty is required");
  } else if (isOneOf(DIFFICULTY_VALUES, difficulty)) {
    quest.difficulty = difficulty;
  } else {
    problems.push(`difficulty must be one of: ${DIFFICULTY_VALUES.join(", ")}`);
  }

  const rewardGold = input.reward_gold;
  if (rewardGold === undefined) {
    if (isReplace) problems.push("reward_gold is required");
  } else if (
    // The typeof check rejects the string "25"; Number.isInteger rejects 1.5.
    // 2147483647 is the largest value a Postgres "integer" column can hold.
    // Anything bigger would fail inside the database and come back as a 500,
    // so we catch it here and keep it a 400, because it is the client's mistake.
    typeof rewardGold === "number" &&
    Number.isInteger(rewardGold) &&
    rewardGold >= 0 &&
    rewardGold <= MAX_POSTGRES_INTEGER
  ) {
    quest.reward_gold = rewardGold;
  } else {
    problems.push(
      `reward_gold must be a whole number from 0 to ${MAX_POSTGRES_INTEGER}`,
    );
  }

  const status = input.status;
  if (status === undefined) {
    if (isReplace) problems.push("status is required");
  } else if (isOneOf(STATUS_VALUES, status)) {
    quest.status = status;
  } else {
    problems.push(`status must be one of: ${STATUS_VALUES.join(", ")}`);
  }

  const claimedBy = input.claimed_by;
  if (claimedBy === undefined) {
    if (isReplace) quest.claimed_by = null;
  } else if (claimedBy === null) {
    quest.claimed_by = null;
  } else if (typeof claimedBy === "string" && claimedBy.length <= 100) {
    quest.claimed_by = claimedBy;
  } else {
    problems.push("claimed_by must be a string of at most 100 characters, or null");
  }

  if (problems.length > 0) {
    throw new HttpError(400, "Invalid quest body", problems);
  }
  return quest;
}

// Checks the query string for GET /quests, e.g. ?status=open&sort=title.
// Unknown parameters are ignored, as the spec asks. Like the body, all problems
// are collected and reported together.
export function parseQuestQuery(query: Record<string, unknown>): QuestFilters {
  const problems: string[] = [];

  // Reads one parameter as a single string. If the client repeats a parameter
  // (?status=open&status=claimed), Express gives us an array, which we can't
  // use as one filter, so we report it instead of guessing which one they meant.
  function readParam(name: string): string | undefined {
    const value = query[name];
    if (value === undefined || typeof value === "string") {
      return value;
    }
    problems.push(`${name} must be given only once`);
    return undefined;
  }

  // Defaults apply when a parameter is missing.
  const filters: QuestFilters = { sort: "created_at", order: "desc", limit: 50 };

  const status = readParam("status");
  if (status !== undefined) {
    if (isOneOf(STATUS_VALUES, status)) {
      filters.status = status;
    } else {
      problems.push(`status must be one of: ${STATUS_VALUES.join(", ")}`);
    }
  }

  const difficulty = readParam("difficulty");
  if (difficulty !== undefined) {
    if (isOneOf(DIFFICULTY_VALUES, difficulty)) {
      filters.difficulty = difficulty;
    } else {
      problems.push(`difficulty must be one of: ${DIFFICULTY_VALUES.join(", ")}`);
    }
  }

  // Query values are always text, so we check the digits with the regex
  // before turning them into a number.
  const minReward = readParam("min_reward");
  if (minReward !== undefined) {
    const minRewardNumber = Number(minReward);
    // Same cap as reward_gold: it is compared against an integer column, so a
    // bigger number would make the database error and become a 500 instead of a 400.
    if (WHOLE_NUMBER.test(minReward) && minRewardNumber <= MAX_POSTGRES_INTEGER) {
      filters.min_reward = minRewardNumber;
    } else {
      problems.push(
        `min_reward must be a whole number from 0 to ${MAX_POSTGRES_INTEGER}`,
      );
    }
  }

  const sort = readParam("sort");
  if (sort !== undefined) {
    if (isOneOf(SORT_FIELDS, sort)) {
      filters.sort = sort;
    } else {
      problems.push(`sort must be one of: ${SORT_FIELDS.join(", ")}`);
    }
  }

  const order = readParam("order");
  if (order !== undefined) {
    if (isOneOf(ORDER_VALUES, order)) {
      filters.order = order;
    } else {
      problems.push(`order must be one of: ${ORDER_VALUES.join(", ")}`);
    }
  }

  const limit = readParam("limit");
  if (limit !== undefined) {
    const limitNumber = Number(limit);
    if (WHOLE_NUMBER.test(limit) && limitNumber >= 1 && limitNumber <= 100) {
      filters.limit = limitNumber;
    } else {
      problems.push("limit must be a whole number from 1 to 100");
    }
  }

  if (problems.length > 0) {
    throw new HttpError(400, "Invalid query parameters", problems);
  }
  return filters;
}
