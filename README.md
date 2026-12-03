# Quest Board API

A REST API for a fantasy quest board, built for CSC 436 Project 4. Quests live in a Supabase Postgres table and are exposed over HTTP with full CRUD — list, read, create, update, delete. Written in TypeScript with Express 5 as an ES module project, deployed on Vercel.

## Live URL

https://quest-board-api-nu.vercel.app

## Free-tier wake-up delay

Both the database and the API run on free tiers. The Supabase project pauses
after about a week without activity, and Vercel runs this as a serverless
function that cold-starts when idle. So the first request after a quiet period
can take several seconds, or fail while the database wakes up. Send it again and
it responds normally. Subsequent requests are fast.

## Stack

- Express 5 in ES modules
- TypeScript, with types generated from the database by Supabase
- Supabase Postgres
- Deployed on Vercel

## Run locally

Requires Node 24.

```bash
npm install
cp .env.example .env   # then fill in your Supabase URL and service key
npm run dev
```

The database schema lives in `supabase/migrations/20261202000000_create_quests.sql`. It has to be run once in the Supabase SQL Editor (SQL Editor → New query → paste the file → Run) before the API will work, because that is what creates the `quests` table. It also inserts three starter quests.

The server listens on http://localhost:3000. TypeScript compiles on startup, so the "listening" line takes a few seconds to appear.

A ready-made set of example requests is in `requests.http` (VS Code REST Client format).

## Endpoints

| Method | Path          | Success status |
| ------ | ------------- | -------------- |
| GET    | `/quests`     | 200            |
| GET    | `/quests/:id` | 200            |
| POST   | `/quests`     | 201            |
| PUT    | `/quests/:id` | 200            |
| DELETE | `/quests/:id` | 204            |

`GET /` also answers `{ "name": "Quest Board API", "status": "ok" }` as a simple status check.

### The quest object

Every endpoint that returns a quest returns these fields:

| Field         | Type                                   | Notes                                    |
| ------------- | -------------------------------------- | ---------------------------------------- |
| `id`          | number                                 | Set by the database                      |
| `title`       | string                                 |                                          |
| `description` | string or null                         |                                          |
| `difficulty`  | `"easy"` \| `"medium"` \| `"hard"`     |                                          |
| `reward_gold` | number                                 | Whole number                             |
| `status`      | `"open"` \| `"claimed"` \| `"completed"` |                                        |
| `claimed_by`  | string or null                         |                                          |
| `created_at`  | string                                 | Timestamp set by the database            |
| `updated_at`  | string                                 | Timestamp set by the database            |

### Request body fields (POST and PUT)

Only these fields are accepted. Any other field is rejected with a 400 that names it. `id`, `created_at` and `updated_at` cannot be sent.

| Field         | Rules                                                                 | POST     | PUT                |
| ------------- | --------------------------------------------------------------------- | -------- | ------------------ |
| `title`       | string, trimmed, 1–100 characters after trimming (the trimmed value is stored) | required | required |
| `description` | string of at most 500 characters, or `null`                           | optional, `null` if omitted | optional, `null` if omitted |
| `difficulty`  | `easy`, `medium` or `hard`                                            | optional, defaults to `easy` | required |
| `reward_gold` | whole number from 0 to 2147483647 (a string like `"25"` is rejected)  | optional, defaults to `0` | required |
| `status`      | `open`, `claimed` or `completed`                                      | optional, defaults to `open` | required |
| `claimed_by`  | string of at most 100 characters, or `null`                           | optional, `null` if omitted | optional, `null` if omitted |

On POST, an omitted field is not sent to the database, so the column default from `supabase/migrations/20261202000000_create_quests.sql` applies: `difficulty` is `easy`, `reward_gold` is `0`, `status` is `open`, and `description` and `claimed_by` have no default so they are `null`. PUT replaces the whole quest, which is why it requires every field that has a default on create.

`created_at` and `updated_at` are maintained by the database. `updated_at` is set to the current time by a database trigger on every update, so it changes whenever a quest is replaced with PUT.

---

### GET /quests

Lists quests. All query parameters are optional. Unknown query parameters are ignored.

| Parameter    | Allowed values                              | Default      |
| ------------ | ------------------------------------------- | ------------ |
| `status`     | `open`, `claimed`, `completed`              | no filter    |
| `difficulty` | `easy`, `medium`, `hard`                    | no filter    |
| `min_reward` | whole number from 0 to 2147483647           | no filter    |
| `sort`       | `created_at`, `reward_gold`, `title`        | `created_at` |
| `order`      | `asc`, `desc`                               | `desc`       |
| `limit`      | whole number from 1 to 100                  | `50`         |

`status` and `difficulty` match exactly, and `min_reward` keeps quests whose `reward_gold` is greater than or equal to the value. Giving the same parameter twice (for example `?status=open&status=claimed`) is a 400.

**Request body:** none.

```bash
curl "https://quest-board-api-nu.vercel.app/quests?status=open&sort=reward_gold&order=desc&limit=10"
```

**Example response** (`200`, an array; empty `[]` if nothing matches):

```json
[
  {
    "id": 2,
    "title": "Slay the Cave Troll",
    "description": "A troll has taken over the old mine.",
    "difficulty": "hard",
    "reward_gold": 500,
    "status": "open",
    "claimed_by": null,
    "created_at": "2026-12-01T18:22:41.512+00:00",
    "updated_at": "2026-12-01T18:22:41.512+00:00"
  }
]
```

