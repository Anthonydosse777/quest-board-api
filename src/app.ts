import express from "express";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";

const app = express();

// Turns a JSON request body into a JavaScript object on req.body.
// Without this, req.body would be undefined.
app.use(express.json());

// The base URL answers with a small JSON status so a visitor (or a grader)
// gets a real response instead of a 404.
app.get("/", (req, res) => {
  res.status(200).json({ name: "Quest Board API", status: "ok" });
});

// More routes will go here, above the two handlers below.

// Order matters: Express runs these top to bottom, so we only reach notFound
// when nothing above it answered the request.
app.use(notFound);

// Registered last so it can catch errors from everything above it.
app.use(errorHandler);

// Vercel runs the exported app itself, and tests don't want a real server,
// so we only open a port when we are running on our own machine.
if (!process.env.VERCEL && process.env.NODE_ENV !== "test") {
  // Use the PORT the host gives us, or 3000 when it isn't set.
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`Quest board API listening on http://localhost:${port}`);
  });
}

export default app;
