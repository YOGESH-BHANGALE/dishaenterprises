/**
 * Lifetime for a cached result that records a failed lookup. The regular "minutes"
 * profile would keep showing the failure after the database is back. `expire` stays
 * at 5 minutes because anything shorter is left out of prerendered pages.
 */
export const FAILED_LOOKUP_CACHE_LIFE = {
  stale: 30,
  revalidate: 1,
  expire: 300,
} as const;

/**
 * Passed to `revalidateTag` after an admin edit. The "max" profile would serve the
 * old content once more, so a product that was just hidden would still be shown.
 */
export const EXPIRE_NOW = { expire: 0 } as const;
