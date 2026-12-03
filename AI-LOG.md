# AI Usage Log

## Entry 1 - Project setup (Dec 2)
Tool: Claude Code
Prompt: Asked it to create CLAUDE.md with standing project rules, then scaffold an Express 5 ESM + TypeScript project (package.json, tsconfig, .gitignore, .env.example, src/app.ts).
Result: Scaffold runs locally. GET / returns JSON, unknown routes return a JSON 404.
What I checked: type: module is set, no require() anywhere, .env is git-ignored, app.listen only runs when VERCEL is not set, and the app is exported with export default.
What I caught: it skipped the GET / route, and wrote an app.listen callback with an error parameter plus a comment claiming Node passes startup errors there, which it does not. I had both fixed.
What I learned: git add refuses the whole command if one filename does not exist, so my second commit silently staged nothing until I noticed.

## Entry 2 - Database schema (Dec 2)
Tool: Claude (chat)
Prompt: Asked for a SQL schema for a quests table with enums, check constraints, an updated_at trigger, RLS enabled, and seed rows.
Result: Ran it in the Supabase SQL Editor. Table created with 3 seed rows.
What I checked: RLS is on with no policies, so only the service key can reach the table. The enums are what make the generated TypeScript types exact instead of plain strings.

## Entry 3 - Supabase client (Dec 2)
Tool: Claude Code
Prompt: Asked it to update the npm scripts to load .env, create a lazily-created typed Supabase client in src/lib/supabase.ts using the generated Database type, and write a script to verify the connection.
Result: The check script returned all 3 seeded quests, so the client reaches the real database.
What I checked: the client is created on first call rather than at import time, the service key is never logged, and .env is still git-ignored.
What I learned: supabase gen types reads the live schema, so types have to be regenerated after any schema change or they describe a database that no longer exists.

## Entry 4 - Request logger (Dec 2)
Tool: Claude Code
Prompt: Asked it to add a request logger printing timestamp, method, URL, status and duration, registered before express.json() so it still sees requests with unparseable bodies, plus a 100kb body limit.
Result: One log line per request. Malformed JSON returns 400 with a JSON body.
What I checked: the log line appears for a 404 as well as a 200, and the broken-JSON request returned JSON rather than an HTML stack trace.
What I decided: oversized bodies return 400 rather than the technically correct 413, because the brief specifies a fixed set of status codes that does not include 413.
What I learned: a background server from an earlier run kept answering requests, so I was testing old code without realising. Kill the old server first.

## Note on the README
Claude drafted the README; I reviewed it and will expand the endpoint section myself once the routes exist.

## Entry 5 - CRUD routes and validation (Dec 2)
Tool: Claude Code (Opus)
Prompt: Asked it to build src/lib/validation.ts and src/routes/quests.ts - five CRUD handlers with the status codes my brief requires, validation that collects every problem into one 400 response, enum values read from the generated Constants object rather than hardcoded strings, and no try/catch since Express 5 forwards async rejections to the error handler.
Result: All five routes work against the real Supabase table. Verified 200 on reads, 201 with a Location header on create, 204 with an empty body on delete, 400 with a details array on bad input, and 404 on a deleted row.
What I checked: PUT updated updated_at via the database trigger, DELETE returned no body at all, and a deleted row then returned 404. A single bad POST listed three separate problems in one response.
What it flagged: reward_gold has no upper bound, so a value above the Postgres integer maximum would fail in the database and surface as a 500 rather than a 400. Fixing separately.

## Entry 6 - Bound the integer inputs (Dec 2)
Tool: Claude Code
Prompt: Asked it to cap reward_gold at the Postgres integer maximum so an oversized value returns 400 instead of reaching the database and surfacing as a 500. It then spotted the same gap in the min_reward query filter, and I had it apply the same constant there.
Result: Both now return 400 with a message naming the allowed range.
What I learned: the database enforces its own limits, but a violation there comes back as a 500. Checking the same limit in validation keeps it a 400, because it is the client's mistake, not the server's.

## Entry 7 - Documentation (Dec 2)
Tool: Claude Code
Prompt: Asked it to read the route and validation code and document every endpoint in README.md - method, path, query parameters, body shape, curl example, example response and status codes - plus an error-shape section, and to create a requests.http collection including error cases. Told it to change no source code and not to invent behaviour.
Result: README has a full Endpoints section and requests.http covers every route plus error cases.
What it flagged: the schema only existed in Supabase, not in the repo, so it could not verify the database defaults. I added supabase/migrations/20261202000000_create_quests.sql and had it correct the defaults, the updated_at behaviour and the RLS description from the real SQL.
What I learned: the migration file is the source of truth - the generated TypeScript types and the README both derive from it.

## Entry 8 - Vercel deployment (Dec 2)
Tool: Claude (chat)
Prompt: The first Vercel build failed with TS2688 "Cannot find type definition file for 'node'". Claude identified that tsconfig.json listed "types": ["node"] explicitly, which resolved locally but not in Vercel's build, and supplied a corrected tsconfig without that entry.
Result: Build passed. Verified the live API in production: GET / returns 200, GET /quests reads from Supabase, POST returns 201 with a Location header, DELETE returns 204.
What I checked: the repo was private, so I made it public and confirmed both links load in an incognito window. I also confirmed with git log that my service key never appeared in any commit.
