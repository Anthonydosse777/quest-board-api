// A normal Error has a message but no HTTP status code.
// We add one so the error handler knows what to send back.
export class HttpError extends Error {
  status: number;
  // Optional list of specific problems, e.g. one entry per invalid field.
  details?: string[];

  constructor(status: number, message: string, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
