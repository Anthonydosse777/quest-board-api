import type { NextFunction, Request, Response } from "express";

// Logs one line per request: timestamp, method, URL, status code, and duration.
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  // hrtime is a monotonic clock: it only moves forward, so the duration stays
  // correct even if the system clock is changed while the request is running.
  const start = process.hrtime.bigint();

  // The status code isn't known yet, so we wait until the response has been sent.
  res.on("finish", () => {
    // hrtime gives nanoseconds as a bigint; convert to milliseconds for reading.
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const timestamp = new Date().toISOString();
    console.log(
      `${timestamp} ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms`,
    );
  });

  // Hand the request on right away; we only watch it, we never answer it.
  next();
}
