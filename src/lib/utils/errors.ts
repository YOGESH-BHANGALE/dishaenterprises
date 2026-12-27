/** The caller sent something invalid. The message is written for them and is returned with a 400. */
export class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}

/** The record named in the request does not exist. Returned with a 404. */
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

/**
 * True when an id lookup matched nothing: PGRST116 is PostgREST's "no rows" for
 * `.single()`, 22P02 is Postgres refusing an id that is not a UUID at all.
 */
export function isMissingRowError(
  error: { code?: string } | null | undefined
): boolean {
  return error?.code === "PGRST116" || error?.code === "22P02";
}
