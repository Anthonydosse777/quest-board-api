# Quest Board API (CSC 436 Project 4)

A REST API for a quest board. I am learning and must be able to explain every line,
so keep code simple, readable, and commented in plain language (explain WHY, not just what).

## Stack

Express 5, ES modules (`"type": "module"`), TypeScript, `@supabase/supabase-js`, deployed on Vercel.

## Modules

- ESM only: use `import`/`export`. NEVER use `require()` or `module.exports`.
- Relative imports must end in `.js` (e.g. `import x from "./lib/x.js"`) even though the files are `.ts`.

## App entry

- The entry file is `src/app.ts` and it must `export default app`.
- Only call `app.listen` when `process.env.VERCEL` is not set (and `NODE_ENV` is not `"test"`).
- Never use `express.static`.

## Git, secrets, and files I own

- NEVER run `git commit`, `git push`, or any git command that changes history. I do all git myself.
- NEVER create or edit `AI-LOG.md`. I write it myself.
- NEVER create a `.env` file with real values, and never read, print, or ask for secrets.
- Only maintain `.env.example` with placeholder values. Env vars: `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`.
- No secrets anywhere in the repo.

## HTTP status codes

| Code | Use |
| ---- | --- |
| 200 | read / update |
| 201 | create |
| 204 | delete (empty body) |
| 400 | bad input |
| 404 | not found |
| 500 | unexpected error |

## Errors

All errors are JSON in this shape, produced ONLY by one centralized error handler:

```json
{ "error": { "status": 400, "message": "string", "details": ["optional strings"] } }
```

Never send HTML errors or stack traces.

## Code style

- Keep files small and focused. No unused files, dependencies, or starter code. No placeholder text.
- Use real, specific names; no clever tricks, no unnecessary abstractions.

## After finishing each prompt

STOP. List the files created or changed, and list 3-5 concepts from that step that I should be
able to explain in a code walkthrough. Do not start the next step.
