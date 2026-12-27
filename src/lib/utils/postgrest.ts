/** PostgREST's error code for an offset past the last row. */
export const RANGE_NOT_SATISFIABLE = "PGRST103";

/**
 * Builds the argument for `.or()` so that `term` is matched literally in any of
 * the columns. The value is double-quoted because an unquoted comma, bracket or
 * dot would be read as filter syntax, which breaks the query or adds conditions.
 */
export function buildSearchFilter(columns: string[], term: string): string {
  const likePattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  const quoted = `"${likePattern.replace(/[\\"]/g, "\\$&")}"`;
  return columns.map((column) => `${column}.ilike.${quoted}`).join(",");
}

/** Whole number from 1 to `max`; page numbers arrive from the URL as any number. */
export function toPositiveInt(
  value: number | undefined,
  fallback: number,
  max: number
): number {
  const whole = Math.trunc(value ?? fallback);
  return Number.isFinite(whole) ? Math.min(max, Math.max(1, whole)) : fallback;
}
