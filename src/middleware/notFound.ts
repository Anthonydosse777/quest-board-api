import type { Request, Response } from "express";
import { HttpError } from "../lib/HttpError.js";

// Runs when no route matched. By default Express would reply with an HTML page,
// so we throw instead and let the error handler reply with JSON.
export function notFound(req: Request, res: Response) {
  throw new HttpError(404, `Route not found: ${req.method} ${req.path}`);
}
