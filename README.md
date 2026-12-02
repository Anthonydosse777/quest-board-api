# Quest Board API

A REST API for a fantasy quest board, built for CSC 436 Project 4. Quests live in a Supabase Postgres table and are exposed over HTTP with full CRUD — list, read, create, update, delete. Written in TypeScript with Express 5 as an ES module project, deployed on Vercel.

## Run locally

Requires Node 24.

```bash
npm install
cp .env.example .env   # then fill in your Supabase URL and service key
npm run dev
```

The server listens on http://localhost:3000. TypeScript compiles on startup, so the "listening" line takes a few seconds to appear.

## Live URL

TBD — added after deployment.
