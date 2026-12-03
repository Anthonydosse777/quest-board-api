import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/HttpError.js";

// The ONLY place that sends error responses, so every error has the same shape.
// Express knows this is an error handler because it has exactly four parameters,
// so "next" must stay even when we rarely use it.
export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  // If a response is already partly sent, we can't send a second one.
  // Express's built-in handler will close the connection.
  if (res.headersSent) {
    next(error);
    return;
  }

  // Assume the worst: an unexpected error gets a vague message,
  // so we never leak internal details to the client.
  let status = 500;
  let message = "Something went wrong on the server";
  let details: string[] | undefined;

  if (error instanceof HttpError) {
    // We threw this on purpose, so its message is safe to show.
    status = error.status;
    message = error.message;
    details = error.details;
  } else if (isBadRequestBody(error)) {
    // express.json() failed to read the body: that is the client's mistake.
    // We use 400 for all of these so the API only uses the status codes we chose.
    status = 400;
    if (error.type === "entity.parse.failed") {
      message = "Request body is not valid JSON";
    } else if (error.type === "entity.too.large") {
      message = "Request body is too large (limit is 100kb)";
    } else {
      message = "Request body could not be read";
    }
  } else {
    // Log the real error for us; the client only sees the vague message.
    console.error(error);
  }

  // JSON leaves out keys that are undefined, so "details" only appears when we have some.
  res.status(status).json({ error: { status, message, details } });
}

// express.json() marks its errors with a "type" and a 4xx status
// (broken JSON, body too large, and so on).
// The "error is ..." return type tells TypeScript that when this returns true,
// the error has a "type" we can read afterwards.
function isBadRequestBody(
  error: unknown,
): error is Error & { type: unknown; status: number } {
  return (
    error instanceof Error &&
    "type" in error &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status < 500
  );
}