**Status codes**

| Code | Cause                                                           |
| ---- | --------------------------------------------------------------- |
| 200  | Success                                                         |
| 400  | A query parameter has a disallowed value or is repeated         |
| 500  | Unexpected server or database error                             |

---

### GET /quests/:id

Returns one quest.

**Request body:** none.

```bash
curl https://quest-board-api-nu.vercel.app/quests/2
```

**Example response** (`200`):

```json
{
  "id": 2,
  "title": "Slay the Cave Troll",
  "description": "A troll has taken over the old mine.",
  "difficulty": "hard",
  "reward_gold": 500,
  "status": "open",
  "claimed_by": null,
  "created_at": "2026-12-01T18:22:41.512+00:00",
  "updated_at": "2026-12-01T18:22:41.512+00:00"
}
```

**Status codes**

| Code | Cause                                                         |
| ---- | ------------------------------------------------------------- |
| 200  | Success                                                       |
| 400  | `:id` is not a positive whole number (`abc`, `-1`, `0`, `1.5`) |
| 404  | No quest has that id                                          |
| 500  | Unexpected server or database error                           |

---

### POST /quests

Creates a quest. Only `title` is required; see the body table above.

```bash
curl -X POST https://quest-board-api-nu.vercel.app/quests \
  -H "Content-Type: application/json" \
  -d '{"title": "Deliver the Royal Letter", "difficulty": "easy", "reward_gold": 25}'
```

**Example response** (`201`, with a `Location: /quests/7` header pointing at the new quest):

```json
{
  "id": 7,
  "title": "Deliver the Royal Letter",
  "description": null,
  "difficulty": "easy",
  "reward_gold": 25,
  "status": "open",
  "claimed_by": null,
  "created_at": "2026-12-02T09:14:03.201+00:00",
  "updated_at": "2026-12-02T09:14:03.201+00:00"
}
```

**Status codes**

| Code | Cause                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------- |
| 201  | Quest created                                                                                           |
| 400  | Body is not valid JSON, is not a JSON object, has an unknown field, is missing `title`, or has an invalid value |
| 500  | Unexpected server or database error                                                                     |

---

### PUT /quests/:id

Replaces a quest. `title`, `difficulty`, `reward_gold` and `status` are all required. `description` and `claimed_by` become `null` if omitted.

```bash
curl -X PUT https://quest-board-api-nu.vercel.app/quests/7 \
  -H "Content-Type: application/json" \
  -d '{"title": "Deliver the Royal Letter", "difficulty": "easy", "reward_gold": 40, "status": "claimed", "claimed_by": "Aria"}'
```

**Example response** (`200`, the updated quest). Note that `updated_at` is later than `created_at`: the database sets it, not the API.

```json
{
  "id": 7,
  "title": "Deliver the Royal Letter",
  "description": null,
  "difficulty": "easy",
  "reward_gold": 40,
  "status": "claimed",
  "claimed_by": "Aria",
  "created_at": "2026-12-02T09:14:03.201+00:00",
  "updated_at": "2026-12-02T09:20:47.866+00:00"
}
```

**Status codes**

| Code | Cause                                                                                              |
| ---- | -------------------------------------------------------------------------------------------------- |
| 200  | Quest replaced                                                                                     |
| 400  | `:id` is invalid, or the body is not valid JSON, has an unknown field, is missing a required field, or has an invalid value |
| 404  | No quest has that id                                                                               |
| 500  | Unexpected server or database error                                                                |

---

### DELETE /quests/:id

Deletes a quest.

**Request body:** none.

```bash
curl -X DELETE https://quest-board-api-nu.vercel.app/quests/7
```

**Example response:** `204` with an empty body.

**Status codes**

| Code | Cause                                      |
| ---- | ------------------------------------------ |
| 204  | Quest deleted (empty body)                 |
| 400  | `:id` is not a positive whole number       |
| 404  | No quest has that id                       |
| 500  | Unexpected server or database error        |

## Errors

Every error, from any endpoint, is JSON in this one shape. It is produced by a single centralized error handler, so clients never receive HTML or a stack trace. `details` is only present when there are specific problems to list.

```json
{
  "error": {
    "status": 400,
    "message": "Invalid quest body",
    "details": [
      "unknown field \"titel\" (allowed: title, description, difficulty, reward_gold, status, claimed_by)",
      "difficulty must be one of: easy, medium, hard",
      "reward_gold must be a whole number from 0 to 2147483647"
    ]
  }
}
```

All problems with a request are collected and reported together, so a client can fix everything in one go.

| Status | Triggered by                                                                                          |
| ------ | ----------------------------------------------------------------------------------------------------- |
| 400    | Bad input: invalid id, invalid body or query value, unknown body field, or a body that is not valid JSON or is over 100kb |
| 404    | No quest with that id, or no route matches the URL                                                    |
| 500    | Unexpected error. The message is always the generic "Something went wrong on the server"; the real cause is only written to the server log |

## Database

The full schema is in [`supabase/migrations/20261202000000_create_quests.sql`](supabase/migrations/20261202000000_create_quests.sql). It creates the two enum types, the `quests` table with its defaults and check constraints, the trigger that keeps `updated_at` current, and three starter quests.

The migration enables row level security on `quests` and adds no policies. The API uses the service key, which bypasses row level security, while the public anon key cannot read or write the table at all.
